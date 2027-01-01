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

function sbHeaders(key) {
  const h = { apikey: key, "Content-Type": "application/json" };
  if (key.startsWith("eyJ")) h.Authorization = `Bearer ${key}`;
  return h;
}

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ error: "Only POST requests are allowed." });
  }

  const auth = await verifyUser(req);
  if (!auth.ok) return res.status(auth.status).json({ error: auth.error });

  const url = process.env.REACT_APP_SUPABASE_URL || process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const polarToken = process.env.POLAR_ACCESS_TOKEN;
  if (key && key.startsWith("sb_publishable")) {
    return res.status(500).json({ error: "SUPABASE_SERVICE_ROLE_KEY must be the secret key, not the publishable key." });
  }
  if (key && key.startsWith("eyJ")) {
    try {
      const role = JSON.parse(Buffer.from(key.split(".")[1], "base64").toString()).role;
      if (role !== "service_role") {
        return res.status(500).json({ error: `SUPABASE_SERVICE_ROLE_KEY holds the "${role}" key. Use the service_role / secret key.` });
      }
    } catch (e) {}
  }
  if (!key || !polarToken) return res.status(500).json({ error: "Server configuration is missing." });

  const uid = auth.user.id;
  const base = process.env.POLAR_SERVER === "sandbox" ? "https://sandbox-api.polar.sh" : "https://api.polar.sh";

  try {
    const pr = await fetch(`${url}/rest/v1/profiles?id=eq.${uid}&select=plan,bonus_hints,pro_bonus_granted`, { headers: sbHeaders(key) });
    if (!pr.ok) {
      const body = (await pr.text()).slice(0, 200);
      console.error("Profile read failed:", pr.status, body);
      return res.status(500).json({ error: `Database access failed (${pr.status}): ${body}` });
    }
    const rows = await pr.json();
    const prof = Array.isArray(rows) ? rows[0] : null;
    if (!prof) return res.status(404).json({ error: "Profile row not found for this user." });

    const sr = await fetch(`${base}/v1/customers/external/${uid}/state`, {
      headers: { Authorization: `Bearer ${polarToken}` },
      signal: AbortSignal.timeout(12000)
    });

    if (sr.status === 404) {
      return res.status(200).json({ plan: prof.plan, bonus_hints: prof.bonus_hints || 0 });
    }
    if (!sr.ok) {
      console.error("Polar state failed:", sr.status, (await sr.text()).slice(0, 300));
      return res.status(200).json({ plan: prof.plan, bonus_hints: prof.bonus_hints || 0, warning: `polar_${sr.status}` });
    }

    const state = await sr.json();
    const subs = Array.isArray(state.active_subscriptions) ? state.active_subscriptions : [];
    const map = {};
    if (process.env.POLAR_PRODUCT_PRO) map[process.env.POLAR_PRODUCT_PRO] = "pro";
    if (process.env.POLAR_PRODUCT_PLUS) map[process.env.POLAR_PRODUCT_PLUS] = "plus";
    const rank = { pro: 1, plus: 2 };
    let best = null;
    for (const s of subs) {
      const p0 = map[s.product_id || (s.product && s.product.id)] || (s.metadata && s.metadata.plan);
      const p = rank[p0] ? p0 : null;
      if (p && (!best || rank[p] > rank[best])) best = p;
    }

    const patch = {};
    if (best) {
      if (prof.plan !== best) patch.plan = best;
      if (best === "pro" && !prof.pro_bonus_granted) {
        patch.bonus_hints = (prof.bonus_hints || 0) + 20;
        patch.pro_bonus_granted = true;
      }
    } else if (prof.plan === "pro" || prof.plan === "plus") {
      patch.plan = "free";
    }

    if (Object.keys(patch).length) {
      const ur = await fetch(`${url}/rest/v1/profiles?id=eq.${uid}`, {
        method: "PATCH",
        headers: { ...sbHeaders(key), Prefer: "return=minimal" },
        body: JSON.stringify(patch)
      });
      if (!ur.ok) {
        const ub = (await ur.text()).slice(0, 250);
        console.error("Profile update failed:", ur.status, ub);
        return res.status(500).json({ error: `Plan update failed (${ur.status}): ${ub}` });
      }
    }

    return res.status(200).json({
      plan: patch.plan || prof.plan,
      bonus_hints: patch.bonus_hints != null ? patch.bonus_hints : (prof.bonus_hints || 0)
    });
  } catch (e) {
    console.error("Sync failed:", e && e.message);
    return res.status(503).json({ error: "Could not sync your plan. Please try again." });
  }
}
