export const config = { maxDuration: 60 };

const RETRY_STATUS = new Set([429, 500, 502, 503, 504]);
const sleep = ms => new Promise(r => setTimeout(r, ms));

async function verifyUser(req) {
  const url = process.env.REACT_APP_SUPABASE_URL || process.env.SUPABASE_URL;
  const anon = process.env.REACT_APP_SUPABASE_PUBLISHABLE_KEY || process.env.SUPABASE_PUBLISHABLE_KEY;
  if (!url || !anon) return { ok: false, status: 500, error: "Vercel mein Supabase settings missing hain." };

  const header = req.headers.authorization || "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : "";
  if (!token) return { ok: false, status: 401, error: "Login expire ho gaya. Dobara login karo." };

  try {
    const r = await fetch(`${url}/auth/v1/user`, {
      headers: { Authorization: `Bearer ${token}`, apikey: anon },
      signal: AbortSignal.timeout(8000)
    });
    if (!r.ok) return { ok: false, status: 401, error: "Login expire ho gaya. Dobara login karo." };
    const user = await r.json();
    if (!user || !user.id) return { ok: false, status: 401, error: "Login expire ho gaya. Dobara login karo." };
    return { ok: true, user };
  } catch {
    return { ok: false, status: 503, error: "Login check nahi ho saka. Dobara try karo." };
  }
}

function normalize(result) {
  if (!result || typeof result !== "object" || Array.isArray(result)) return null;

  if (typeof result.correct === "boolean") {
    return {
      correct: result.correct,
      errorMessage: String(result.errorMessage || ""),
      hint: String(result.hint || "")
    };
  }

  if (
    typeof result.question !== "string" ||
    !result.question.trim() ||
    result.fullSolution == null ||
    !Array.isArray(result.steps) ||
    result.steps.length === 0
  ) {
    return null;
  }

  const steps = [];
  for (const st of result.steps) {
    if (!st || st.label == null || st.task == null || st.answer == null) return null;
    steps.push({
      ...st,
      label: String(st.label),
      task: String(st.task),
      answer: String(st.answer),
      hint: String(st.hint || "Think about the method carefully.")
    });
  }

  return {
    ...result,
    fullSolution: String(result.fullSolution),
    steps,
    parts: Array.isArray(result.parts) ? result.parts : [],
    hasParts: Boolean(result.hasParts)
  };
}

async function tryModel(model, key, prompt) {
  let upstream;

  try {
    upstream = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": key
        },
        body: JSON.stringify({
          contents: [{ role: "user", parts: [{ text: prompt }] }],
          generationConfig: {
            responseMimeType: "application/json",
            temperature: 1.2
          }
        }),
        signal: AbortSignal.timeout(12000)
      }
    );
  } catch {
    return { retry: true, status: 504, error: "AI request timeout ho gayi." };
  }

  const raw = await upstream.text();
  let data;

  try {
    data = JSON.parse(raw);
  } catch {
    return { retry: true, status: 502, error: "Google ka response samajh nahi aaya." };
  }

  if (!upstream.ok) {
    const msg = String(
      (data.error && data.error.message) || `Google request failed (HTTP ${upstream.status}).`
    ).split(key).join("[REDACTED]");
    return { retry: RETRY_STATUS.has(upstream.status), status: upstream.status, error: msg };
  }

  const parts = (data.candidates && data.candidates[0] && data.candidates[0].content && data.candidates[0].content.parts) || [];
  const text = parts
    .filter(p => typeof p.text === "string" && !p.thought)
    .map(p => p.text)
    .join("")
    .trim();

  if (!text) {
    return { retry: true, status: 502, error: "Google ne usable answer nahi diya." };
  }

  let parsed;
  try {
    parsed = JSON.parse(text.replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, ""));
  } catch {
    return { retry: true, status: 502, error: "AI ka answer valid JSON nahi tha." };
  }

  const result = normalize(parsed);
  if (!result) {
    return { retry: true, status: 502, error: "AI response ka format incomplete tha." };
  }

  return { ok: true, result };
}

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");

  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ error: "Only POST requests are allowed." });
  }

  const auth = await verifyUser(req);
  if (!auth.ok) {
    return res.status(auth.status).json({ error: auth.error });
  }

  const key = process.env.GEMINI_API_KEY;
  if (!key) {
    return res.status(500).json({ error: "Vercel settings mein GEMINI_API_KEY missing hai." });
  }

  const primary = process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";
  const fallback = process.env.GEMINI_FALLBACK_MODEL || "gemini-3.8-flash";
  const models = primary === fallback ? [primary] : [primary, fallback];

  let body;
  try {
    body = typeof req.body === "string" ? JSON.parse(req.body) : req.body;
  } catch {
    return res.status(400).json({ error: "Invalid request JSON." });
  }

  const prompt = body && body.prompt;
  if (typeof prompt !== "string" || !prompt.trim() || prompt.length > 12000) {
    return res.status(400).json({ error: "Prompt missing hai ya bohat lamba hai." });
  }

  let last = { status: 502, error: "AI service se jawab nahi mila." };

  for (const model of models) {
    for (let attempt = 0; attempt < 2; attempt++) {
      if (attempt > 0) await sleep(700 + Math.floor(Math.random() * 600));
      const r = await tryModel(model, key, prompt);
      if (r.ok) return res.status(200).json(r.result);
      last = r;
      if (!r.retry) break;
    }
  }

  const busy = RETRY_STATUS.has(last.status);
  return res.status(busy ? 503 : last.status || 502).json({
    error: busy
      ? "Abhi AI server busy hai. 10 second baad dobara try karo."
      : last.error
  });
}
