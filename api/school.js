import { randomInt } from "node:crypto";

export const config = { maxDuration: 30 };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function clip(s, n) { return String(s == null ? "" : s).slice(0, n); }
function sbUrl() { return process.env.REACT_APP_SUPABASE_URL || process.env.SUPABASE_URL; }
function sbHeaders(extra) {
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const h = { apikey: key, "Content-Type": "application/json", ...(extra || {}) };
  if (key.startsWith("eyJ")) h.Authorization = `Bearer ${key}`;
  return h;
}
async function sb(path, opts) {
  const r = await fetch(`${sbUrl()}/rest/v1/${path}`, {
    ...(opts || {}),
    headers: sbHeaders(opts && opts.headers),
    signal: AbortSignal.timeout(10000)
  });
  const text = await r.text();
  let data = null;
  try { data = text ? JSON.parse(text) : null; } catch { data = text; }
  if (!r.ok) console.error("Supabase error:", path.split("?")[0], r.status, String(text).slice(0, 200));
  return { ok: r.ok, status: r.status, data };
}
const list = (res) => (res.ok && Array.isArray(res.data) ? res.data : []);
const inList = (ids) => `in.(${ids.join(",")})`;

async function verifyUser(req) {
  const url = sbUrl();
  const anon = process.env.REACT_APP_SUPABASE_PUBLISHABLE_KEY || process.env.SUPABASE_PUBLISHABLE_KEY;
  if (!url || !anon) return { ok: false, status: 500, error: "Server configuration is missing (Supabase)." };
  const header = req.headers.authorization || "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : "";
  if (!token) return { ok: false, status: 401, error: "Your session has expired. Please sign in again." };
  try {
    const r = await fetch(`${url}/auth/v1/user`, { headers: { Authorization: `Bearer ${token}`, apikey: anon }, signal: AbortSignal.timeout(8000) });
    if (!r.ok) return { ok: false, status: 401, error: "Your session has expired. Please sign in again." };
    const user = await r.json();
    if (!user || !user.id) return { ok: false, status: 401, error: "Your session has expired. Please sign in again." };
    return { ok: true, user };
  } catch {
    return { ok: false, status: 503, error: "Could not verify your login. Please try again." };
  }
}

class HttpError extends Error { constructor(status, message) { super(message); this.status = status; } }
const fail = (status, message) => { throw new HttpError(status, message); };

const CODE_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
function randCode(n) { let s = ""; for (let i = 0; i < n; i++) s += CODE_CHARS[randomInt(CODE_CHARS.length)]; return s; }
const todayMinus = (d) => new Date(Date.now() - d * 86400000).toISOString().slice(0, 10);

async function myMembership(uid) {
  return list(await sb(`school_members?user_id=eq.${uid}&select=*`))[0] || null;
}
async function studentCount(schoolId) {
  return list(await sb(`school_members?school_id=eq.${schoolId}&role=eq.student&select=id&limit=5000`)).length;
}
async function monthUsage(schoolId) {
  const month = new Date().toISOString().slice(0, 7);
  const r = list(await sb(`school_usage?school_id=eq.${schoolId}&month=eq.${month}&select=questions,quizzes,chats`))[0];
  return { questions: (r && r.questions) || 0, quizzes: (r && r.quizzes) || 0, chats: (r && r.chats) || 0 };
}
async function staffContext(uid) {
  const m = await myMembership(uid);
  if (!m || m.status !== "active" || m.role === "student") fail(403, "You do not have access to a school dashboard.");
  const school = list(await sb(`schools?id=eq.${m.school_id}&select=id,name,plan,student_limit,q_limit,quiz_limit,chat_limit`))[0];
  if (!school) fail(404, "School not found.");
  const campuses = list(await sb(`school_campuses?school_id=eq.${m.school_id}&select=id,name,code,city,area,student_count&order=created_at.asc`));
  const allowed = m.role === "owner" ? campuses : campuses.filter(c => c.id === m.campus_id);
  return { m, school, campuses, allowed };
}
const canManage = (m) => m.role === "owner" || m.role === "campus_head";

