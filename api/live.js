export const config = { maxDuration: 30 };

const DAILY = "https://api.daily.co/v1";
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
const rpc = async (name, args) => (await sb(`rpc/${name}`, { method: "POST", body: JSON.stringify(args) }));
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

async function profileOf(uid) {
  const r = await sb(`profiles?id=eq.${uid}&select=id,username,role`);
  return list(r)[0] || null;
}
async function namesOf(ids) {
  const uniq = [...new Set(ids)].filter(Boolean);
  if (!uniq.length) return {};
  const rows = list(await sb(`profiles?id=${inList(uniq)}&select=id,username`));
  const m = {};
  rows.forEach(p => { m[p.id] = p.username; });
  return m;
}

class HttpError extends Error { constructor(status, message) { super(message); this.status = status; } }
const fail = (status, message) => { throw new HttpError(status, message); };

async function daily(path, method, body) {
  const key = process.env.DAILY_API_KEY;
  if (!key) fail(500, "Video is not configured on the server.");
  const r = await fetch(`${DAILY}${path}`, {
    method,
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: body ? JSON.stringify(body) : undefined,
    signal: AbortSignal.timeout(12000)
  });
  const text = await r.text();
  let data = null;
  try { data = text ? JSON.parse(text) : null; } catch { data = text; }
  if (!r.ok) console.error("Daily error:", method, path, r.status, String(text).slice(0, 200));
  return { ok: r.ok, status: r.status, data };
}

async function requireTeacher(uid) {
  const p = await profileOf(uid);
  if (!p || p.role !== "teacher") fail(403, "Only approved teachers can do this.");
  return p;
}
async function ownGroup(uid, gid) {
  if (!UUID.test(String(gid || ""))) fail(400, "Invalid group.");
  const g = list(await sb(`live_groups?id=eq.${gid}&teacher_id=eq.${uid}&select=id,name`))[0];
  if (!g) fail(403, "This is not your group.");
  return g;
}
async function ownClass(uid, cid) {
  if (!UUID.test(String(cid || ""))) fail(400, "Invalid class.");
  const c = list(await sb(`live_classes?id=eq.${cid}&teacher_id=eq.${uid}&select=*`))[0];
  if (!c) fail(403, "This is not your class.");
  return c;
}

function cleanClassFields(b, partial) {
  const out = {};
  if (!partial || b.title !== undefined) {
    const title = clip(b.title, 120).trim();
    if (!title) fail(400, "Please enter a class title.");
    out.title = title;
  }
  if (!partial || b.topic !== undefined) out.topic = clip(b.topic, 160).trim() || null;
  if (!partial || b.scheduled_start !== undefined) {
    const d = new Date(b.scheduled_start);
    if (isNaN(d.getTime())) fail(400, "Please choose a valid date and time.");
    if (d.getTime() < Date.now() - 5 * 60000) fail(400, "The class time must be in the future.");
    out.scheduled_start = d.toISOString();
  }
  if (!partial || b.duration_min !== undefined) {
    const n = parseInt(b.duration_min, 10);
    if (!(n >= 15 && n <= 180)) fail(400, "Duration must be between 15 and 180 minutes.");
    out.duration_min = n;
  }
  return out;
}

async function ensureRoom(cls) {
  let row = list(await sb(`live_class_rooms?class_id=eq.${cls.id}&select=room_name,room_url`))[0];
  if (row) return row;
  const name = `mm-${cls.id}`;
  const exp = Math.floor((Date.parse(cls.started_at || new Date().toISOString()) + (cls.duration_min + 60) * 60000) / 1000);
  let r = await daily("/rooms", "POST", {
    name, privacy: "private",
    properties: {
      exp, max_participants: 6, eject_at_room_exp: true,
      enable_chat: true, enable_hand_raising: true, enable_people_ui: true,
      enable_screenshare: true, enable_knocking: false, enable_prejoin_ui: true
    }
  });
  if (!r.ok) {
    const g = await daily(`/rooms/${name}`, "GET");
    if (!g.ok) fail(502, "Could not create the video room. Please try again.");
    r = g;
  }
  const url = r.data && r.data.url;
  if (!url) fail(502, "Could not create the video room. Please try again.");
  await sb("live_class_rooms?on_conflict=class_id", {
    method: "POST",
    headers: { Prefer: "resolution=ignore-duplicates,return=minimal" },
    body: JSON.stringify({ class_id: cls.id, provider: "daily", room_name: name, room_url: url })
  });
  return { room_name: name, room_url: url };
}

