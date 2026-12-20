export const config = { maxDuration: 30 };

async function verifyUser(req) {
  const url = process.env.REACT_APP_SUPABASE_URL || process.env.SUPABASE_URL;
  const anon = process.env.REACT_APP_SUPABASE_PUBLISHABLE_KEY || process.env.SUPABASE_PUBLISHABLE_KEY;
  if (!url || !anon) return { ok: false, status: 500, error: "Server configuration is missing (Supabase)." };
  const header = req.headers.authorization || "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : "";
  if (!token) return { ok: false, status: 401, error: "Your session has expired. Please sign in again." };
  try {
    const r = await fetch(`${url}/auth/v1/user`, {
      headers: { Authorization: `Bearer ${token}`, apikey: anon },
      signal: AbortSignal.timeout(8000)
    });
    if (!r.ok) return { ok: false, status: 401, error: "Your session has expired. Please sign in again." };
    const user = await r.json();
    if (!user || !user.id) return { ok: false, status: 401, error: "Your session has expired. Please sign in again." };
    return { ok: true, user };
  } catch {
    return { ok: false, status: 503, error: "Could not verify your login. Please try again." };
  }
}

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ error: "Only POST requests are allowed." });
  }

  const auth = await verifyUser(req);
  if (!auth.ok) return res.status(auth.status).json({ error: auth.error });

  let body;
  try {
    body = typeof req.body === "string" ? JSON.parse(req.body) : req.body;
  } catch {
    return res.status(400).json({ error: "Invalid request JSON." });
  }

  const plan = body && body.plan;
  const products = {
    pro: process.env.POLAR_PRODUCT_PRO,
    plus: process.env.POLAR_PRODUCT_PLUS
  };
  const productId = products[plan];
  if (!productId) return res.status(400).json({ error: "This plan is not available yet." });

  const token = process.env.POLAR_ACCESS_TOKEN;
  if (!token) return res.status(500).json({ error: "Server configuration is missing (payments)." });

  const base = process.env.POLAR_SERVER === "sandbox" ? "https://sandbox-api.polar.sh" : "https://api.polar.sh";
  const origin = process.env.APP_URL || `https://${req.headers.host}`;

  try {
    const r = await fetch(`${base}/v1/checkouts/`, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        products: [productId],
        external_customer_id: auth.user.id,
        customer_email: auth.user.email,
        metadata: { user_id: auth.user.id, plan },
        success_url: `${origin}/?checkout=success`,
        return_url: origin
      }),
      signal: AbortSignal.timeout(15000)
    });
    const data = await r.json().catch(() => ({}));
    if (!r.ok || !data.url) {
      console.error("Polar checkout failed:", r.status, JSON.stringify(data).slice(0, 500));
      return res.status(502).json({ error: "Could not start checkout. Please try again." });
    }
    return res.status(200).json({ url: data.url });
  } catch {
    return res.status(503).json({ error: "Payment service is busy. Please try again." });
  }
}
