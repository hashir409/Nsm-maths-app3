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

  const polarToken = process.env.POLAR_ACCESS_TOKEN;
  const proId = process.env.POLAR_PRODUCT_PRO;
  const plusId = process.env.POLAR_PRODUCT_PLUS;
  if (!polarToken || !proId || !plusId) return res.status(500).json({ error: "Server configuration is missing." });

  const base = process.env.POLAR_SERVER === "sandbox" ? "https://sandbox-api.polar.sh" : "https://api.polar.sh";
  const uid = auth.user.id;

  try {
    const sr = await fetch(`${base}/v1/customers/external/${uid}/state`, {
      headers: { Authorization: `Bearer ${polarToken}` },
      signal: AbortSignal.timeout(12000)
    });
    if (!sr.ok) {
      console.error("Polar state failed:", sr.status, (await sr.text()).slice(0, 200));
      return res.status(502).json({ error: `Could not find your subscription (Polar ${sr.status}).` });
    }
    const state = await sr.json();
    const subs = Array.isArray(state.active_subscriptions) ? state.active_subscriptions : [];
    if (subs.some(s => (s.product_id || (s.product && s.product.id)) === plusId)) {
      return res.status(200).json({ ok: true, already: true });
    }
    const pro = subs.find(s => (s.product_id || (s.product && s.product.id)) === proId);
    if (!pro) return res.status(404).json({ error: "No active Pro subscription found to upgrade." });

    const ur = await fetch(`${base}/v1/subscriptions/${pro.id}`, {
      method: "PATCH",
      headers: { Authorization: `Bearer ${polarToken}`, "Content-Type": "application/json" },
      body: JSON.stringify({ product_id: plusId, proration_behavior: "invoice" }),
      signal: AbortSignal.timeout(15000)
    });
    if (!ur.ok) {
      const body = (await ur.text()).slice(0, 250);
      console.error("Polar upgrade failed:", ur.status, body);
      return res.status(502).json({ error: `Upgrade failed (Polar ${ur.status}): ${body}` });
    }
    return res.status(200).json({ ok: true });
  } catch (e) {
    console.error("Change plan error:", e && e.message);
    return res.status(503).json({ error: "Could not upgrade your plan. Please try again." });
  }
}