async function targetStudent(ctx, memberId) {
  if (!UUID.test(String(memberId || ""))) fail(400, "Invalid student.");
  const t = list(await sb(`school_members?id=eq.${memberId}&school_id=eq.${ctx.m.school_id}&role=eq.student&select=*`))[0];
  if (!t) fail(404, "Student not found.");
  if (!ctx.allowed.some(c => c.id === t.campus_id)) fail(403, "This student is not in your campus.");
  if (ctx.m.role === "teacher" && (!ctx.m.class_name || t.class_name !== ctx.m.class_name || t.status !== "active")) fail(403, "This student is not in your class.");
  return t;
}

async function dashboard(uid, b) {
  const ctx = await staffContext(uid);
  const { m, school, campuses, allowed } = ctx;
  let ids = allowed.map(c => c.id);
  const want = clip(b.campus_id, 40);
  if (UUID.test(want) && ids.includes(want)) ids = [want];

  let q = `school_members?school_id=eq.${m.school_id}&campus_id=${inList(ids)}&role=eq.student&select=id,user_id,campus_id,full_name,class_name,status,created_at&order=created_at.desc&limit=1000`;
  if (m.role === "teacher") q += m.class_name ? `&status=eq.active&class_name=eq.${encodeURIComponent(m.class_name)}` : "&id=eq.00000000-0000-0000-0000-000000000000";
  const rows = list(await sb(q));

  const userIds = rows.map(r => r.user_id);
  let profiles = [], quizzes = [], usage = [];
  if (userIds.length) {
    profiles = list(await sb(`profiles?id=${inList(userIds)}&select=id,username,progress`));
    quizzes = list(await sb(`quiz_attempts?user_id=${inList(userIds)}&select=user_id,score,total,created_at&order=created_at.desc&limit=3000`));
    usage = list(await sb(`usage_daily?user_id=${inList(userIds)}&day=gte.${todayMinus(7)}&select=user_id,day,questions`));
  }
  const pMap = {}; profiles.forEach(p => { pMap[p.id] = p; });
  const campusName = {}; campuses.forEach(c => { campusName[c.id] = c.name; });
  const weekAgo = todayMinus(7);

  const students = rows.map(r => {
    const p = pMap[r.user_id] || {};
    const prog = p.progress && typeof p.progress === "object" ? p.progress : {};
    const ts = prog.totalSolved || {};
    const solved = (Number(ts.Easy) || 0) + (Number(ts.Medium) || 0) + (Number(ts.Hard) || 0);
    const qs = quizzes.filter(x => x.user_id === r.user_id);
    const sc = qs.reduce((s, x) => s + (Number(x.score) || 0), 0);
    const tot = qs.reduce((s, x) => s + (Number(x.total) || 0), 0);
    const us = usage.filter(x => x.user_id === r.user_id);
    const lastQuiz = qs.length ? String(qs[0].created_at).slice(0, 10) : "";
    const lastUse = us.reduce((mx, x) => (x.day > mx ? x.day : mx), "");
    const last = lastQuiz > lastUse ? lastQuiz : lastUse;
    return {
      member_id: r.id, username: p.username || "unknown", full_name: r.full_name || "", class_name: r.class_name || "",
      campus_id: r.campus_id, campus_name: campusName[r.campus_id] || "", status: r.status,
      joined: String(r.created_at).slice(0, 10),
      xp: Number(prog.xp) || 0, solved, quizzes: qs.length,
      avg: tot ? Math.round((sc / tot) * 100) : null,
      week_questions: us.reduce((s, x) => s + (Number(x.questions) || 0), 0),
      last_active: last || ""
    };
  });

  return {
    role: m.role, class_name: m.class_name || "",
    school: {
      id: school.id, name: school.name, plan: school.plan, student_limit: school.student_limit, used: await studentCount(school.id),
      q_limit: school.q_limit, quiz_limit: school.quiz_limit, chat_limit: school.chat_limit, usage: await monthUsage(school.id)
    },
    campuses: allowed.map(c => ({ id: c.id, name: c.name, city: c.city, area: c.area, student_count: c.student_count, code: m.role === "teacher" ? undefined : c.code })),
    students,
    summary: {
      active: students.filter(s => s.status === "active").length,
      pending: students.filter(s => s.status === "pending").length,
      active_7d: students.filter(s => s.status === "active" && s.last_active >= weekAgo).length
    }
  };
}

