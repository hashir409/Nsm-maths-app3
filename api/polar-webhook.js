import crypto from "crypto";

export const config = { maxDuration: 30, api: { bodyParser: false } };

function readRaw(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    req.on("data", c => chunks.push(c));
    req.on("end", () => resolve(Buffer.concat(chunks)));
    req.on("error", reject);
  });
}

function verifySignature(raw, headers, secret) {
  const id = headers["webhook-id"];
  const ts = headers["webhook-timestamp"];
  const sigHeader = headers["webhook-signature"];
  if (!id || !ts || !sigHeader || !secret) return false;
  if (Math.abs(Date.now() / 1000 - Number(ts)) > 300) return false;

  const signed = `${id}.${ts}.${raw.toString("utf8")}`;
  const keys = [];
  if (secret.startsWith("whsec_")) keys.push(Buffer.from(secret.slice(6), "base64"));
  keys.push(Buffer.from(secret, "utf8"));

  const given = String(sigHeader).split(" ").map(s => s.split(",")[1]).filter(Boolean);
  for (const key of keys) {
    const expected = crypto.createHmac("sha256", key).update(signed).digest("base64");
    for (const g of given) {
      const a = Buffer.from(g);
      const b = Buffer.from(expected);
      if (a.length === b.length && crypto.timingSafeEqual(a, b)) return true;
    }
  }
  return false;
}

function sbHeaders(key) {
  const h = { apikey: key, "Content-Type": "application/json" };
  if (key.startsWith("eyJ")) h.Authorization = `Bearer ${key}`;
  return h;
}

async function getProfile(url, key, uid) {
  const r = await fetch(`${url}/rest/v1/profiles?id=eq.${uid}&select=plan,bonus_hints,pro_bonus_granted`, { headers: sbHeaders(key) });
  const rows = await r.json();
  return Array.isArray(rows) ? rows[0] : null;
}

async function patchProfile(url, key, uid, patch) {
  const r = await fetch(`${url}/rest/v1/profiles?id=eq.${uid}`, {
    method: "PATCH",
    headers: { ...sbHeaders(key), Prefer: "return=minimal" },
    body: JSON.stringify(patch)
  });
  if (!r.ok) throw new Error(`Supabase update failed (${r.status})`);
}

const SCHOOL_PLANS = {
  small:  { student_limit: 150, q_limit: 7100,  quiz_limit: 280,  chat_limit: 6100 },
  medium: { student_limit: 300, q_limit: 13400, quiz_limit: 600,  chat_limit: 13400 },
  large:  { student_limit: 500, q_limit: 26900, quiz_limit: 1200, chat_limit: 26900 }
};

async function handleSchool(type, sub, res) {
  const url = process.env.REACT_APP_SUPABASE_URL || process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return res.status(500).json({ error: "Server configuration is missing" });
  const schoolId = sub.metadata.school_id;
  const plan = sub.metadata.plan;
  if (!/^[0-9a-f-]{36}$/i.test(String(schoolId || "")) || !SCHOOL_PLANS[plan]) return res.status(202).end();

  let patch;
  let filter = `schools?id=eq.${schoolId}`;
  if (type === "subscription.revoked") {
    patch = { plan: "expired" };
    filter += `&plan=eq.${plan}`;
  } else if (type === "subscription.active" || (type === "subscription.updated" && sub.status === "active")) {
    patch = { plan, ...SCHOOL_PLANS[plan], plan_until: new Date(Date.now() + 33 * 86400000).toISOString().slice(0, 10) };
  } else {
    return res.status(200).json({ ok: true });
  }

  const r = await fetch(`${url}/rest/v1/${filter}`, {
    method: "PATCH",
    headers: { ...sbHeaders(key), Prefer: "return=minimal" },
    body: JSON.stringify(patch)
  });
  if (!r.ok) {
    console.error("School plan update failed:", r.status);
    return res.status(500).json({ error: "Update failed" });
  }
  return res.status(200).json({ ok: true });
}

export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).end();

  const raw = await readRaw(req);
  if (!verifySignature(raw, req.headers, process.env.POLAR_WEBHOOK_SECRET)) {
    return res.status(403).json({ error: "Invalid signature" });
  }

  let event;
  try { event = JSON.parse(raw.toString("utf8")); } catch { return res.status(400).end(); }

  const type = event && event.type;
  const sub = event && event.data;
  if (!sub || !String(type).startsWith("subscription.")) return res.status(202).end();

  if (sub.metadata && sub.metadata.kind === "school") return handleSchool(type, sub, res);

  const url = process.env.REACT_APP_SUPABASE_URL || process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return res.status(500).json({ error: "Server configuration is missing" });

  const uuid = /^[0-9a-f-]{36}$/i;
  const uid = (sub.metadata && sub.metadata.user_id) || (sub.customer && sub.customer.external_id) || "";
  if (!uuid.test(uid)) return res.status(202).end();

  const productId = sub.product_id || (sub.product && sub.product.id);
  const byProduct = {};
  if (process.env.POLAR_PRODUCT_PRO) byProduct[process.env.POLAR_PRODUCT_PRO] = "pro";
  if (process.env.POLAR_PRODUCT_PLUS) byProduct[process.env.POLAR_PRODUCT_PLUS] = "plus";
  const plan = byProduct[productId] || (sub.metadata && sub.metadata.plan);

  try {
    if (type === "subscription.revoked") {
      await patchProfile(url, key, uid, { plan: "free" });
      return res.status(200).json({ ok: true });
    }

    const grants = type === "subscription.active" || (type === "subscription.updated" && sub.status === "active");
    if (grants && (plan === "pro" || plan === "plus")) {
      const patch = { plan };
      const prof = await getProfile(url, key, uid);
      if (plan === "pro" && prof && !prof.pro_bonus_granted) {
        patch.bonus_hints = (prof.bonus_hints || 0) + 20;
        patch.pro_bonus_granted = true;
      }
      await patchProfile(url, key, uid, patch);
    }
    return res.status(200).json({ ok: true });
  } catch (e) {
    console.error("Webhook failed:", e && e.message);
    return res.status(500).json({ error: "Update failed" });
  }
}
