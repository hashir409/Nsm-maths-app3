
// GET /api/admin?from=YYYY-MM-DD&to=YYYY-MM-DD
// Owner-only dashboard: Polar revenue, fees, AI cost, school profit.
const SB = process.env.SUPABASE_URL || "https://xeudkmpoidxccpntahir.supabase.co";
const SERVICE = process.env.SUPABASE_SERVICE_ROLE_KEY;
const POLAR = process.env.POLAR_SERVER === "sandbox" ? "https://sandbox-api.polar.sh" : "https://api.polar.sh";

const num = (v, d = 0) => (v === undefined || v === null || v === "" || isNaN(Number(v)) ? d : Number(v));
const PLAN_PRICE = { small: 100, medium: 199, large: 399, trial: 0 };
const PLAN_LABEL = { free: "Free", plus: "Plus", pro: "Pro", max: "Max" };

async function sb(path, opts = {}) {
  const r = await fetch(`${SB}${path}`, {
    ...opts,
    headers: { apikey: SERVICE, Authorization: `Bearer ${SERVICE}`, "Content-Type": "application/json", ...(opts.headers || {}) }
  });
  const body = await r.json().catch(() => null);
  if (!r.ok) throw new Error((body && (body.message || body.error_description || body.error)) || `Supabase ${r.status}`);
  return body;
}

async function polar(path) {
  const r = await fetch(`${POLAR}${path}`, { headers: { Authorization: `Bearer ${process.env.POLAR_ACCESS_TOKEN}`, Accept: "application/json" } });
  if (!r.ok) throw new Error(`Polar ${r.status}`);
  return r.json();
}

async function allOrders(fromISO, toISO) {
  const out = [];
  for (let page = 1; page <= 6; page++) {
    const q = new URLSearchParams({ limit: "100", page: String(page), sorting: "-created_at" });
    const data = await polar(`/v1/orders?${q.toString()}`);
    const items = data.items || [];
    out.push(...items);
    if (items.length < 100) break;
    const oldest = items[items.length - 1].created_at;
    if (oldest && oldest < fromISO) break;
  }
  return out.filter(o => {
    const t = o.created_at || "";
    return t >= fromISO && t < toISO && o.status !== "refunded";
  });
}