async function studentDetail(uid, b) {
  const ctx = await staffContext(uid);
  const t = await targetStudent(ctx, b.member_id);
  const prof = list(await sb(`profiles?id=eq.${t.user_id}&select=username,progress`))[0] || {};
  const prog = prof.progress && typeof prof.progress === "object" ? prof.progress : {};
  const attempts = list(await sb(`quiz_attempts?user_id=eq.${t.user_id}&select=created_at,book,chapter,topic,score,total,xp&order=created_at.desc&limit=30`));
  const usage = list(await sb(`usage_daily?user_id=eq.${t.user_id}&select=day,questions&order=day.desc&limit=14`));
  return {
    username: prof.username || "unknown", class_name: t.class_name || "", xp: Number(prog.xp) || 0,
    totalSolved: prog.totalSolved || {}, attempts, usage
  };
}

async function approve(uid, b) {
  const ctx = await staffContext(uid);
  if (!canManage(ctx.m)) fail(403, "Only the owner or a campus head can approve students.");
  const t = await targetStudent(ctx, b.member_id);
  const patch = { status: "active" };
  const cn = clip(b.class_name, 40).trim();
  if (cn) patch.class_name = cn;
  await sb(`school_members?id=eq.${t.id}`, { method: "PATCH", body: JSON.stringify(patch) });
  return { ok: true };
}
async function setClass(uid, b) {
  const ctx = await staffContext(uid);
  if (!canManage(ctx.m)) fail(403, "Only the owner or a campus head can change classes.");
  const t = await targetStudent(ctx, b.member_id);
  await sb(`school_members?id=eq.${t.id}`, { method: "PATCH", body: JSON.stringify({ class_name: clip(b.class_name, 40).trim() || null }) });
  return { ok: true };
}
async function removeStudent(uid, b) {
  const ctx = await staffContext(uid);
  if (!canManage(ctx.m)) fail(403, "Only the owner or a campus head can remove students.");
  const t = await targetStudent(ctx, b.member_id);
  await sb(`school_members?id=eq.${t.id}`, { method: "DELETE" });
  return { ok: true };
}

async function addCampus(uid, b) {
  const ctx = await staffContext(uid);
  if (ctx.m.role !== "owner") fail(403, "Only the school owner can add campuses.");
  const name = clip(b.name, 60).trim();
  if (name.length < 2) fail(400, "Enter a campus name.");
  const c = await createCampus(ctx.school.id, ctx.school.name, name, b.city, b.area, b.student_count);
  return { ok: true, code: c.code };
}

async function createCampus(schoolId, schoolName, name, city, area, count) {
  const prefix = (String(schoolName).replace(/[^a-z]/gi, "").slice(0, 3).toUpperCase() || "SCH");
  const n = parseInt(count, 10);
  for (let i = 0; i < 5; i++) {
    const code = `${prefix}-${randCode(4)}`;
    const r = await sb("school_campuses", { method: "POST", headers: { Prefer: "return=representation" }, body: JSON.stringify({
      school_id: schoolId, name, code, city: clip(city, 60).trim() || null, area: clip(area, 80).trim() || null,
      student_count: Number.isFinite(n) && n > 0 && n < 100000 ? n : null
    }) });
    if (r.ok && Array.isArray(r.data) && r.data[0]) return r.data[0];
  }
  fail(500, "Could not create the campus. Please try again.");
}

async function addStaff(uid, b) {
  const ctx = await staffContext(uid);
  if (!canManage(ctx.m)) fail(403, "Only the owner or a campus head can add staff.");
  const role = b.role === "campus_head" ? "campus_head" : "teacher";
  if (ctx.m.role === "campus_head" && role !== "teacher") fail(403, "A campus head can only add teachers.");
  let campusId = clip(b.campus_id, 40);
  if (ctx.m.role === "campus_head") campusId = ctx.m.campus_id;
  if (!ctx.allowed.some(c => c.id === campusId)) fail(400, "Choose a campus.");
  const uname = clip(b.username, 30).trim().replace(/^@/, "").toLowerCase().replace(/[^a-z0-9_]/g, "");
  if (!uname) fail(400, "Enter the person's username.");
  const p = list(await sb(`profiles?username=eq.${uname}&select=id,username`))[0];
  if (!p) fail(404, "No user with that username. They must create an account first.");
  if (await myMembership(p.id)) fail(409, "That user already belongs to a school.");
  const r = await sb("school_members", { method: "POST", headers: { Prefer: "return=minimal" }, body: JSON.stringify({
    school_id: ctx.m.school_id, campus_id: campusId, user_id: p.id, role, status: "active", class_name: clip(b.class_name, 40).trim() || null
  }) });
  if (!r.ok) fail(500, "Could not add this person.");
  return { ok: true };
}

