import { createHmac, timingSafeEqual } from "node:crypto";

export const config = { maxDuration: 30, api: { bodyParser: false } };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const PLANS = {
  small:  { student_limit: 150, q_limit: 7100,  quiz_limit: 280,  chat_limit: 6100 },
  medium: { student_limit: 300, q_limit: 13400, quiz_limit: 600,  chat_limit: 13400 },
  large:  { student_limit: 500, q_limit: 26900, quiz_limit: 1200, chat_limit: 26900 }
};

function sbUrl() { return process.env.REACT_APP_SUPABASE_URL || process.env.SUPABASE_URL; }
async function sbPatch(path, body) {
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const h = { apikey: key, "Content-Type": "application/json", Prefer: "return=minimal" };
  if (key.startsWith("eyJ")) h.Authorization = `Bearer ${key}`;
  const r = await fetch(`${sbUrl()}/rest/v1/${path}`, { method: "PATCH", headers: h, body: JSON.stringify(body), signal: AbortSignal.timeout(10000) });
  if (!r.ok) console.error("Supabase error:", path.split("?")[0], r.status, (await r.text()).slice(0, 200));
  return r.ok;
}

async function rawBody(req) {
  const chunks = [];
  for await (const c of req) chunks.push(typeof c === "string" ? Buffer.from(c) : c);
  return Buffer.concat(chunks).toString("utf8");
}

function verify(body, headers, secret) {
  const id = headers["webhook-id"];
  const ts = headers["webhook-timestamp"];
  const sigHeader = headers["webhook-signature"];
  if (!id || !ts || !sigHeader) return false;
  if (Math.abs(Date.now() / 1000 - Number(ts)) > 300) return false;
  const keys = [Buffer.from(secret, "utf8")];
  if (secret.startsWith("whsec_")) keys.push(Buffer.from(secret.slice(6), "base64"));
  const sigs = String(sigHeader).split(" ").map(s => s.split(",")[1]).filter(Boolean);
  for (const key of keys) {
    const expected = createHmac("sha256", key).update(`${id}.${ts}.${body}`).digest();
    for (const s of sigs) {
      const got = Buffer.from(s, "base64");
      if (got.length === expected.length && timingSafeEqual(got, expected)) return true;
    }
  }
  return false;
}

export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed." });
  const secret = process.env.POLAR_SCHOOL_WEBHOOK_SECRET;
  if (!secret || !sbUrl() || !process.env.SUPABASE_SERVICE_ROLE_KEY) return res.status(500).json({ error: "Server configuration is missing." });

  const body = await rawBody(req);
  if (!verify(body, req.headers, secret)) return res.status(401).json({ error: "Invalid signature." });

  let event;
  try { event = JSON.parse(body); } catch { return res.status(400).json({ error: "Bad payload." }); }
  const type = event && event.type;
  const meta = (event && event.data && event.data.metadata) || {};
  if (meta.kind !== "school" || !UUID.test(String(meta.school_id || "")) || !PLANS[meta.plan]) {
    return res.status(200).json({ ok: true, ignored: true });
  }
  const schoolId = meta.school_id;
  const plan = meta.plan;

  try {
    if (type === "order.paid" || type === "subscription.active") {
      const until = new Date(Date.now() + 33 * 86400000).toISOString().slice(0, 10);
      const ok = await sbPatch(`schools?id=eq.${schoolId}`, { plan, ...PLANS[plan], plan_until: until });
      if (!ok) return res.status(500).json({ error: "Could not activate the plan." });
      await sbPatch(`school_plan_requests?school_id=eq.${schoolId}&status=eq.new`, { status: "done" });
    } else if (type === "subscription.revoked") {
      const ok = await sbPatch(`schools?id=eq.${schoolId}&plan=eq.${plan}`, { plan: "expired" });
      if (!ok) return res.status(500).json({ error: "Could not update the plan." });
    }
  } catch (e) {
    console.error("school webhook error:", e);
    return res.status(500).json({ error: "Webhook failed." });
  }
  return res.status(200).json({ ok: true });
}