export default async function handler(req, res) {
  if (req.method !== "GET") return res.status(405).json({ error: "Method not allowed" });
  try {
    const token = (req.headers.authorization || "").replace("Bearer ", "");
    if (!token) return res.status(401).json({ error: "Sign in required." });

    const me = await sb("/auth/v1/user", { headers: { Authorization: `Bearer ${token}` } });
    const email = (me && me.email ? me.email : "").toLowerCase();
    const allow = (process.env.ADMIN_EMAILS || "hafizsmhashir228@gmail.com").toLowerCase().split(",").map(s => s.trim()).filter(Boolean);
    if (!email || !allow.includes(email)) return res.status(403).json({ error: "Owner access only." });

    const today = new Date();
    const def = new Date(today.getTime() - 89 * 86400000).toISOString().slice(0, 10);
    const from = req.query.from || def;
    const to = req.query.to || today.toISOString().slice(0, 10);
    const fromISO = new Date(from + "T00:00:00Z").toISOString();
    const toISO = new Date(new Date(to + "T00:00:00Z").getTime() + 86400000).toISOString();

    const rate = num(process.env.USD_PKR_RATE, 278);
    const feePct = num(process.env.POLAR_FEE_PERCENT, 4);
    const feeFixed = num(process.env.POLAR_FEE_FIXED, 0.4);
    const gIn = num(process.env.GEMINI_INPUT_PER_M, 0.3);
    const gOut = num(process.env.GEMINI_OUTPUT_PER_M, 2.5);
    const fIn = num(process.env.FALLBACK_INPUT_PER_M, 0.1);
    const fOut = num(process.env.FALLBACK_OUTPUT_PER_M, 0.4);
    const reserve = num(process.env.AI_RESERVE_USD, 50);

    let orders = [], polarError = "";
    try { orders = await allOrders(fromISO, toISO); } catch (e) { polarError = e.message; }

    const paid = orders.filter(o => o.status === "paid" || o.status === "succeeded" || !o.status);
    const grossCents = paid.reduce((a, o) => a + num(o.amount, 0), 0);
    const gross = grossCents / 100;
    const fees = paid.reduce((a, o) => a + (num(o.amount, 0) / 100) * (feePct / 100) + feeFixed, 0);
    const net = gross - fees;

    const byProduct = {};
    for (const o of paid) {
      const id = (o.product && o.product.id) || o.product_id || "unknown";
      const name = (o.product && o.product.name) || id;
      if (!byProduct[id]) byProduct[id] = { product: name, count: 0, amount: 0 };
      byProduct[id].count += 1;
      byProduct[id].amount += num(o.amount, 0) / 100;
    }

    let report = { total_cost: 0, by_model: [], by_source: [], by_plan: [], by_school: [] };
    try {
      const rpc = await sb("/rest/v1/rpc/admin_ai_report", { method: "POST", body: JSON.stringify({ p_from: from, p_to: to }) });
      if (rpc) report = rpc;
    } catch (e) { polarError = polarError || ("AI report: " + e.message); }

    let schools = [], dbError = "";
    try { schools = await sb("/rest/v1/schools?select=*"); }
    catch (e) {
      dbError = "Schools: " + e.message;
      try { schools = await sb("/rest/v1/schools?select=id,name,plan"); } catch (e2) { schools = []; }
    }
    const members = await sb("/rest/v1/school_members?select=*").catch(() => []);
    if (!dbError && (!schools || !schools.length)) dbError = "No rows visible in public.schools (RLS or empty table).";
    const usage = Array.isArray(report.by_school) ? report.by_school : [];
    const costBySchool = {};
    usage.forEach(u => { costBySchool[u.school_id] = num(u.cost, 0); });

    let users = [], usersError = "";
    try {
      const u = await sb("/auth/v1/admin/users?page=1&per_page=1000");
      users = (u && u.users) || [];
      if (u && u.total && u.total > users.length) {
        for (let p = 2; p <= Math.ceil(u.total / 1000) && p <= 5; p++) {
          const nx = await sb(`/auth/v1/admin/users?page=${p}&per_page=1000`);
          users = users.concat((nx && nx.users) || []);
        }
      }
    } catch (e) { usersError = "Users: " + e.message; }

    const createdInRange = users.filter(u => {
      const c = u.created_at || "";
      return c >= fromISO && c < toISO;
    }).length;

    let profiles = [];
    try { profiles = await sb("/rest/v1/profiles?select=plan"); } catch { profiles = []; }
    const planCount = { free: 0, plus: 0, pro: 0, max: 0 };
    (profiles || []).forEach(p => { const k = p.plan || "free"; planCount[k] = (planCount[k] || 0) + 1; });
    const stats = {
      total_users: users.length,
      new_users: createdInRange,
      verified_users: users.filter(u => u.email_confirmed_at || u.confirmed_at).length,
      by_plan: Object.keys(planCount).map(k => ({ plan: k, label: PLAN_LABEL[k] || k, count: planCount[k] })),
      total_schools: (schools || []).length,
      active_schools: (schools || []).filter(s => !s.status || s.status === "active").length,
      school_students: (members || []).filter(m => m.role === "student" && m.status === "active").length
    };

    const schoolRows = (schools || []).map(s => {
      const students = (members || []).filter(m => m.school_id === s.id && m.role === "student" && m.status === "active").length;
      const active = !s.status || s.status === "active";
      const revenue = active ? num(s.price_usd, num(PLAN_PRICE[s.plan], 0)) : 0;
      const ai = costBySchool[s.id] || 0;
      return { id: s.id, name: s.name, plan: s.plan || "none", status: s.status || "unknown", students, revenue, ai_cost: ai, profit: revenue - ai };
    }).sort((a, b) => b.revenue - a.revenue);

    const schoolRevenue = schoolRows.reduce((a, s) => a + s.revenue, 0);
    const schoolAi = schoolRows.reduce((a, s) => a + s.ai_cost, 0);
    const aiCost = num(report.total_cost, 0);
    const pending = aiCost; // current period not yet invoiced by Google
    const personalRevenue = Math.max(net - schoolRevenue, 0);

    return res.status(200).json({
      range: { from, to },
      currency: { usd_pkr: rate },
      revenue: {
        gross_usd: gross,
        gross_pkr: gross * rate,
        fees_usd: fees,
        fees_pkr: fees * rate,
        net_usd: net,
        net_pkr: net * rate,
        orders: paid.length,
        school_usd: schoolRevenue,
        personal_usd: personalRevenue
      },
      ai: {
        total_usd: aiCost,
        total_pkr: aiCost * rate,
        schools_usd: schoolAi,
        personal_usd: Math.max(aiCost - schoolAi, 0),
        pending_usd: pending,
        reserve_usd: reserve,
        reserve_left_usd: reserve - pending,
        gemini_rates: { input_per_m: gIn, output_per_m: gOut },
        fallback_rates: { input_per_m: fIn, output_per_m: fOut },
        by_model: report.by_model || [],
        by_source: report.by_source || [],
        by_plan: (report.by_plan || []).map(p => ({ ...p, label: PLAN_LABEL[p.plan] || p.plan }))
      },
      profit: {
        net_usd: net - aiCost,
        net_pkr: (net - aiCost) * rate,
        margin_pct: net > 0 ? ((net - aiCost) / net) * 100 : 0
      },
      products: Object.values(byProduct).sort((a, b) => b.amount - a.amount),
      stats,
      users: users.slice(0, 200).map(u => ({ email: u.email, created_at: u.created_at, last_sign_in: u.last_sign_in_at, confirmed: !!(u.email_confirmed_at || u.confirmed_at) })),
      schools: schoolRows,
      warning: [polarError, dbError, usersError].filter(Boolean).join(" | ") || undefined
    });
  } catch (e) {
    return res.status(500).json({ error: e.message || "Admin dashboard failed." });
  }
}