async function me(uid) {
  const m = await myMembership(uid);
  if (!m) return { member: null };
  const school = list(await sb(`schools?id=eq.${m.school_id}&select=name,plan`))[0];
  const campus = list(await sb(`school_campuses?id=eq.${m.campus_id}&select=name`))[0];
  return { member: { role: m.role, status: m.status, class_name: m.class_name || "", school_name: school ? school.name : "", school_plan: school ? school.plan : "", campus_name: campus ? campus.name : "" } };
}

async function join(uid, b) {
  if (b.consent !== true) fail(400, "Please accept that your school can see your progress.");
  const code = clip(b.code, 30).trim().toUpperCase().replace(/[^A-Z0-9-]/g, "");
  if (code.length < 4) fail(400, "Enter your school code.");
  if (await myMembership(uid)) fail(409, "You already belong to a school.");
  const c = list(await sb(`school_campuses?code=eq.${code}&select=id,school_id,name`))[0];
  if (!c) fail(404, "This school code was not found. Check it and try again.");
  const sch = list(await sb(`schools?id=eq.${c.school_id}&select=plan,student_limit`))[0];
  if (!sch || sch.plan === "expired") fail(403, "This school's plan is not active. Please contact your school.");
  if ((await studentCount(c.school_id)) >= sch.student_limit) fail(403, "This school has reached its student limit. Please contact your school.");
  const r = await sb("school_members", { method: "POST", headers: { Prefer: "return=minimal" }, body: JSON.stringify({
    school_id: c.school_id, campus_id: c.id, user_id: uid, role: "student", status: "pending",
    full_name: clip(b.full_name, 60).trim() || null, class_name: clip(b.class_name, 40).trim() || null
  }) });
  if (!r.ok) fail(500, "Could not send your request. Please try again.");
  return { ok: true };
}

async function setup(uid, user) {
  const existing = await me(uid);
  if (existing.member) return existing;
  const meta = (user && user.user_metadata) || {};
  if (meta.account_type === "school_owner") {
    const sname = clip(meta.school_name, 80).trim();
    const cname = clip(meta.campus_name, 60).trim();
    if (sname.length < 2 || cname.length < 2) return { member: null };
    const sr = await sb("schools", { method: "POST", headers: { Prefer: "return=representation" }, body: JSON.stringify({
      name: sname, owner_id: uid, total_students: parseInt(meta.total_students, 10) > 0 ? parseInt(meta.total_students, 10) : null
    }) });
    const school = sr.ok && Array.isArray(sr.data) ? sr.data[0] : null;
    if (!school) return { member: null, notice: "Could not create your school. Please contact support." };
    let campus;
    try { campus = await createCampus(school.id, sname, cname, meta.city, meta.area, meta.campus_students); }
    catch (e) { await sb(`schools?id=eq.${school.id}`, { method: "DELETE" }); throw e; }
    const mr = await sb("school_members", { method: "POST", headers: { Prefer: "return=minimal" }, body: JSON.stringify({
      school_id: school.id, campus_id: campus.id, user_id: uid, role: "owner", status: "active", full_name: clip(meta.full_name, 60).trim() || null
    }) });
    if (!mr.ok) { await sb(`schools?id=eq.${school.id}`, { method: "DELETE" }); return { member: null, notice: "Could not create your school. Please contact support." }; }
    return { ...(await me(uid)), created: true };
  }
  if (meta.account_type === "student" && clip(meta.school_code, 30).trim()) {
    try {
      await join(uid, { code: meta.school_code, consent: true, full_name: meta.full_name, class_name: meta.class_name });
    } catch (e) {
      if (e instanceof HttpError) return { member: null, notice: `${e.message} You can use Math Mind as a personal student and join a school later from "Join school".` };
      throw e;
    }
    return await me(uid);
  }
  return { member: null };
}