async function joinFlow(uid, cid) {
  if (!UUID.test(String(cid || ""))) fail(400, "Invalid class.");
  await rpc("live_expire_stale", {});
  const jr = await rpc("live_join_class", { p_class: cid, p_user: uid, p_require_live_plan: false });
  const j = jr.data;
  if (!jr.ok || !j) fail(500, "Could not join the class. Please try again.");
  if (!j.ok) {
    const code = j.code === "full" ? 409 : j.code === "not_enrolled" || j.code === "no_plan" ? 403 : 400;
    fail(code, j.message || "You cannot join this class.");
  }
  try {
    const cls = list(await sb(`live_classes?id=eq.${cid}&select=*`))[0];
    if (!cls) fail(404, "Class not found.");
    const room = await ensureRoom(cls);
    const prof = await profileOf(uid);
    const isTeacher = j.role === "teacher";
    const exp = Math.floor((Date.parse(cls.started_at) + (cls.duration_min + 60) * 60000) / 1000);
    const tk = await daily("/meeting-tokens", "POST", {
      properties: {
        room_name: room.room_name,
        user_name: (prof && prof.username) || (isTeacher ? "Teacher" : "Student"),
        user_id: uid,
        is_owner: isTeacher,
        enable_screenshare: isTeacher,
        exp
      }
    });
    if (!tk.ok || !tk.data || !tk.data.token) fail(502, "Could not create your video access. Please try again.");
    return {
      room_url: room.room_url, token: tk.data.token, role: j.role,
      title: cls.title, topic: cls.topic, started_at: cls.started_at, duration_min: cls.duration_min
    };
  } catch (e) {
    await rpc("live_leave_class", { p_class: cid, p_user: uid });
    throw e;
  }
}

function attendanceByClass(rows) {
  const m = {};
  rows.forEach(p => {
    const key = `${p.class_id}|${p.user_id}`;
    const end = p.left_at || p.last_seen_at;
    const secs = Math.max(0, Math.round((Date.parse(end) - Date.parse(p.joined_at)) / 1000));
    if (!m[key]) m[key] = { class_id: p.class_id, user_id: p.user_id, first_joined_at: p.joined_at, seconds: 0 };
    m[key].seconds += secs;
    if (p.joined_at < m[key].first_joined_at) m[key].first_joined_at = p.joined_at;
  });
  return Object.values(m);
}