async function requestPlan(uid, b) {
  const ctx = await staffContext(uid);
  if (ctx.m.role !== "owner") fail(403, "Only the school owner can request a plan.");
  const plan = ["small", "medium", "large"].includes(b.plan) ? b.plan : "";
  if (!plan) fail(400, "Choose a plan.");
  const dup = list(await sb(`school_plan_requests?school_id=eq.${ctx.school.id}&status=eq.new&requested_plan=eq.${plan}&select=id`))[0];
  if (dup) return { ok: true };
  const r = await sb("school_plan_requests", { method: "POST", headers: { Prefer: "return=minimal" }, body: JSON.stringify({
    school_id: ctx.school.id, requested_plan: plan, requested_by: uid
  }) });
  if (!r.ok) fail(500, "Could not send your request. Please try again.");
  return { ok: true };
}

const POLAR_PRODUCT_ENV = { small: "POLAR_SCHOOL_SMALL_PRODUCT_ID", medium: "POLAR_SCHOOL_MEDIUM_PRODUCT_ID", large: "POLAR_SCHOOL_LARGE_PRODUCT_ID" };

async function checkout(uid, user, b, req) {
  const ctx = await staffContext(uid);
  if (ctx.m.role !== "owner") fail(403, "Only the school owner can buy a plan.");
  const plan = POLAR_PRODUCT_ENV[b.plan] ? b.plan : "";
  if (!plan) fail(400, "Choose a plan.");
  if (ctx.school.plan !== "trial" && ctx.school.plan !== "expired") fail(400, "Your school already has an active plan. To change it, please email us.");
  const productId = process.env[POLAR_PRODUCT_ENV[plan]];
  const token = process.env.POLAR_ACCESS_TOKEN;
  if (!productId || !token) fail(503, "Online payment for school plans is not set up yet. Please email us.");
  const base = process.env.POLAR_SERVER === "sandbox" ? "https://sandbox-api.polar.sh" : "https://api.polar.sh";
  const origin = req.headers.origin || `https://${req.headers.host}`;
  let r;
  try {
    r = await fetch(`${base}/v1/checkouts/`, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        products: [productId],
        customer_email: user.email || undefined,
        success_url: `${origin}/?school_paid=1`,
        metadata: { kind: "school", school_id: ctx.school.id, plan, owner_id: uid }
      }),
      signal: AbortSignal.timeout(15000)
    });
  } catch {
    fail(503, "Could not reach the payment provider. Please try again.");
  }
  const data = await r.json().catch(() => ({}));
  if (!r.ok || !data.url) {
    console.error("Polar checkout error:", r.status, JSON.stringify(data).slice(0, 300));
    fail(502, "Could not open checkout. Please try again or email us.");
  }
  return { url: data.url };
}

async function leave(uid) {
  const m = await myMembership(uid);
  if (!m) return { ok: true };
  if (m.role !== "student") fail(403, "School staff must be removed by the school owner.");
  await sb(`school_members?id=eq.${m.id}`, { method: "DELETE" });
  return { ok: true };
}

export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed." });
  const auth = await verifyUser(req);
  if (!auth.ok) return res.status(auth.status).json({ error: auth.error });
  const uid = auth.user.id;
  const b = req.body && typeof req.body === "object" ? req.body : {};
  try {
    switch (b.action) {
      case "me": return res.status(200).json(await me(uid));
      case "request_plan": return res.status(200).json(await requestPlan(uid, b));
      case "checkout": return res.status(200).json(await checkout(uid, auth.user, b, req));
      case "setup": return res.status(200).json(await setup(uid, auth.user));
      case "join": return res.status(200).json(await join(uid, b));
      case "leave": return res.status(200).json(await leave(uid));
      case "dashboard": return res.status(200).json(await dashboard(uid, b));
      case "student_detail": return res.status(200).json(await studentDetail(uid, b));
      case "approve": return res.status(200).json(await approve(uid, b));
      case "set_class": return res.status(200).json(await setClass(uid, b));
      case "remove": return res.status(200).json(await removeStudent(uid, b));
      case "add_campus": return res.status(200).json(await addCampus(uid, b));
      case "add_staff": return res.status(200).json(await addStaff(uid, b));
      default: return res.status(400).json({ error: "Unknown request." });
    }
  } catch (e) {
    if (e instanceof HttpError) return res.status(e.status).json({ error: e.message });
    console.error("school api error:", e);
    return res.status(500).json({ error: "Something went wrong. Please try again." });
  }
}