async function overview(uid, role) {
  await rpc("live_expire_stale", {});
  if (role === "teacher") {
    const groups = list(await sb(`live_groups?teacher_id=eq.${uid}&order=created_at.asc&select=id,name`));
    const gids = groups.map(g => g.id);
    const members = gids.length ? list(await sb(`live_group_students?group_id=${inList(gids)}&select=group_id,student_id`)) : [];
    const classes = list(await sb(`live_classes?teacher_id=eq.${uid}&order=scheduled_start.desc&limit=60&select=id,group_id,title,topic,scheduled_start,duration_min,status,started_at,ended_at`));
    const cids = classes.map(c => c.id);
    const parts = cids.length ? list(await sb(`live_class_participants?class_id=${inList(cids)}&role=eq.student&select=class_id,user_id,joined_at,left_at,last_seen_at`)) : [];
    const materials = list(await sb(`live_materials?teacher_id=eq.${uid}&order=created_at.desc&limit=50&select=id,group_id,class_id,title,kind,description,url,due_at,created_at`));
    const names = await namesOf([...members.map(m => m.student_id), ...parts.map(p => p.user_id)]);
    const cutoff = Date.now() - 90000;
    const active = parts.filter(p => !p.left_at && Date.parse(p.last_seen_at) > cutoff).map(p => ({ class_id: p.class_id, user_id: p.user_id }));
    return { role, groups, members, classes, materials, names, attendance: attendanceByClass(parts), active };
  }
  const mem = list(await sb(`live_group_students?student_id=eq.${uid}&select=group_id`));
  const gids = mem.map(m => m.group_id);
  const groups = gids.length ? list(await sb(`live_groups?id=${inList(gids)}&select=id,name,teacher_id`)) : [];
  const classes = gids.length ? list(await sb(`live_classes?group_id=${inList(gids)}&order=scheduled_start.desc&limit=60&select=id,group_id,teacher_id,title,topic,scheduled_start,duration_min,status,started_at,ended_at`)) : [];
  const materials = gids.length ? list(await sb(`live_materials?group_id=${inList(gids)}&order=created_at.desc&limit=50&select=id,group_id,class_id,title,kind,description,url,due_at,created_at`)) : [];
  const parts = list(await sb(`live_class_participants?user_id=eq.${uid}&role=eq.student&select=class_id,user_id,joined_at,left_at,last_seen_at`));
  const notifications = list(await sb(`live_notifications?user_id=eq.${uid}&order=created_at.desc&limit=30&select=id,class_id,type,message,created_at,read_at`));
  const names = await namesOf([...groups.map(g => g.teacher_id), ...classes.map(c => c.teacher_id)]);
  return { role: "student", groups, classes, materials, notifications, names, attendance: attendanceByClass(parts) };
}

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ error: "Only POST requests are allowed." });
  }
  const auth = await verifyUser(req);
  if (!auth.ok) return res.status(auth.status).json({ error: auth.error });
  if (!process.env.SUPABASE_SERVICE_ROLE_KEY) return res.status(500).json({ error: "Server configuration is missing." });

  const uid = auth.user.id;
  try {
    const b = typeof req.body === "string" ? JSON.parse(req.body || "{}") : (req.body || {});
    const action = b.action;

    if (action === "overview") {
                 const p = await profileOf(uid);
      const isTeacher = !!(p && p.role === "teacher");
      const asTeacher = isTeacher && b.as !== "student";
      const out = await overview(uid, asTeacher ? "teacher" : "student");
      const meta = auth.user.user_metadata || {};
      return res.status(200).json({
        ...out,
        can_teach: isTeacher,
        teacher_pending: !isTeacher && meta.account_type === "teacher"
      });
    }

    if (action === "create_group") {
      await requireTeacher(uid);
      const name = clip(b.name, 80).trim();
      if (!name) fail(400, "Please enter a group name.");
      const r = await sb("live_groups", { method: "POST", headers: { Prefer: "return=representation" }, body: JSON.stringify({ teacher_id: uid, name }) });
      if (!r.ok) fail(500, "Could not create the group.");
      return res.status(200).json({ ok: true });
    }

    if (action === "add_student") {
      await requireTeacher(uid);
      await ownGroup(uid, b.group_id);
      const username = clip(b.username, 40).trim().replace(/^@/, "").toLowerCase();
      if (!username) fail(400, "Please enter the student's username.");
      const found = list(await sb(`profiles?username=eq.${encodeURIComponent(username)}&select=id,username,role`))[0];
      if (!found) fail(404, "No student found with that username.");
      if (found.role === "teacher") fail(400, "That account is a teacher account.");
      const r = await sb("live_group_students?on_conflict=group_id,student_id", {
        method: "POST", headers: { Prefer: "resolution=ignore-duplicates,return=minimal" },
        body: JSON.stringify({ group_id: b.group_id, student_id: found.id })
      });
      if (!r.ok) fail(500, "Could not add the student.");
      return res.status(200).json({ ok: true, username: found.username });
    }

    if (action === "remove_student") {
      await requireTeacher(uid);
      await ownGroup(uid, b.group_id);
      if (!UUID.test(String(b.student_id || ""))) fail(400, "Invalid student.");
      await sb(`live_group_students?group_id=eq.${b.group_id}&student_id=eq.${b.student_id}`, { method: "DELETE" });
      return res.status(200).json({ ok: true });
    }

    if (action === "create_class") {
      await requireTeacher(uid);
      await ownGroup(uid, b.group_id);
      const f = cleanClassFields(b, false);
      const r = await sb("live_classes", { method: "POST", headers: { Prefer: "return=minimal" }, body: JSON.stringify({ ...f, teacher_id: uid, group_id: b.group_id }) });
      if (!r.ok) fail(500, "Could not schedule the class.");
      return res.status(200).json({ ok: true });
    }

    if (action === "update_class") {
      await requireTeacher(uid);
      const c = await ownClass(uid, b.class_id);
      if (c.status !== "scheduled") fail(400, "Only scheduled classes can be edited.");
      const f = cleanClassFields(b, true);
      const r = await sb(`live_classes?id=eq.${c.id}&status=eq.scheduled`, { method: "PATCH", headers: { Prefer: "return=minimal" }, body: JSON.stringify(f) });
      if (!r.ok) fail(500, "Could not update the class.");
      return res.status(200).json({ ok: true });
    }

    if (action === "cancel_class") {
      await requireTeacher(uid);
      await ownClass(uid, b.class_id);
      const r = await rpc("live_cancel_class", { p_class: b.class_id, p_teacher: uid });
      if (!r.ok || !r.data || !r.data.ok) fail(400, (r.data && r.data.message) || "Could not cancel the class.");
      return res.status(200).json({ ok: true });
    }

    if (action === "start") {
      await requireTeacher(uid);
      await ownClass(uid, b.class_id);
      await rpc("live_expire_stale", {});
      const r = await rpc("live_start_class", { p_class: b.class_id, p_teacher: uid });
      if (!r.ok || !r.data || !r.data.ok) fail(400, (r.data && r.data.message) || "Could not start the class.");
      return res.status(200).json(await joinFlow(uid, b.class_id));
    }

    if (action === "join") {
      return res.status(200).json(await joinFlow(uid, b.class_id));
    }

    if (action === "heartbeat") {
      if (!UUID.test(String(b.class_id || ""))) fail(400, "Invalid class.");
      const r = await rpc("live_heartbeat", { p_class: b.class_id, p_user: uid });
      const c = list(await sb(`live_classes?id=eq.${b.class_id}&select=status`))[0];
      return res.status(200).json({ alive: r.data === true, status: c ? c.status : "unknown" });
    }

    if (action === "leave") {
      if (!UUID.test(String(b.class_id || ""))) fail(400, "Invalid class.");
      await rpc("live_leave_class", { p_class: b.class_id, p_user: uid });
      return res.status(200).json({ ok: true });
    }

    if (action === "end") {
      await requireTeacher(uid);
      await ownClass(uid, b.class_id);
      await rpc("live_end_class", { p_class: b.class_id, p_teacher: uid });
      const room = list(await sb(`live_class_rooms?class_id=eq.${b.class_id}&select=room_name`))[0];
      if (room) await daily(`/rooms/${room.room_name}`, "DELETE").catch(() => {});
      return res.status(200).json({ ok: true });
    }

    if (action === "add_material") {
      await requireTeacher(uid);
      await ownGroup(uid, b.group_id);
      const kind = b.kind === "assignment" ? "assignment" : "link";
      const title = clip(b.title, 120).trim();
      if (!title) fail(400, "Please enter a title.");
      let url = null;
      if (kind === "link") {
        url = clip(b.url, 500).trim();
        if (!/^https?:\/\//i.test(url)) fail(400, "Please enter a link that starts with http:// or https://");
      }
      const description = clip(b.description, 1500).trim() || null;
      if (kind === "assignment" && !description) fail(400, "Please describe the assignment.");
      let due = null;
      if (b.due_at) { const d = new Date(b.due_at); if (!isNaN(d.getTime())) due = d.toISOString(); }
      const r = await sb("live_materials", { method: "POST", headers: { Prefer: "return=minimal" },
        body: JSON.stringify({ teacher_id: uid, group_id: b.group_id, title, kind, url, description, due_at: due }) });
      if (!r.ok) fail(500, "Could not save the material.");
      return res.status(200).json({ ok: true });
    }

    if (action === "delete_material") {
      await requireTeacher(uid);
      if (!UUID.test(String(b.material_id || ""))) fail(400, "Invalid material.");
      await sb(`live_materials?id=eq.${b.material_id}&teacher_id=eq.${uid}`, { method: "DELETE" });
      return res.status(200).json({ ok: true });
    }

    if (action === "read_notifications") {
      await sb(`live_notifications?user_id=eq.${uid}&read_at=is.null`, { method: "PATCH", headers: { Prefer: "return=minimal" }, body: JSON.stringify({ read_at: new Date().toISOString() }) });
      return res.status(200).json({ ok: true });
    }

    return res.status(400).json({ error: "Unknown request." });
  } catch (e) {
    if (e instanceof HttpError) return res.status(e.status).json({ error: e.message });
    console.error("Live error:", e && e.message);
    return res.status(500).json({ error: "Something went wrong. Please try again." });
  }
}
