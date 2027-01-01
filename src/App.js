import React, { useState, useRef, useEffect, useCallback } from "react";
import { createClient } from "@supabase/supabase-js";
import DailyIframe from "@daily-co/daily-js";

// ─── CONFIG ──────────────────────────────────────────────────────────────────
const XP_MAP = { Easy: 5, Medium: 10, Hard: 15 };
const HINT_FREE = 3;
const HINT_COST = 15;
const DC = { Easy: "#22C55E", Medium: "#F59E0B", Hard: "#EF4444" };
const DB = { Easy: "#052E16", Medium: "#1C1200", Hard: "#1C0000" };

// ─── BOOKS ───────────────────────────────────────────────────────────────────
const BOOKS = {
  D1:{label:"Book 1",subtitle:"Foundation",color:"#3B82F6",chapters:[
    {id:"1",title:"Primes, HCF and LCM",sections:[{id:"1.1",title:"Prime numbers"},{id:"1.2",title:"Square roots and cube roots"},{id:"1.3",title:"HCF and LCM"}]},
    {id:"2",title:"Fractions",sections:[{id:"2.1",title:"Fractions and mixed numbers"},{id:"2.2",title:"Adding and subtracting fractions"},{id:"2.3",title:"Multiplying fractions"},{id:"2.4",title:"Dividing fractions"}]},
    {id:"3",title:"Decimals",sections:[{id:"3.1",title:"Decimals and fractions"},{id:"3.2",title:"Operations with decimals"},{id:"3.3",title:"Unit conversions"}]},
    {id:"4",title:"Integers, Rational and Real Numbers",sections:[{id:"4.1",title:"Negative numbers"},{id:"4.2",title:"Adding/subtracting negative integers"},{id:"4.3",title:"Multiplying/dividing negative integers"},{id:"4.4",title:"Negative fractions"},{id:"4.5",title:"Negative decimals"},{id:"4.6",title:"Rational and irrational numbers"}]},
    {id:"5",title:"Approximation and Estimation",sections:[{id:"5.1",title:"Rounding and significant figures"},{id:"5.2",title:"Limits of accuracy"},{id:"5.3",title:"Approximation errors"},{id:"5.4",title:"Estimation in real-world contexts"}]},
    {id:"6",title:"Basic Algebra",sections:[{id:"6.1",title:"Algebraic concepts and notations"},{id:"6.2",title:"Adding and subtracting linear terms"},{id:"6.3",title:"Expansion and factorisation"},{id:"6.4",title:"Fractional coefficients"}]},
    {id:"7",title:"Linear Equations",sections:[{id:"7.1",title:"Linear equations"},{id:"7.2",title:"Fractional linear equations"},{id:"7.3",title:"Applications of linear equations"},{id:"7.4",title:"Mathematical formulae"}]},
    {id:"8",title:"Percentage",sections:[{id:"8.1",title:"Percentage"},{id:"8.2",title:"Percentage change and reverse percentage"}]},
    {id:"9",title:"Ratio and Rate",sections:[{id:"9.1",title:"Ratio"},{id:"9.2",title:"Rate"},{id:"9.3",title:"Speed"}]},
    {id:"10",title:"Basic Geometry",sections:[{id:"10.1",title:"Geometrical concepts"},{id:"10.2",title:"Angles from intersecting lines"},{id:"10.3",title:"Angles with parallel lines"}]},
    {id:"11",title:"Polygons and Constructions",sections:[{id:"11.1",title:"Triangles"},{id:"11.2",title:"Quadrilaterals"},{id:"11.3",title:"Geometrical constructions"},{id:"11.4",title:"Polygons"}]},
    {id:"12",title:"Perimeter and Area",sections:[{id:"12.1",title:"Unit conversion"},{id:"12.2",title:"Rectangles and triangles"},{id:"12.3",title:"Parallelograms"},{id:"12.4",title:"Trapeziums"},{id:"12.5",title:"Circles"}]},
    {id:"13",title:"Statistical Data Handling",sections:[{id:"13.1",title:"Frequency table"},{id:"13.2",title:"Pictogram"},{id:"13.3",title:"Bar graph"},{id:"13.4",title:"Pie chart"},{id:"13.5",title:"Evaluating statistical data"},{id:"13.6",title:"Statistical investigation"}]},
  ]},
  D2:{label:"Book 2",subtitle:"Core",color:"#10B981",chapters:[
    {id:"1",title:"Linear Functions and Graphs",sections:[{id:"1.1",title:"Cartesian coordinates"},{id:"1.2",title:"Functions"},{id:"1.3",title:"Linear functions"},{id:"1.4",title:"Applications of linear graphs"}]},
    {id:"2",title:"Linear Graphs and Simultaneous Equations",sections:[{id:"2.1",title:"Equations of straight lines"},{id:"2.2",title:"Graphs of ax + by = k"},{id:"2.3",title:"Graphical simultaneous equations"},{id:"2.4",title:"Algebraic simultaneous equations"},{id:"2.5",title:"Real-world applications"}]},
    {id:"3",title:"Linear Inequalities",sections:[{id:"3.1",title:"Simple inequalities"},{id:"3.2",title:"Solving linear inequalities"},{id:"3.3",title:"Problems with inequalities"},{id:"3.4",title:"Simultaneous inequalities"},{id:"3.5",title:"Problems with simultaneous inequalities"},{id:"3.6",title:"Inequalities in two variables"}]},
    {id:"4",title:"Expansion and Factorisation",sections:[{id:"4.1",title:"Quadratic expressions"},{id:"4.2",title:"Expansion of (a+b)(c+d)"},{id:"4.3",title:"Complex expansions"},{id:"4.4",title:"Factorisation of quadratics"},{id:"4.5",title:"Factorisation of (a+b)(c+d)"},{id:"4.6",title:"Special identities (expansion)"},{id:"4.7",title:"Special identities (factorisation)"}]},
    {id:"5",title:"Number Patterns",sections:[{id:"5.1",title:"Number sequences"},{id:"5.2",title:"Sequences and patterns"}]},
    {id:"6",title:"Financial Transactions",sections:[{id:"6.1",title:"Percentage, ratio and rate"},{id:"6.2",title:"Profit, loss, discount"},{id:"6.3",title:"Taxation, zakat and ushr"},{id:"6.4",title:"Insurance and hire purchase"},{id:"6.5",title:"Inheritance and partnership"}]},
    {id:"7",title:"Direct and Inverse Proportion",sections:[{id:"7.1",title:"Direct proportion"},{id:"7.2",title:"Graphical direct proportion"},{id:"7.3",title:"Other forms of direct proportion"},{id:"7.4",title:"Inverse proportion"},{id:"7.5",title:"Graphical inverse proportion"},{id:"7.6",title:"Other forms of inverse proportion"}]},
    {id:"8",title:"Congruence and Similarity",sections:[{id:"8.1",title:"Congruent figures"},{id:"8.2",title:"Similar figures"},{id:"8.3",title:"Similarity and enlargement"}]},
    {id:"9",title:"Pythagoras' Theorem",sections:[{id:"9.1",title:"Pythagoras' Theorem"},{id:"9.2",title:"Real-world applications"},{id:"9.3",title:"Converse of Pythagoras"}]},
    {id:"10",title:"Trigonometric Ratios",sections:[{id:"10.1",title:"Trigonometric ratios"},{id:"10.2",title:"Finding unknown sides"},{id:"10.3",title:"Finding unknown angles"},{id:"10.4",title:"Real-world applications"}]},
    {id:"11",title:"Volume and Surface Area",sections:[{id:"11.1",title:"Unit conversion"},{id:"11.2",title:"3D solids"},{id:"11.3",title:"Cubes and cuboids"},{id:"11.4",title:"Prisms"},{id:"11.5",title:"Cylinders"},{id:"11.6",title:"Composite solids"},{id:"11.7",title:"Symmetry in prisms"}]},
    {id:"12",title:"Sets and Probability",sections:[{id:"12.1",title:"Sets and notation"},{id:"12.2",title:"Venn diagrams"},{id:"12.3",title:"Probability and sample space"},{id:"12.4",title:"Probability of single events"},{id:"12.5",title:"Further probability"},{id:"12.6",title:"Experimental probability"}]},
  ]},
  D3:{label:"Book 3",subtitle:"Extended",color:"#8B5CF6",chapters:[
    {id:"1",title:"Algebraic Fractions and Formulae",sections:[{id:"1.1",title:"Algebraic fractions"},{id:"1.2",title:"Multiplying/dividing algebraic fractions"},{id:"1.3",title:"Adding/subtracting algebraic fractions"},{id:"1.4",title:"Equations with algebraic fractions"},{id:"1.5",title:"Manipulating formulae"}]},
    {id:"2",title:"Quadratic Equations and Graphs",sections:[{id:"2.1",title:"Solving by factorisation"},{id:"2.2",title:"Quadratic functions and graphs"},{id:"2.3",title:"Sketching quadratic graphs"}]},
    {id:"3",title:"Quadratic and Fractional Equations",sections:[{id:"3.1",title:"Completing the square"},{id:"3.2",title:"Quadratic formula"},{id:"3.3",title:"Fractional to quadratic equations"},{id:"3.4",title:"Graphical method"},{id:"3.5",title:"Real-world applications"}]},
    {id:"4",title:"Indices, Surds and Standard Form",sections:[{id:"4.1",title:"Indices"},{id:"4.2",title:"Laws of indices"},{id:"4.3",title:"Zero and negative indices"},{id:"4.4",title:"Rational indices"},{id:"4.5",title:"Surds"},{id:"4.6",title:"Exponential growth and decay"},{id:"4.7",title:"Standard form"}]},
    {id:"5",title:"Coordinate Geometry",sections:[{id:"5.1",title:"Length of a line segment"},{id:"5.2",title:"Gradient of a line"},{id:"5.3",title:"Equation of a straight line"},{id:"5.4",title:"Midpoint"},{id:"5.5",title:"Parallel and perpendicular lines"},{id:"5.6",title:"Lines involving parallel/perpendicular"}]},
    {id:"6",title:"Graphs of Functions",sections:[{id:"6.1",title:"Cubic functions"},{id:"6.2",title:"Reciprocal functions"},{id:"6.3",title:"Functions involving √x"},{id:"6.4",title:"Exponential functions"},{id:"6.5",title:"Rational functions"},{id:"6.6",title:"Gradient of a curve"},{id:"6.7",title:"Real-world graph applications"}]},
    {id:"7",title:"Pyramids, Cones and Spheres",sections:[{id:"7.1",title:"Pyramids"},{id:"7.2",title:"Cones"},{id:"7.3",title:"Spheres"},{id:"7.4",title:"Composite solids"}]},
    {id:"8",title:"Averages of Statistical Data",sections:[{id:"8.1",title:"Mean"},{id:"8.2",title:"Median"},{id:"8.3",title:"Mode"},{id:"8.4",title:"Measures of central tendency"}]},
  ]},
  D4:{label:"Book 4",subtitle:"Advanced",color:"#EF4444",chapters:[
    {id:"1",title:"Linear Inequalities in Two Variables",sections:[{id:"1.1",title:"Linear inequalities in two variables"},{id:"1.2",title:"Systems of inequalities"}]},
    {id:"2",title:"Further Sets",sections:[{id:"2.1",title:"Venn diagrams in problem sums"},{id:"2.2",title:"Formulas in set theory"}]},
    {id:"3",title:"Probability of Combined Events",sections:[{id:"3.1",title:"Single event probability"},{id:"3.2",title:"Combined events and tree diagrams"},{id:"3.3",title:"Addition law"},{id:"3.4",title:"Multiplication law"}]},
    {id:"4",title:"Statistical Data Analysis",sections:[{id:"4.1",title:"Cumulative frequency"},{id:"4.2",title:"Median, quartiles and IQR"},{id:"4.3",title:"Box-and-whisker plots"},{id:"4.4",title:"Standard deviation"}]},
    {id:"5",title:"Matrices",sections:[{id:"5.1",title:"Introduction to matrices"},{id:"5.2",title:"Addition and subtraction"},{id:"5.3",title:"Matrix multiplication"},{id:"5.4",title:"Determinant"},{id:"5.5",title:"Inverse of a matrix"},{id:"5.6",title:"Applications of matrices"}]},
    {id:"6",title:"Further Geometrical Transformations",sections:[{id:"6.1",title:"Enlargement"},{id:"6.2",title:"Transformations and matrices"},{id:"6.3",title:"Transformation matrix for enlargement"},{id:"6.4",title:"Inverse and combined transformations"}]},
    {id:"7",title:"Vectors",sections:[{id:"7.1",title:"Vectors in two dimensions"},{id:"7.2",title:"Addition of vectors"},{id:"7.3",title:"Vector subtraction"},{id:"7.4",title:"Scalar multiples"},{id:"7.5",title:"Vector in terms of two others"},{id:"7.6",title:"Position vectors"},{id:"7.7",title:"Applications of vectors"}]},
    {id:"8",title:"Loci",sections:[{id:"8.1",title:"Introduction to loci"},{id:"8.2",title:"Locus theorems"},{id:"8.3",title:"Intersection of loci"},{id:"8.4",title:"Further loci"}]},
    {id:"9",title:"Revision: Numbers and Algebra",sections:[{id:"9.1",title:"Numbers and percentages"},{id:"9.2",title:"Proportion, ratio, rate and speed"},{id:"9.3",title:"Algebraic manipulation"},{id:"9.4",title:"Equations and inequalities"},{id:"9.5",title:"Functions and graphs"},{id:"9.6",title:"Graphs in practical situations"},{id:"9.7",title:"Sets"},{id:"9.8",title:"Matrices"}]},
    {id:"10",title:"Revision: Geometry and Measurement",sections:[{id:"10.1",title:"Angles, triangles and polygons"},{id:"10.2",title:"Congruence and similarity"},{id:"10.3",title:"Pythagoras and trigonometry"},{id:"10.4",title:"Mensuration"},{id:"10.5",title:"Transformations and symmetry"},{id:"10.6",title:"Coordinate geometry"},{id:"10.7",title:"Vectors"},{id:"10.8",title:"Properties of circles"}]},
    {id:"11",title:"Revision: Probability and Statistics",sections:[{id:"11.1",title:"Probability"},{id:"11.2",title:"Statistics"}]},
  ]},
};

// ─── SUPABASE (database + login) ─────────────────────────────────────────────
const SB_URL = process.env.REACT_APP_SUPABASE_URL;
const SB_KEY = process.env.REACT_APP_SUPABASE_PUBLISHABLE_KEY;
const supabase = SB_URL && SB_KEY ? createClient(SB_URL, SB_KEY) : null;

async function syncPlan() {
  if (!supabase) return null;
  try {
    const { data: sess } = await supabase.auth.getSession();
    const token = sess && sess.session ? sess.session.access_token : null;
    if (!token) return null;
    const res = await fetch("/api/sync-plan", { method: "POST", headers: { Authorization: `Bearer ${token}` } });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) return { error: data.error || `HTTP ${res.status}` };
    return data;
  } catch (e) { return null; }
}

async function loadProfile(userId) {
  const { data, error } = await supabase
    .from("profiles")
    .select("username, progress, role, plan, bonus_hints")
    .eq("id", userId)
    .single();
  if (error) throw error;
  return data;
}

async function saveProgressRemote(userId, progress) {
  if (!supabase || !userId) return;
  const { error } = await supabase.from("profiles").update({ progress }).eq("id", userId);
  if (error) console.error("Progress save failed:", error.message);
}

function normalizeProgress(p) {
  const base = freshProgress();
  const src = p && typeof p === "object" ? p : {};
  const out = {
    ...base,
    ...src,
    totalSolved: { ...base.totalSolved, ...(src.totalSolved || {}) },
    chapterProgress: src.chapterProgress || {},
  };
  if (out.hintsResetDate !== todayStr()) { out.hintsUsedToday = 0; out.hintsResetDate = todayStr(); }
  return out;
}

// ─── PROGRESS HELPERS ────────────────────────────────────────────────────────
function todayStr() { return new Date().toISOString().slice(0, 10); }

function freshProgress() {
  return {
    xp: 0,
    hintsUsedToday: 0,
    hintsResetDate: todayStr(),
    chapterProgress: {},
    totalSolved: { Easy: 0, Medium: 0, Hard: 0 },
  };
}

function xpToLevel(xp) {
  const t = [0,50,130,250,420,650,950,1350,1900,2600];
  let lv = 1;
  for (let i = 0; i < t.length; i++) { if (xp >= t[i]) lv = i + 1; }
  return { level: lv, current: xp - (t[lv-1]||0), next: (t[lv]||9999) - (t[lv-1]||0) };
}

function cleanMath(t) {
  if (typeof t !== "string") return t;
  let s = t;
  for (let i = 0; i < 3; i++) {
    s = s.replace(/\\frac\s*\{([^{}]*)\}\s*\{([^{}]*)\}/g, "($1)/($2)");
  }
  s = s
    .replace(/\\sqrt\s*\{([^{}]*)\}/g, "√($1)")
    .replace(/\\(?:left|right)/g, "")
    .replace(/\\times/g, "×")
    .replace(/\\div/g, "÷")
    .replace(/\\cdot/g, "·")
    .replace(/\\leq?/g, "≤")
    .replace(/\\geq?/g, "≥")
    .replace(/\\neq/g, "≠")
    .replace(/\\pi/g, "π")
    .replace(/\\theta/g, "θ")
    .replace(/\\circ/g, "°")
    .replace(/\\%/g, "%")
    .replace(/\^\{([^{}]*)\}/g, "^$1")
    .replace(/_\{([^{}]*)\}/g, "_$1")
    .replace(/\\[()[\]]/g, "")
    .replace(/\$/g, "");
  return s;
}

function cleanDeep(v) {
  if (typeof v === "string") return cleanMath(v);
  if (Array.isArray(v)) return v.map(cleanDeep);
  if (v && typeof v === "object") {
    const o = {};
    for (const k in v) o[k] = cleanDeep(v[k]);
    return o;
  }
  return v;
}

const RECENT_KEY = "nsm_recent_questions";

function getRecent(key) {
  try {
    const all = JSON.parse(localStorage.getItem(RECENT_KEY) || "{}");
    return Array.isArray(all[key]) ? all[key] : [];
  } catch { return []; }
}

function saveRecent(key, text) {
  try {
    const all = JSON.parse(localStorage.getItem(RECENT_KEY) || "{}");
    const list = Array.isArray(all[key]) ? all[key] : [];
    list.push(String(text || "").slice(0, 160));
    all[key] = list.slice(-6);
    localStorage.setItem(RECENT_KEY, JSON.stringify(all));
  } catch {}
}

function makeExtraRules(recent) {
  const seed = Math.random().toString(36).slice(2, 8);
  const themes = ["money and shopping", "sports", "travel and speed", "school and exams", "construction", "cooking", "science lab", "cricket", "farming", "no real-world context"];
  const theme = themes[Math.floor(Math.random() * themes.length)];
  let t = `\n\nExtra rules:\n- Use plain text only. Never use $ signs or LaTeX. Write powers as x^2, roots as sqrt(x), fractions as 3/4, money as Rs 50.\n- Variation seed: ${seed}. Use brand-new numbers, wording and sub-skill. Suggested context: ${theme}.`;
  if (recent.length) {
    t += `\n- Do NOT repeat or closely copy any of these earlier questions:\n` + recent.map(r => `  * ${r}`).join("\n");
  }
  t += `\n- Return ONLY the JSON object.`;
  return t;
}

async function callAI(prompt, kind = "check") {
  if (!supabase) throw new Error("Supabase setup is missing. Please contact support.");
  const { data: sess } = await supabase.auth.getSession();
  const token = sess && sess.session ? sess.session.access_token : null;
  if (!token) throw new Error("Your session has expired. Please sign in again.");

  const res = await fetch("/api/ai", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Authorization": `Bearer ${token}`
    },
    body: JSON.stringify({ prompt, kind })
  });

  const raw = await res.text();
  let data;

  try {
    data = JSON.parse(raw);
  } catch {
    const message = `AI backend returned an invalid response (HTTP ${res.status}).`;
    console.error(message);
    throw new Error(message);
  }

  if (!res.ok) {
    const message = data.error || `AI request failed (HTTP ${res.status}).`;
    console.error("AI request failed:", message);
    const err = new Error(message);
    if (res.status === 429) err.code = "limit";
    throw err;
  }

  return cleanDeep(data);
}

function makeQPrompt(bookLabel, chTitle, secTitle, diff) {
  const guide = {
    Easy: "straightforward, single or simple two-step, basic application.",
    Medium: "multi-step, combining two ideas, moderate challenge.",
    Hard: "multi-step reasoning, deeper thinking, real-world context."
  };
  return `Cambridge O Level NSM examiner. Book: ${bookLabel}, Chapter: "${chTitle}", Section: "${secTitle}", Difficulty: ${diff} (${guide[diff]})

Generate ONE exercise question at this difficulty. No labels, no intro text.

Return ONLY valid JSON:
{"question":"Full question text","parts":["(a)...","(b)..."],"hasParts":true,"marks":4,"steps":[{"label":"Step label","task":"What to compute","answer":"exact answer","hint":"Hint without giving answer"}],"fullSolution":"Complete worked solution"}`;
}

function makeCheckPrompt(task, correct, student) {
  return `Cambridge maths marker. Task: "${task}" Correct: "${correct}" Student: "${student}"
Mathematically equivalent? Be lenient with equivalent forms.
Return ONLY: {"correct":true,"errorMessage":"if wrong","hint":"helpful hint"}`;
}

// ─── AD COMPONENT ────────────────────────────────────────────────────────────
const ADSENSE_CLIENT = process.env.REACT_APP_ADSENSE_CLIENT;
const ADSENSE_SLOT = process.env.REACT_APP_ADSENSE_SLOT;
let CURRENT_PLAN = "free";

function AdBanner() {
  const show = !!ADSENSE_CLIENT && !!ADSENSE_SLOT && !["plus", "live"].includes(CURRENT_PLAN);
  useEffect(() => {
    if (!show) return;
    try { (window.adsbygoogle = window.adsbygoogle || []).push({}); } catch (e) {}
  }, [show]);
  if (!show) return null;
  return (
    <div style={{margin:"12px 0",textAlign:"center",overflow:"hidden"}}>
      <ins className="adsbygoogle"
        style={{display:"block"}}
        data-ad-client={ADSENSE_CLIENT}
        data-ad-slot={ADSENSE_SLOT}
        data-ad-format="auto"
        data-full-width-responsive="true" />
    </div>
  );
}

// ─── PLANS & UPGRADE ─────────────────────────────────────────────────────────
const PLAN_NAMES = { free: "Free", pro: "Pro", plus: "Plus", live: "Live Class" };

const PLANS = [
  { id: "free", name: "Free", price: "$0", color: "#55557A",
    features: ["5 questions per day", "3 free hints per day (extra hint = 15 XP)", "Includes ads"] },
  { id: "pro", name: "Pro", price: "$7.99", color: "#3B82F6",
    features: ["15 questions per day", "3 hints per day + 20 bonus hints (one time)", "AI quiz generator (15 quizzes per month)", "Includes ads"] },
  { id: "plus", name: "Plus", price: "$12.99", color: "#A855F7", badge: "Best value",
    features: ["Everything in Pro", "25 questions per day", "See the right step", "AI teacher: 5 chats per day", "No ads"] },
  { id: "live", name: "Live Class", price: "$39.99", color: "#F59E0B", soon: true,
    features: ["Everything in Plus", "Live classes with an approved teacher", "Teacher tracks your progress"] },
];
const PLAN_ORDER = { free: 0, pro: 1, plus: 2, live: 3 };

function LimitModal() {
  const [msg, setMsg] = useState("");
  useEffect(() => {
    const on = e => setMsg((e && e.detail) || "You have reached your daily limit.");
    window.addEventListener("nsm-limit", on);
    return () => window.removeEventListener("nsm-limit", on);
  }, []);
  if (!msg) return null;
  return (
    <div style={{position:"fixed",inset:0,background:"rgba(0,0,0,0.7)",zIndex:1000,display:"flex",alignItems:"center",justifyContent:"center",padding:20}}>
      <div style={{background:"#1C1C2E",border:"1px solid #2E2E45",borderRadius:18,padding:"26px 24px",maxWidth:380,width:"100%",textAlign:"center",color:"#E8E8F5",fontFamily:"system-ui,sans-serif"}}>
        <div style={{fontSize:34,marginBottom:8}}>🚀</div>
        <div style={{fontWeight:800,fontSize:18,marginBottom:8}}>Daily limit reached</div>
        <div style={{color:"#A0A0C0",fontSize:14,marginBottom:20,lineHeight:1.5}}>{msg}</div>
        <button onClick={()=>{ setMsg(""); window.dispatchEvent(new Event("nsm-open-pricing")); }}
          style={{width:"100%",background:"#3B82F6",border:"none",borderRadius:12,padding:"13px",color:"#fff",fontWeight:800,fontSize:15,cursor:"pointer",marginBottom:10}}>
          Upgrade for more
        </button>
        <button onClick={()=>setMsg("")}
          style={{background:"none",border:"none",color:"#55557A",cursor:"pointer",fontSize:13}}>Maybe later</button>
      </div>
    </div>
  );
}

function PricingScreen({ plan, bonusHints, paid, onBack, onSync }) {
  const [busy, setBusy] = useState("");
  const [syncMsg, setSyncMsg] = useState("");
  const [error, setError] = useState("");
  const sm = useMySchool();
  const [schoolMsg, setSchoolMsg] = useState("");

  async function refreshPlan() {
    setSyncMsg("Checking your subscription...");
    const r = await onSync();
    if (!r) setSyncMsg("Could not reach the server. Please try again.");
    else if (r.error) setSyncMsg(`Error: ${r.error}`);
    else if (r.warning) setSyncMsg(`Payment provider check failed (${r.warning}). Plan: ${PLAN_NAMES[r.plan] || r.plan}.`);
    else setSyncMsg(`Plan: ${PLAN_NAMES[r.plan] || r.plan}${r.bonus_hints > 0 ? ` · ${r.bonus_hints} bonus hints` : ""}.`);
  }

  async function subscribe(id) {
    if (busy) return;
    setError(""); setBusy(id);
    try {
      const { data: sess } = await supabase.auth.getSession();
      const token = sess && sess.session ? sess.session.access_token : null;
      if (!token) throw new Error("Your session has expired. Please sign in again.");
      if (plan === "pro" && id === "plus") {
        const up = await fetch("/api/change-plan", { method: "POST", headers: { "Authorization": `Bearer ${token}` } });
        const upData = await up.json().catch(() => ({}));
        if (!up.ok) throw new Error(upData.error || "Could not upgrade your plan. Please try again.");
        setSyncMsg("Upgrade sent to Polar. Waiting for your plan to update…");
        let last = null, done = false;
        for (let k = 0; k < 6; k++) {
          last = await onSync();
          if (last && last.plan === "plus") { done = true; break; }
          await new Promise(ok => setTimeout(ok, 2000));
        }
        if (done) setSyncMsg("You are now on Plus.");
        else setSyncMsg(`Polar accepted the upgrade, but your plan is still ${PLAN_NAMES[(last && last.plan)] || "unknown"}. ${last && last.error ? "Error: " + last.error : last && last.warning ? "Sync problem: " + last.warning : ""}`);
        setBusy("");
        return;
      }
      const res = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json", "Authorization": `Bearer ${token}` },
        body: JSON.stringify({ plan: id })
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.url) throw new Error(data.error || "Could not start checkout. Please try again.");
      window.location.href = data.url;
      return;
    } catch (e) {
      setError((e && e.message) || "Could not start checkout. Please try again.");
    }
    setBusy("");
  }

  return (
    <div style={{minHeight:"100vh",background:"#0E0E1C",color:"#E8E8F5",fontFamily:"system-ui,sans-serif"}}>
      <div style={{maxWidth:720,margin:"0 auto",padding:"26px 20px"}}>
        <button onClick={onBack} style={{background:"none",border:"none",color:"#55557A",cursor:"pointer",fontSize:14,padding:0,marginBottom:18}}>← Back</button>
        <h1 style={{fontSize:28,fontWeight:900,margin:"0 0 6px",letterSpacing:-1}}>Choose your plan</h1>
        <div style={{color:"#55557A",fontSize:14,marginBottom:20}}>
          You are on the <b style={{color:"#E8E8F5"}}>{PLAN_NAMES[plan] || "Free"}</b> plan{bonusHints > 0 ? ` · ${bonusHints} bonus hints left` : ""}. Cancel any time.
        </div>
        {sm && sm.status === "active" && sm.school_plan && sm.school_plan !== "trial" && (
          <div style={{background:"#0A2318",border:"1px solid #1B5C35",color:"#4ADE80",borderRadius:12,padding:"12px 14px",fontSize:14,marginBottom:16,lineHeight:1.5}}>
            🏫 Your school <b>{sm.school_name}</b> has the <b>{sm.school_plan}</b> school plan: 20 questions per day, AI Quiz (10 per month), AI Teacher (5 chats per day), 3 hints per day, and no ads.
          </div>
        )}
        <div style={{marginBottom:16}}>
          <button onClick={refreshPlan}
            style={{background:"#1C1C2E",border:"1px solid #2E2E45",borderRadius:10,padding:"8px 14px",color:"#E8E8F5",cursor:"pointer",fontSize:13,fontWeight:600}}>
            Already paid? Refresh my plan
          </button>
        </div>
        {paid && (
          <div style={{background:"#0A2318",color:"#4ADE80",borderRadius:10,padding:"10px 14px",fontSize:14,marginBottom:16}}>
            Payment received! Your plan will update in a few seconds.
          </div>
        )}
        {error && (
          <div style={{background:"#2E0A0A",color:"#EF4444",borderRadius:10,padding:"10px 14px",fontSize:14,marginBottom:16}}>{error}</div>
        )}
        {syncMsg && <div style={{background:"#1E1A2E",border:"1px solid #A855F7",color:"#E8E8F5",borderRadius:10,padding:"10px 14px",fontSize:14,marginBottom:16}}>{syncMsg}</div>}
        <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(240px,1fr))",gap:14}}>
          {PLANS.map(p => {
            const current = p.id === plan;
            const lower = (PLAN_ORDER[p.id] || 0) < (PLAN_ORDER[plan] || 0);
            return (
              <div key={p.id} style={{background:"#1C1C2E",border:`2px solid ${current ? p.color : "#2E2E45"}`,borderRadius:18,padding:"20px 18px",display:"flex",flexDirection:"column"}}>
                <div style={{display:"flex",justifyContent:"space-between",alignItems:"center"}}>
                  <div style={{fontWeight:800,fontSize:17,color:p.color}}>{p.name}</div>
                  {p.badge && <div style={{fontSize:10,fontWeight:800,background:p.color,color:"#fff",borderRadius:99,padding:"2px 8px"}}>{p.badge}</div>}
                </div>
                <div style={{margin:"8px 0 14px"}}>
                  <span style={{fontSize:30,fontWeight:900}}>{p.price}</span>
                  {p.id !== "free" && <span style={{color:"#55557A",fontSize:13}}> / month</span>}
                </div>
                <ul style={{margin:"0 0 18px",paddingLeft:18,color:"#C0C0DC",fontSize:13,lineHeight:1.7,flex:1}}>
                  {p.features.map(f => <li key={f}>{f}</li>)}
                </ul>
                {current ? (
                  <div style={{textAlign:"center",color:p.color,fontWeight:700,fontSize:14}}>Current plan</div>
                ) : p.id === "free" || lower ? null : p.soon ? (
                  <div style={{textAlign:"center",color:"#55557A",fontWeight:700,fontSize:14}}>Coming soon</div>
                ) : (
                  <button onClick={()=>subscribe(p.id)} disabled={!!busy}
                    style={{background:p.color,border:"none",borderRadius:12,padding:"12px",color:"#fff",fontWeight:800,fontSize:15,cursor:"pointer",opacity:busy?0.6:1}}>
                    {busy === p.id ? (plan === "pro" && p.id === "plus" ? "Upgrading..." : "Opening checkout...") : (plan === "pro" && p.id === "plus" ? "Upgrade to Plus" : `Get ${p.name}`)}
                  </button>
                )}
              </div>
            );
          })}
        </div>
        <div style={{margin:"34px 0 6px",fontSize:20,fontWeight:900}}>🏫 School plans</div>
        <div style={{color:"#8888AA",fontSize:13,marginBottom:14}}>For schools, with dashboards for the principal, campus heads and teachers. Students get all of these features through their school.</div>
        <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(220px,1fr))",gap:14}}>
          {SCHOOL_PLANS.map(sp => (
            <div key={sp.id} style={{background:"#1C1C2E",border:`2px solid ${sm && sm.school_plan === sp.id ? sp.color : "#2E2E45"}`,borderRadius:18,padding:"20px 18px",display:"flex",flexDirection:"column"}}>
              <div style={{fontWeight:800,color:sp.color,fontSize:18}}>School {sp.name}</div>
              <div style={{fontSize:34,fontWeight:900,margin:"6px 0 2px"}}>{sp.price}<span style={{color:"#55557A",fontSize:13}}> / month</span></div>
              <div style={{fontSize:13,fontWeight:700,marginBottom:8}}>Up to {sp.students} students</div>
              <ul style={{margin:"0 0 12px",paddingLeft:18,color:"#C0C0DC",fontSize:13,lineHeight:1.7,flex:1}}>
                {SCHOOL_PLAN_FEATURES.map(f => <li key={f}>{f}</li>)}
              </ul>
              <div style={{fontSize:11,color:"#8888AA",marginBottom:12}}>School monthly pool: {sp.pool}</div>
              {sm && sm.school_plan === sp.id
                ? <div style={{textAlign:"center",color:sp.color,fontWeight:700,fontSize:14}}>Your school's plan</div>
                : <button onClick={async ()=>{
                      if (sm && sm.role === "owner" && sm.status === "active") {
                        try { const r = await schoolApi({ action: "checkout", plan: sp.id }); window.location.href = r.url; } catch (e) { setSchoolMsg(e.message); }
                      } else {
                        setSchoolMsg(`To buy a school plan, sign up with a School account (as the principal/owner) and subscribe from the School page. Questions? Email ${SUPPORT_EMAIL}.`);
                      }
                    }}
                    style={{background:sp.color,border:"none",borderRadius:12,padding:"12px",color:"#fff",fontWeight:800,fontSize:15,cursor:"pointer"}}>Get school plan</button>}
            </div>
          ))}
        </div>
        {schoolMsg && <div style={{marginTop:14,background:"#0A2318",border:"1px solid #1B5C35",color:"#4ADE80",borderRadius:12,padding:"12px 14px",fontSize:14,lineHeight:1.5}}>{schoolMsg}</div>}
        <div style={{textAlign:"center",color:"#33335A",fontSize:11,marginTop:20}}>
          Payments are handled securely by Polar. Prices in USD; taxes may apply.
        </div>
      </div>
    </div>
  );
}

// ─── AUTH SCREEN ─────────────────────────────────────────────────────────────
function AuthScreen({ onAuthed }) {
  const [mode, setMode] = useState("login");
  const [email, setEmail] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");
  const [loading, setLoading] = useState(false);
  const [showPw, setShowPw] = useState(false);
  const [accountType, setAccountType] = useState("student");
  const [f, setF] = useState({
    full_name: "", class_name: "", school_name_s: "", school_code: "",
    school_name: "", campus_name: "", city: "", area: "", campus_students: "", total_students: ""
  });
  const setField = (k) => (e) => setF(p => ({ ...p, [k]: e.target.value }));

  async function handle() {
    if (loading) return;
    setError(""); setInfo("");
    const em = email.trim().toLowerCase();
    const un = username.trim().toLowerCase();
    if (!em || !password) { setError("Please enter your email and password."); return; }
    if (password.length < 6) { setError("Password must be at least 6 characters."); return; }
    let meta = {};
    if (mode === "signup") {
      if (!/^[a-z0-9_]{3,20}$/.test(un)) {
        setError("Username must be 3-20 characters: only a-z, 0-9 and _.");
        return;
      }
      if (accountType === "school_owner") {
        const need = ["full_name", "school_name", "campus_name", "city", "area", "campus_students"];
        if (need.some(k => !f[k].trim())) { setError("Please fill in your name, school name, campus name, city, area and the number of students in this campus."); return; }
        if (!(parseInt(f.campus_students, 10) > 0)) { setError("Enter how many students are in this campus (a number)."); return; }
        meta = {
          account_type: "school_owner", full_name: f.full_name.trim(), school_name: f.school_name.trim(), campus_name: f.campus_name.trim(),
          city: f.city.trim(), area: f.area.trim(), campus_students: parseInt(f.campus_students, 10),
          total_students: parseInt(f.total_students, 10) > 0 ? parseInt(f.total_students, 10) : null
        };
      } else {
        if (!f.full_name.trim() || !f.class_name.trim()) { setError("Please enter your name and your class."); return; }
        if (f.school_name_s.trim() && !f.school_code.trim()) { setError("Enter the school code from your principal or campus head, or clear the school name to join as a personal student."); return; }
        meta = { account_type: "student", full_name: f.full_name.trim(), class_name: f.class_name.trim() };
        if (f.school_name_s.trim()) { meta.school_name = f.school_name_s.trim(); meta.school_code = f.school_code.trim().toUpperCase(); }
      }
    }
    setLoading(true);
    try {
      if (mode === "signup") {
        const { data, error: err } = await supabase.auth.signUp({
          email: em,
          password,
          options: { data: { username: un, ...meta } }
        });
        if (err) throw err;
        if (data.user && data.user.identities && data.user.identities.length === 0) {
          throw new Error("An account with this email already exists. Please sign in.");
        }
        if (!data.session) {
          setInfo("Account created. Check your email, confirm it, then sign in.");
          setMode("login");
        } else {
          await onAuthed();
        }
      } else {
        const { error: err } = await supabase.auth.signInWithPassword({ email: em, password });
        if (err) throw err;
        await onAuthed();
      }
    } catch (e) {
      const m = String((e && e.message) || "Something went wrong. Please try again.");
      const code = (e && e.code) || "";
      let msg = m;
      if (/database error/i.test(m)) msg = "This username is already taken.";
      else if (code === "email_not_confirmed" || /not confirmed/i.test(m)) msg = "Your email is not confirmed yet. Click the link in the confirmation email, then sign in.";
      else if (code === "over_email_send_rate_limit" || /rate limit/i.test(m)) msg = "Too many emails were requested. Please wait a while and try again.";
      else if (code === "invalid_credentials" || /invalid login/i.test(m)) msg = "Incorrect email or password.";
      else if (code === "user_already_exists" || /already registered/i.test(m)) msg = "An account with this email already exists. Please sign in.";
      setError(msg);
    }
    setLoading(false);
  }

  const inp = {
    width:"100%", background:"#12121F", border:"1px solid #2E2E45",
    borderRadius:10, padding:"12px 16px", color:"#E8E8F5", fontSize:15,
    outline:"none", marginBottom:12,
  };
  const note = {fontSize:12,color:"#8888AA",lineHeight:1.5,marginBottom:12};

  return (
    <div style={{minHeight:"100vh",background:"#0E0E1C",display:"flex",alignItems:"center",justifyContent:"center",padding:20}}>
      <div style={{width:"100%",maxWidth:400}}>
        <div style={{textAlign:"center",marginBottom:36}}>
          <div style={{fontSize:11,letterSpacing:4,color:"#55557A",textTransform:"uppercase",marginBottom:10}}>New Syllabus Mathematics</div>
          <div style={{fontSize:34,fontWeight:900,color:"#fff",letterSpacing:-1}}>Math Mind</div>
          <div style={{fontSize:14,color:"#55557A",marginTop:6}}>Cambridge O Level Practice</div>
        </div>

        <div style={{background:"#1C1C2E",borderRadius:20,padding:"32px 28px",border:"1px solid #2E2E45"}}>
          <div style={{display:"flex",background:"#12121F",borderRadius:10,padding:4,marginBottom:24,gap:4}}>
            {["login","signup"].map(m => (
              <button key={m} onClick={()=>{setMode(m);setError("");setInfo("");}}
                style={{flex:1,padding:"8px",borderRadius:8,border:"none",cursor:"pointer",fontWeight:700,fontSize:14,
                  background:mode===m?"#3B82F6":"transparent",
                  color:mode===m?"#fff":"#55557A",transition:"all 0.2s"}}>
                {m === "login" ? "Sign In" : "Sign Up"}
              </button>
            ))}
          </div>

          {mode === "signup" && (
            <div style={{marginBottom:16}}>
              <div style={{fontSize:12,color:"#8888AA",marginBottom:6}}>I am a</div>
              <div style={{display:"flex",gap:8}}>
                {[["student","🎒 Student"],["school_owner","🏫 School owner / Principal"]].map(([v,l]) => (
                  <button key={v} type="button" onClick={()=>{setAccountType(v);setError("");}}
                    style={{flex:1,padding:"10px 8px",borderRadius:10,cursor:"pointer",fontWeight:700,fontSize:13,lineHeight:1.3,
                      border:`2px solid ${accountType===v?"#3B82F6":"#2E2E45"}`,
                      background:accountType===v?"#1E2A4A":"#12121F",color:"#E8E8F5"}}>{l}</button>
                ))}
              </div>
            </div>
          )}

          <input value={email} onChange={e=>setEmail(e.target.value)} placeholder="Email" type="email"
            autoCapitalize="none" autoCorrect="off" spellCheck={false} autoComplete="email" style={inp} />
          {mode === "signup" && (
            <input value={username} onChange={e=>setUsername(e.target.value)} placeholder="Username (a-z, 0-9, _)"
              autoCapitalize="none" autoCorrect="off" spellCheck={false} autoComplete="username" style={inp} />
          )}

          {mode === "signup" && accountType === "student" && (
            <div>
              <input value={f.full_name} onChange={setField("full_name")} placeholder="Your full name" style={inp} />
              <input value={f.class_name} onChange={setField("class_name")} placeholder="Your class (e.g. O Level Year 10)" style={inp} />
              <input value={f.school_name_s} onChange={setField("school_name_s")} placeholder="School name (optional)" style={inp} />
              {f.school_name_s.trim() && (
                <input value={f.school_code} onChange={setField("school_code")} placeholder="School code from your principal / campus head" autoCapitalize="characters" style={inp} />
              )}
              <div style={note}>
                {f.school_name_s.trim()
                  ? "By entering a school code you agree that your school can see your progress, XP and quiz results. The school approves your request."
                  : "No school? Leave the school name empty. You will be a personal student and can join a school later."}
              </div>
            </div>
          )}

          {mode === "signup" && accountType === "school_owner" && (
            <div>
              <input value={f.full_name} onChange={setField("full_name")} placeholder="Your full name" style={inp} />
              <input value={f.school_name} onChange={setField("school_name")} placeholder="School name" style={inp} />
              <input value={f.campus_name} onChange={setField("campus_name")} placeholder="Campus name (e.g. Main Campus)" style={inp} />
              <div style={{display:"flex",gap:8}}>
                <input value={f.city} onChange={setField("city")} placeholder="City" style={inp} />
                <input value={f.area} onChange={setField("area")} placeholder="Area" style={inp} />
              </div>
              <input value={f.campus_students} onChange={setField("campus_students")} placeholder="Students in this campus" inputMode="numeric" style={inp} />
              <input value={f.total_students} onChange={setField("total_students")} placeholder="Total students in all campuses (optional)" inputMode="numeric" style={inp} />
              <div style={note}>Your school starts on a free trial (up to 30 students). You can add more campuses later from your school dashboard.</div>
            </div>
          )}

          <div style={{position:"relative"}}>
            <input value={password} onChange={e=>setPassword(e.target.value)} placeholder="Password (6+ chars)"
              type={showPw ? "text" : "password"} autoCapitalize="none" autoCorrect="off" spellCheck={false}
              autoComplete={mode==="login" ? "current-password" : "new-password"}
              style={{...inp, paddingRight:64}} onKeyDown={e=>e.key==="Enter"&&handle()} />
            <button type="button" onClick={()=>setShowPw(v=>!v)}
              style={{position:"absolute",right:12,top:12,background:"none",border:"none",color:"#3B82F6",cursor:"pointer",fontWeight:700,fontSize:13}}>
              {showPw ? "Hide" : "Show"}
            </button>
          </div>

          {error && <div style={{color:"#EF4444",fontSize:13,marginBottom:12,background:"#2E0A0A",padding:"8px 12px",borderRadius:8}}>{error}</div>}
          {info && <div style={{color:"#4ADE80",fontSize:13,marginBottom:12,background:"#0A2318",padding:"8px 12px",borderRadius:8}}>{info}</div>}

          <button onClick={handle} disabled={loading}
            style={{width:"100%",background:"#3B82F6",border:"none",borderRadius:12,padding:"14px",color:"#fff",fontWeight:800,fontSize:16,cursor:"pointer",opacity:loading?0.6:1}}>
            {loading ? "..." : mode === "login" ? "Sign In →" : "Create Account →"}
          </button>
          {mode === "signup" && (
            <div style={{textAlign:"center",fontSize:12,color:"#55557A",marginTop:12,lineHeight:1.5}}>
              By creating an account you agree to our <a href="/terms" target="_blank" rel="noreferrer" style={{color:"#3B82F6"}}>Terms</a> and <a href="/privacy" target="_blank" rel="noreferrer" style={{color:"#3B82F6"}}>Privacy Policy</a>.
            </div>
          )}

          <div style={{textAlign:"center",marginTop:20,fontSize:13,color:"#55557A"}}>
            {mode==="login" ? "No account? " : "Already have one? "}
            <button onClick={()=>{setMode(mode==="login"?"signup":"login");setError("");setInfo("");}}
              style={{background:"none",border:"none",color:"#3B82F6",cursor:"pointer",fontWeight:700,fontSize:13}}>
              {mode==="login" ? "Sign Up" : "Sign In"}
            </button>
          </div>
        </div>

        <AdBanner />
        <div style={{textAlign:"center",color:"#33335A",fontSize:11,marginTop:16}}>
          Your progress is saved to your account.
        </div>
        <div style={{textAlign:"center",fontSize:12,marginTop:10}}>
          <a href="/privacy" style={{color:"#55557A",marginRight:14}}>Privacy Policy</a>
          <a href="/terms" style={{color:"#55557A"}}>Terms</a>
        </div>
      </div>
    </div>
  );
}

// ─── MINI COMPONENTS ─────────────────────────────────────────────────────────
function XPToast({ amount, diff, onDone }) {
  useEffect(() => { const t = setTimeout(onDone, 2200); return () => clearTimeout(t); }, [onDone]);
  return (
    <div style={{position:"fixed",top:20,right:20,zIndex:999,background:DB[diff],border:`2px solid ${DC[diff]}`,
      borderRadius:14,padding:"14px 20px",display:"flex",alignItems:"center",gap:12,boxShadow:`0 0 30px ${DC[diff]}60`,
      animation:"slideIn 0.3s ease"}}>
      <span style={{fontSize:24}}>⚡</span>
      <div><div style={{color:DC[diff],fontWeight:900,fontSize:22}}>+{amount} XP</div>
        <div style={{color:"#888",fontSize:12}}>{diff} solved</div></div>
    </div>
  );
}

function XPBar({ xp }) {
  const { level, current, next } = xpToLevel(xp);
  return (
    <div style={{display:"flex",alignItems:"center",gap:8,flex:1}}>
      <div style={{background:"#FFD700",color:"#000",borderRadius:8,padding:"2px 8px",fontSize:11,fontWeight:900,whiteSpace:"nowrap"}}>Lv {level}</div>
      <div style={{flex:1,background:"#1A1A2E",borderRadius:99,height:7,overflow:"hidden",minWidth:60}}>
        <div style={{width:`${(current/next)*100}%`,height:"100%",background:"linear-gradient(90deg,#818CF8,#38BDF8)",borderRadius:99,transition:"width 0.5s ease"}}/>
      </div>
      <div style={{fontSize:11,color:"#55557A",whiteSpace:"nowrap"}}>{xp}XP</div>
    </div>
  );
}

function ChapterRing({ chKey, progress, color }) {
  const cp = progress.chapterProgress[chKey] || {};
  const total = (cp.Easy||0)+(cp.Medium||0)+(cp.Hard||0);
  const r=16,circ=2*Math.PI*r,pct=Math.min(total/10,1);
  return (
    <div style={{position:"relative",width:40,height:40,flexShrink:0}}>
      <svg width={40} height={40} style={{transform:"rotate(-90deg)"}}>
        <circle cx={20} cy={20} r={r} fill="none" stroke="#2A2A3E" strokeWidth={4}/>
        <circle cx={20} cy={20} r={r} fill="none" stroke={color} strokeWidth={4}
          strokeDasharray={circ} strokeDashoffset={circ*(1-pct)} strokeLinecap="round"
          style={{transition:"stroke-dashoffset 0.5s ease"}}/>
      </svg>
      <div style={{position:"absolute",inset:0,display:"flex",alignItems:"center",justifyContent:"center",fontSize:10,fontWeight:700,color}}>{total}</div>
    </div>
  );
}

function DiffPicker({ val, onChange }) {
  return (
    <div style={{display:"flex",gap:8}}>
      {["Easy","Medium","Hard"].map(d=>(
        <button key={d} onClick={()=>onChange(d)}
          style={{flex:1,padding:"8px 0",borderRadius:10,fontSize:13,fontWeight:700,cursor:"pointer",
            border:`2px solid ${val===d?DC[d]:"#2A2A3E"}`,
            background:val===d?DB[d]:"transparent",
            color:val===d?DC[d]:"#55557A",transition:"all 0.15s"}}>
          {d}<div style={{fontSize:10,fontWeight:400,marginTop:2,opacity:0.8}}>+{XP_MAP[d]}XP</div>
        </button>
      ))}
    </div>
  );
}

function ProfileSettings({ plan, progress, onLogout }) {
  const KEY = "nsm_notif_prefs";
  const sm = useMySchool();
  const [prefs, setPrefs] = useState(() => {
    try { return { study: true, classes: true, news: false, ...(JSON.parse(localStorage.getItem(KEY)) || {}) }; }
    catch (e) { return { study: true, classes: true, news: false }; }
  });
  function toggle(k) {
    setPrefs(p => { const n = { ...p, [k]: !p[k] }; try { localStorage.setItem(KEY, JSON.stringify(n)); } catch (e) {} return n; });
  }
  const ts = progress.totalSolved || {};
  const solved = (ts.Easy || 0) + (ts.Medium || 0) + (ts.Hard || 0);
  const hintsLeft = Math.max(0, HINT_FREE - (progress.hintsUsedToday || 0));
  const card = { background: "#1C1C2E", borderRadius: 18, padding: "20px", marginTop: 14, border: "1px solid #2E2E45" };
  const head = { fontSize: 13, color: "#55557A", marginBottom: 12, fontWeight: 700 };
  const row = { display: "flex", justifyContent: "space-between", alignItems: "center", padding: "9px 0", borderBottom: "1px solid #2A2A3E", fontSize: 14 };
  const notif = [["study", "Daily study reminder"], ["classes", "Live class reminders"], ["news", "Product updates"]];
  return (
    <div>
      <div style={card}>
        <div style={head}>My Usage</div>
        <div style={row}><span>Current plan</span><b>{PLAN_NAMES[plan] || "Free"}</b></div>
        {sm && sm.status === "active" && (
          <div style={row}><span>School</span><b>{sm.school_name}{sm.school_plan && sm.school_plan !== "trial" ? " · " + sm.school_plan + " plan" : ""}</b></div>
        )}
        <div style={row}><span>Questions solved</span><b>{solved}</b></div>
        <div style={row}><span>Total XP</span><b>{progress.xp}</b></div>
        <div style={{ ...row, borderBottom: "none" }}><span>Free hints left today</span><b>{hintsLeft} / {HINT_FREE}</b></div>
      </div>

      <div style={card}>
        <div style={head}>Notifications</div>
        {notif.map(([k, label], idx) => (
          <div key={k} style={{ ...row, borderBottom: idx === notif.length - 1 ? "none" : row.borderBottom }}>
            <span>{label}</span>
            <button onClick={() => toggle(k)} aria-pressed={prefs[k]}
              style={{ width: 46, height: 26, borderRadius: 99, border: "none", cursor: "pointer", position: "relative", background: prefs[k] ? "#3B82F6" : "#2E2E45" }}>
              <span style={{ position: "absolute", top: 3, left: prefs[k] ? 23 : 3, width: 20, height: 20, borderRadius: 99, background: "#fff", transition: "left 0.15s" }} />
            </button>
          </div>
        ))}
        <div style={{ fontSize: 11, color: "#55557A", marginTop: 10 }}>Preferences are saved on this device.</div>
      </div>

      <div style={card}>
        <div style={head}>Legal</div>
        <a href="/privacy" style={{ ...row, color: "#E8E8F5", textDecoration: "none" }}><span>Privacy Policy</span><span>›</span></a>
        <a href="/terms" style={{ ...row, color: "#E8E8F5", textDecoration: "none", borderBottom: "none" }}><span>Terms of Service</span><span>›</span></a>
      </div>

      <button onClick={onLogout}
        style={{ width: "100%", marginTop: 14, marginBottom: 10, background: "#2E0A0A", border: "1px solid #7F1D1D", borderRadius: 12, padding: "14px", color: "#EF4444", cursor: "pointer", fontSize: 15, fontWeight: 800 }}>
        Sign Out
      </button>
    </div>
  );
}

function StatsScreen({ progress, username, plan, onBack, onLogout }) {
  const { level, current, next } = xpToLevel(progress.xp);
  const ts = progress.totalSolved;
  return (
    <div style={{minHeight:"100vh",background:"#0E0E1C",color:"#E8E8F5",fontFamily:"system-ui,sans-serif"}}>
      <div style={{maxWidth:600,margin:"0 auto",padding:"26px 20px"}}>
        <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:28}}>
          <button onClick={onBack} style={{background:"none",border:"none",color:"#55557A",cursor:"pointer",fontSize:14,padding:0}}>← Back</button>
        </div>

        <div style={{background:"#1C1C2E",borderRadius:18,padding:"20px",marginBottom:14,border:"1px solid #2E2E45",display:"flex",alignItems:"center",gap:14}}>
          <div style={{width:48,height:48,background:"#3B82F6",borderRadius:12,display:"flex",alignItems:"center",justifyContent:"center",fontSize:20,fontWeight:900,color:"#fff",flexShrink:0}}>
            {username[0].toUpperCase()}
          </div>
          <div>
            <div style={{fontWeight:800,fontSize:17}}>@{username}</div>
            <div style={{color:"#55557A",fontSize:13,marginTop:2}}>Level {level} · {progress.xp} XP total · {(PLAN_NAMES[plan] || "Free")} plan</div>
          </div>
        </div>

        <div style={{background:"#1C1C2E",borderRadius:18,padding:"22px",marginBottom:14,border:"1px solid #2E2E45"}}>
          <div style={{fontSize:13,color:"#55557A",marginBottom:14,fontWeight:700}}>XP Progress</div>
          <div style={{background:"#0E0E1C",borderRadius:99,height:12,overflow:"hidden",marginBottom:8}}>
            <div style={{width:`${(current/next)*100}%`,height:"100%",background:"linear-gradient(90deg,#818CF8,#38BDF8)",borderRadius:99,transition:"width 0.8s"}}/>
          </div>
          <div style={{display:"flex",justifyContent:"space-between",fontSize:12,color:"#55557A"}}>
            <span>Level {level}</span><span>{current}/{next} XP to Level {level+1}</span>
          </div>
        </div>

        <div style={{background:"#1C1C2E",borderRadius:18,padding:"22px",marginBottom:14,border:"1px solid #2E2E45"}}>
          <div style={{fontSize:13,color:"#55557A",marginBottom:14,fontWeight:700}}>Questions Solved</div>
          <div style={{display:"grid",gridTemplateColumns:"1fr 1fr 1fr",gap:10}}>
            {["Easy","Medium","Hard"].map(d=>(
              <div key={d} style={{background:DB[d],border:`1px solid ${DC[d]}40`,borderRadius:12,padding:"14px 10px",textAlign:"center"}}>
                <div style={{fontSize:26,fontWeight:900,color:DC[d]}}>{ts[d]||0}</div>
                <div style={{fontSize:12,color:DC[d],opacity:0.8,marginTop:4}}>{d}</div>
                <div style={{fontSize:11,color:"#444",marginTop:2}}>+{XP_MAP[d]}XP</div>
              </div>
            ))}
          </div>
        </div>

        <QuizHistory />

        <div style={{background:"#1C1C2E",borderRadius:18,padding:"20px",border:"1px solid #2E2E45"}}>
          <div style={{fontSize:13,color:"#55557A",marginBottom:12,fontWeight:700}}>Daily Hints</div>
          <div style={{display:"flex",alignItems:"center",gap:14}}>
            <div style={{display:"flex",gap:8}}>
              {[0,1,2].map(i=>(
                <div key={i} style={{width:36,height:36,borderRadius:10,
                  background:i<HINT_FREE-(progress.hintsUsedToday||0)?"#1C1200":"#1C1C2E",
                  border:`2px solid ${i<HINT_FREE-(progress.hintsUsedToday||0)?"#F59E0B":"#2A2A3E"}`,
                  display:"flex",alignItems:"center",justifyContent:"center",fontSize:18}}>
                  {i<HINT_FREE-(progress.hintsUsedToday||0)?"💡":"🔒"}
                </div>
              ))}
            </div>
            <div>
              <div style={{fontSize:14,fontWeight:700}}>{Math.max(0,HINT_FREE-(progress.hintsUsedToday||0))} free today</div>
              <div style={{fontSize:12,color:"#55557A",marginTop:2}}>Extra = 15 XP each · Resets daily</div>
            </div>
          </div>
        </div>
        <AdBanner />
        <ProfileSettings plan={plan} progress={progress} onLogout={onLogout} />
      </div>
    </div>
  );
}

function groupAttempts(question, results) {
  const out = question.steps.map(() => []);
  let s = 0;
  for (const r of results) {
    if (s >= out.length) break;
    out[s].push(r);
    if (r.correct) s++;
  }
  return out;
}

function ReviewPanel({ question, attempts, onClose }) {
  return (
    <div style={{position:"fixed",inset:0,background:"#0E0E1Cf5",zIndex:200,overflowY:"auto",padding:"20px 16px"}}>
      <div style={{maxWidth:680,margin:"0 auto",paddingBottom:40}}>
        <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:16}}>
          <div style={{fontSize:18,fontWeight:900,color:"#E8E8F5"}}>Right steps and your attempts</div>
          <button onClick={onClose} style={{background:"#1C1C2E",border:"1px solid #2E2E45",borderRadius:10,padding:"6px 14px",color:"#E8E8F5",cursor:"pointer",fontWeight:700}}>Close</button>
        </div>
        <div style={{background:"#1C1C2E",border:"1px solid #2E2E45",borderRadius:14,padding:14,marginBottom:14,color:"#E8E8F5",fontSize:14,lineHeight:1.6,whiteSpace:"pre-wrap"}}>
          {question.question}
          {question.hasParts && (question.parts||[]).map((p,i)=><div key={i} style={{marginTop:4}}>{p}</div>)}
        </div>
        {question.steps.map((st, i) => {
          const a = attempts[i] || [];
          return (
            <div key={i} style={{background:"#1C1C2E",border:"1px solid #2E2E45",borderRadius:14,padding:14,marginBottom:12}}>
              <div style={{fontWeight:800,color:"#818CF8",marginBottom:6}}>Step {i+1}: {st.label}</div>
              <div style={{color:"#A0A0C0",fontSize:13,marginBottom:8}}>{st.task}</div>
              <div style={{background:"#052E16",border:"1px solid #22C55E",borderRadius:10,padding:"8px 12px",color:"#22C55E",fontSize:14,marginBottom:8}}>
                ✅ Right answer: {st.answer}
              </div>
              {a.length === 0 && <div style={{color:"#55557A",fontSize:13}}>Not attempted yet</div>}
              {a.map((t, j) => (
                <div key={j} style={{background:t.correct?"#052E16":"#2E0A0A",border:`1px solid ${t.correct?"#22C55E":"#EF4444"}`,borderRadius:10,padding:"8px 12px",marginBottom:6,fontSize:13,color:t.correct?"#22C55E":"#EF4444"}}>
                  <div>{t.correct ? "✅ Correct" : "❌ Wrong"} (attempt {j+1}) — you wrote: <b>{t.studentAnswer}</b></div>
                  {!t.correct && t.errorMessage && <div style={{marginTop:4,color:"#FCA5A5"}}>What went wrong: {t.errorMessage}</div>}
                  {!t.correct && t.hint && <div style={{marginTop:2,color:"#FBBF24"}}>Hint: {t.hint}</div>}
                </div>
              ))}
            </div>
          );
        })}
        <div style={{background:"#1E1800",border:"1px solid #7A5A00",borderRadius:14,padding:14,color:"#FEF3C7",fontSize:14,lineHeight:1.7,whiteSpace:"pre-wrap"}}>
          <div style={{fontWeight:800,marginBottom:6,color:"#FCD34D"}}>📖 Full solution</div>
          {question.fullSolution}
        </div>
      </div>
    </div>
  );
}

// ─── MAIN APP ─────────────────────────────────────────────────────────────────
function QuizScreen({ plan, onBack, onXp }) {
  const books = BOOKS;
  const dc = DC;
  const getToken = async () => {
    const { data } = await supabase.auth.getSession();
    return data && data.session ? data.session.access_token : null;
  };
  const allowed = plan === "pro" || plan === "plus" || plan === "live";
  const firstBook = Object.keys(books)[0];
  const [stage, setStage]     = useState("setup");
  const [bk, setBk]           = useState(firstBook);
  const [chId, setChId]       = useState(books[firstBook].chapters[0].id);
  const [topic, setTopic]     = useState("");
  const [quizId, setQuizId]   = useState(null);
  const [qs, setQs]           = useState([]);
  const [answers, setAnswers] = useState({});
  const [result, setResult]   = useState(null);
  const [usage, setUsage]     = useState(null);
  const [err, setErr]         = useState("");

  const book = books[bk];
  const chapter = book.chapters.find(c => c.id === chId) || book.chapters[0];
  const outOfQuizzes = usage ? usage.used >= usage.limit : false;

  async function api(body) {
    const token = await getToken();
    if (!token) throw new Error("Your session has expired. Please sign in again.");
    const res = await fetch("/api/quiz", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify(body)
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || `Quiz request failed (HTTP ${res.status}).`);
    return data;
  }

  useEffect(() => {
    if (!allowed) return;
    api({ action: "status" }).then(setUsage).catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [allowed]);

  function pickBook(k) { setBk(k); setChId(books[k].chapters[0].id); }

  async function makeQuiz() {
    setErr(""); setStage("loading");
    try {
      const data = await api({ action: "generate", book: book.label, chapter: `${chapter.id}. ${chapter.title}`, topic: topic.trim() });
      setQuizId(data.quiz_id); setQs(data.questions || []); setAnswers({}); setResult(null);
      setUsage({ used: data.used, limit: data.limit });
      setStage("taking");
    } catch (e) { setErr(e.message || "Could not build the quiz."); setStage("setup"); }
  }

  async function submitQuiz() {
    setErr(""); setStage("grading");
    try {
      const list = qs.map((_, i) => answers[i] || "");
      const data = await api({ action: "grade", quiz_id: quizId, answers: list });
      setResult(data);
      if (data.xp > 0 && onXp) onXp(data.xp);
      setStage("results");
    } catch (e) { setErr(e.message || "Could not check the quiz."); setStage("taking"); }
  }

  const card = { background:"#1C1C2E", border:"1px solid #2E2E45", borderRadius:14, padding:"14px 16px", marginBottom:12 };
  const btn = { border:"none", borderRadius:12, padding:"12px 18px", cursor:"pointer", fontSize:14, fontWeight:700, color:"#fff", background:"#3B82F6" };
  const wrap = { fontFamily:"system-ui,-apple-system,sans-serif", minHeight:"100vh", background:"#0E0E1C", color:"#E8E8F5" };

  return (
    <div style={wrap}>
      <div style={{maxWidth:680,margin:"0 auto",padding:"22px 20px 60px"}}>
        <button onClick={onBack} style={{background:"none",border:"none",color:"#55557A",cursor:"pointer",fontSize:14,padding:0,marginBottom:18}}>← Home</button>
        <h2 style={{fontSize:24,fontWeight:900,margin:"0 0 6px"}}>🧠 AI Quiz</h2>
        <div style={{color:"#8888AA",fontSize:13,marginBottom:6}}>3 Easy (5 XP), 3 Medium (10 XP) and 3 Hard (15 XP) questions. XP is earned for each correct answer.</div>
        {usage && <div style={{color:"#818CF8",fontSize:13,fontWeight:700,marginBottom:18}}>Quizzes this month: {usage.used} / {usage.limit}</div>}

        {!allowed && (
          <div style={card}>
            <div style={{fontWeight:700,marginBottom:6}}>🔒 Pro feature</div>
            <div style={{color:"#8888AA",fontSize:13,marginBottom:12}}>The AI Quiz Generator is included in the Pro and Plus plans.</div>
            <button style={btn} onClick={()=>window.dispatchEvent(new Event("nsm-open-pricing"))}>See plans</button>
          </div>
        )}

        {allowed && stage === "setup" && (
          <div>
            <div style={{fontSize:12,color:"#8888AA",marginBottom:6}}>1. Book</div>
            <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:8,marginBottom:16}}>
              {Object.entries(books).map(([k,b]) => (
                <button key={k} onClick={()=>pickBook(k)}
                  style={{background:bk===k?"#1E2A4A":"#1C1C2E",border:`2px solid ${bk===k?b.color:"#2E2E45"}`,borderRadius:12,padding:"10px 12px",cursor:"pointer",color:"#E8E8F5",textAlign:"left"}}>
                  <div style={{fontWeight:900,color:b.color}}>{k}</div>
                  <div style={{fontSize:12}}>{b.label}</div>
                </button>
              ))}
            </div>
            <div style={{fontSize:12,color:"#8888AA",marginBottom:6}}>2. Chapter</div>
            <select value={chId} onChange={e=>setChId(e.target.value)}
              style={{width:"100%",background:"#1C1C2E",color:"#E8E8F5",border:"1px solid #2E2E45",borderRadius:12,padding:"12px",fontSize:14,marginBottom:16}}>
              {book.chapters.map(c => <option key={c.id} value={c.id}>Ch {c.id} · {c.title}</option>)}
            </select>
            <div style={{fontSize:12,color:"#8888AA",marginBottom:6}}>3. Topic (optional)</div>
            <input value={topic} maxLength={100} onChange={e=>setTopic(e.target.value)} placeholder="e.g. adding fractions"
              style={{width:"100%",boxSizing:"border-box",background:"#1C1C2E",color:"#E8E8F5",border:"1px solid #2E2E45",borderRadius:12,padding:"12px",fontSize:14,marginBottom:18}} />
            {err && <div style={{color:"#EF4444",fontSize:13,marginBottom:12}}>{err}</div>}
            {outOfQuizzes && <div style={{color:"#F59E0B",fontSize:13,marginBottom:12}}>You have used all your quizzes for this month. The limit resets on the 1st.</div>}
            <button style={{...btn,width:"100%",opacity:outOfQuizzes?0.5:1,cursor:outOfQuizzes?"not-allowed":"pointer"}} disabled={outOfQuizzes} onClick={makeQuiz}>Make quiz</button>
          </div>
        )}

        {allowed && stage === "loading" && <div style={{...card,textAlign:"center",color:"#8888AA"}}>Building your quiz… this can take up to 30 seconds.</div>}
        {allowed && stage === "grading" && <div style={{...card,textAlign:"center",color:"#8888AA"}}>Checking your answers…</div>}

        {allowed && stage === "taking" && (
          <div>
            <div style={{fontSize:13,color:"#8888AA",marginBottom:12}}>Ch {chapter.id} · {chapter.title}{topic.trim() ? ` · ${topic.trim()}` : ""}</div>
            {qs.map((q, i) => (
              <div key={i} style={card}>
                <div style={{fontSize:11,fontWeight:800,color:dc[q.difficulty],marginBottom:6}}>{q.difficulty.toUpperCase()} · Q{i+1} · {q.marks} marks</div>
                <div style={{fontSize:15,lineHeight:1.5,marginBottom:10,whiteSpace:"pre-wrap"}}>{q.question}</div>
                <input value={answers[i]||""} onChange={e=>setAnswers(a=>({...a,[i]:e.target.value}))} placeholder="Your answer"
                  style={{width:"100%",boxSizing:"border-box",background:"#0E0E1C",color:"#E8E8F5",border:"1px solid #2E2E45",borderRadius:10,padding:"10px",fontSize:14}} />
              </div>
            ))}
            {err && <div style={{color:"#EF4444",fontSize:13,marginBottom:12}}>{err}</div>}
            <button style={{...btn,width:"100%"}} onClick={submitQuiz}>Submit quiz</button>
          </div>
        )}

        {allowed && stage === "results" && result && (
          <div>
            <div style={{...card,textAlign:"center"}}>
              <div style={{fontSize:13,color:"#8888AA"}}>Your score</div>
              <div style={{fontSize:34,fontWeight:900}}>{result.score} / {result.total}</div>
              <div style={{color:"#F59E0B",fontWeight:800,marginTop:4}}>+{result.xp} XP</div>
            </div>
            {result.results.map((g, i) => (
              <div key={i} style={{...card,borderColor:g.correct?"#22C55E":"#EF4444"}}>
                <div style={{fontSize:11,fontWeight:800,color:dc[g.difficulty],marginBottom:6}}>{g.difficulty.toUpperCase()} · Q{i+1} {g.correct ? "✅" : "❌"}</div>
                <div style={{fontSize:15,lineHeight:1.5,marginBottom:8,whiteSpace:"pre-wrap"}}>{g.question}</div>
                <div style={{fontSize:13,color:"#8888AA"}}>Your answer: <span style={{color:"#E8E8F5"}}>{g.studentAnswer || "(blank)"}</span></div>
                {!g.correct && <div style={{fontSize:13,color:"#8888AA"}}>Correct answer: <span style={{color:"#22C55E"}}>{g.answer}</span></div>}
                {g.feedback && <div style={{fontSize:13,color:"#F59E0B",marginTop:4}}>{g.feedback}</div>}
                {g.solution && <div style={{fontSize:13,color:"#A0A0C0",marginTop:8,whiteSpace:"pre-wrap"}}>Solution: {g.solution}</div>}
              </div>
            ))}
            <button style={{...btn,width:"100%",opacity:outOfQuizzes?0.5:1}} disabled={outOfQuizzes} onClick={()=>{setStage("setup");setQs([]);setResult(null);}}>Make another quiz</button>
          </div>
        )}
      </div>
    </div>
  );
}

function QuizHistory() {
  const [rows, setRows]   = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!supabase) return;
    supabase
      .from("quiz_attempts")
      .select("id, created_at, book, chapter, topic, score, total, xp")
      .not("graded_at", "is", null)
      .order("created_at", { ascending: false })
      .limit(50)
      .then(({ data, error: e }) => {
        if (e) setError("Could not load your quizzes."); else setRows(data || []);
      });
  }, []);

  return (
    <div style={{background:"#1C1C2E",borderRadius:18,padding:"22px",marginBottom:14,border:"1px solid #2E2E45",color:"#E8E8F5",fontFamily:"system-ui,sans-serif"}}>
      <div style={{fontSize:13,color:"#55557A",marginBottom:14,fontWeight:700}}>Quizzes</div>
      {error && <div style={{color:"#EF4444",fontSize:13}}>{error}</div>}
      {!error && rows === null && <div style={{color:"#55557A",fontSize:13}}>Loading…</div>}
      {!error && rows && rows.length === 0 && <div style={{color:"#55557A",fontSize:13}}>No quizzes yet.</div>}
      {rows && rows.map(r => (
        <div key={r.id} style={{background:"#0E0E1C",border:"1px solid #2E2E45",borderRadius:12,padding:"10px 14px",marginBottom:8}}>
          <div style={{display:"flex",justifyContent:"space-between",gap:10}}>
            <div style={{fontWeight:700,fontSize:14}}>{r.chapter}</div>
            <div style={{fontWeight:900,fontSize:14,color:r.score >= r.total * 0.7 ? "#22C55E" : "#F59E0B",whiteSpace:"nowrap"}}>{r.score} / {r.total}</div>
          </div>
          <div style={{fontSize:12,color:"#8888AA",marginTop:3}}>
            {r.book}{r.topic ? ` · ${r.topic}` : ""} · +{r.xp} XP
          </div>
          <div style={{fontSize:11,color:"#55557A",marginTop:2}}>{new Date(r.created_at).toLocaleString()}</div>
        </div>
      ))}
    </div>
  );
}

function TeacherPanel({ question, plan, onClose }) {
  const allowed = plan === "plus" || plan === "live";
  const [text, setText]   = useState("");
  const [chat, setChat]   = useState([]);
  const [msg, setMsg]     = useState("");
  const [busy, setBusy]   = useState(false);
  const [err, setErr]     = useState("");
  const [usage, setUsage] = useState(null);

  async function ask(message, history) {
    const { data: sess } = await supabase.auth.getSession();
    const token = sess && sess.session ? sess.session.access_token : null;
    if (!token) throw new Error("Your session has expired. Please sign in again.");
    const res = await fetch("/api/teacher", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify({
        question: question.question,
        parts: question.hasParts ? question.parts : [],
        steps: question.steps.map(s => ({ label: s.label, task: s.task, answer: s.answer })),
        fullSolution: question.fullSolution,
        message, history
      })
    });
    const data = await res.json().catch(() => ({}));
    if (data.used != null) setUsage({ used: data.used, limit: data.limit });
    if (!res.ok) throw new Error(data.error || `Teacher request failed (HTTP ${res.status}).`);
    return cleanMath(data.text || "");
  }

  async function explain() {
    setBusy(true); setErr("");
    try { setText(await ask("", [])); }
    catch (e) { setErr(e.message || "Could not reach the AI teacher."); }
    setBusy(false);
  }

  async function followUp() {
    const m = msg.trim();
    if (!m || busy) return;
    const history = [{ role: "teacher", text }, ...chat].slice(-6);
    setChat(c => [...c, { role: "student", text: m }]);
    setMsg(""); setBusy(true); setErr("");
    try {
      const a = await ask(m, history);
      setChat(c => [...c, { role: "teacher", text: a }]);
    } catch (e) { setErr(e.message || "Could not reach the AI teacher."); }
    setBusy(false);
  }

  useEffect(() => {
    if (allowed) explain();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const bubble = { borderRadius:14, padding:"12px 14px", marginBottom:10, fontSize:14, lineHeight:1.7, whiteSpace:"pre-wrap" };

  return (
    <div style={{position:"fixed",inset:0,background:"#0E0E1Cf5",zIndex:250,overflowY:"auto",padding:"20px 16px"}}>
      <div style={{maxWidth:680,margin:"0 auto",paddingBottom:40}}>
        <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:16}}>
          <div>
            <div style={{fontSize:18,fontWeight:900,color:"#E8E8F5"}}>🎓 AI Teacher</div>
            {usage && <div style={{fontSize:12,color:"#C084FC",marginTop:2}}>Chats today: {usage.used} / {usage.limit}</div>}
          </div>
          <button onClick={onClose} style={{background:"#1C1C2E",border:"1px solid #2E2E45",borderRadius:10,padding:"6px 14px",color:"#E8E8F5",cursor:"pointer",fontWeight:700}}>Close</button>
        </div>

        {!allowed && (
          <div style={{...bubble,background:"#1C1C2E",border:"1px solid #2E2E45",color:"#E8E8F5"}}>
            <div style={{fontWeight:800,marginBottom:6}}>🔒 Plus feature</div>
            <div style={{color:"#A0A0C0",marginBottom:12}}>The AI Teacher explains the method and every step of each question. It is included in the Plus plan.</div>
            <button onClick={()=>{ onClose(); window.dispatchEvent(new Event("nsm-open-pricing")); }}
              style={{background:"#A855F7",border:"none",borderRadius:12,padding:"11px 18px",color:"#fff",fontWeight:800,cursor:"pointer"}}>See plans</button>
          </div>
        )}

        {allowed && (
          <div>
            <div style={{...bubble,background:"#1C1C2E",border:"1px solid #2E2E45",color:"#C8C8E5"}}>{question.question}</div>
            {busy && !text && <div style={{...bubble,background:"#1E1A2E",border:"1px solid #A855F7",color:"#A0A0C0"}}>Your teacher is preparing the explanation…</div>}
            {text && <div style={{...bubble,background:"#1E1A2E",border:"1px solid #A855F7",color:"#E8E8F5"}}>{text}</div>}
            {chat.map((c, i) => (
              <div key={i} style={{...bubble,
                background:c.role==="teacher"?"#1E1A2E":"#12121F",
                border:`1px solid ${c.role==="teacher"?"#A855F7":"#2E2E45"}`,
                color:"#E8E8F5",marginLeft:c.role==="student"?30:0,marginRight:c.role==="teacher"?30:0}}>
                <div style={{fontSize:11,fontWeight:800,color:c.role==="teacher"?"#C084FC":"#8888AA",marginBottom:4}}>{c.role==="teacher"?"Teacher":"You"}</div>
                {c.text}
              </div>
            ))}
            {busy && text && <div style={{color:"#8888AA",fontSize:13,marginBottom:10}}>Teacher is typing…</div>}
            {err && (
              <div style={{color:"#EF4444",fontSize:13,marginBottom:10}}>
                {err} {!text && <button onClick={explain} style={{background:"none",border:"none",color:"#3B82F6",cursor:"pointer",fontWeight:700}}>Try again</button>}
              </div>
            )}
            {text && (
              <div style={{display:"flex",gap:8}}>
                <input value={msg} maxLength={500} onChange={e=>setMsg(e.target.value)}
                  onKeyDown={e=>e.key==="Enter"&&followUp()}
                  placeholder="Ask the teacher a question about this…"
                  style={{flex:1,background:"#12121F",border:"1px solid #3A3A55",borderRadius:10,padding:"11px 14px",color:"#E8E8F5",fontSize:14,outline:"none"}} />
                <button onClick={followUp} disabled={busy||!msg.trim()}
                  style={{background:"#A855F7",border:"none",borderRadius:10,padding:"11px 18px",color:"#fff",fontWeight:800,cursor:"pointer",opacity:busy||!msg.trim()?0.5:1}}>Ask</button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

// ─── LIVE CLASSES ────────────────────────────────────────────────────────────
async function liveApi(body) {
  if (!supabase) throw new Error("Supabase setup is missing. Please contact support.");
  const { data: sess } = await supabase.auth.getSession();
  const token = sess && sess.session ? sess.session.access_token : null;
  if (!token) throw new Error("Your session has expired. Please sign in again.");
  const res = await fetch("/api/live", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
    body: JSON.stringify(body)
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || `Request failed (HTTP ${res.status}).`);
  return data;
}

function classState(c) {
  if (c.status === "cancelled") return "cancelled";
  if (c.status === "completed") return "completed";
  if (c.status === "live") return "live";
  return Date.parse(c.scheduled_start) <= Date.now() ? "waiting" : "upcoming";
}
const STATE_LABEL = { upcoming: "Upcoming", live: "Live now", completed: "Completed", cancelled: "Cancelled", waiting: "Waiting for teacher" };
const STATE_COLOR = { upcoming: "#3B82F6", live: "#22C55E", completed: "#8888AA", cancelled: "#EF4444", waiting: "#F59E0B" };
function fmtDT(iso) {
  return new Date(iso).toLocaleString([], { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
}
function toLocalInput(iso) {
  const d = new Date(iso);
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
}

function LiveDashboard({ username, onBack, onOpen }) {
  const [asRole, setAsRole] = useState(() => localStorage.getItem("nsm_live_as") || "teacher");
  const [suggest, setSuggest] = useState({ gid: null, list: [] });
  const sTimer = useRef(null);
  const [data, setData]     = useState(null);
  const [err, setErr]       = useState("");
  const [msg, setMsg]       = useState("");
  const [busy, setBusy]     = useState(false);
  const [gName, setGName]   = useState("");
  const [addName, setAddName] = useState({});
  const [form, setForm]     = useState({ id: null, group_id: "", title: "", topic: "", start: "", duration: 60 });
  const [mat, setMat]       = useState({ group_id: "", kind: "link", title: "", url: "", description: "", due: "" });

  const load = useCallback(async () => {
    try { setData(await liveApi({ action: "overview", as: asRole })); setErr(""); }
    catch (e) { setErr(e.message || "Could not load your classes."); }
  }, [asRole]);

  useEffect(() => {
    load();
    const iv = setInterval(load, 20000);
    return () => clearInterval(iv);
  }, [load]);

  async function run(body, okMsg) {
    if (busy) return false;
    setBusy(true); setErr(""); setMsg("");
    try { await liveApi(body); if (okMsg) setMsg(okMsg); await load(); setBusy(false); return true; }
    catch (e) { setErr(e.message || "Something went wrong."); setBusy(false); return false; }
  }

  const card = { background: "#1C1C2E", border: "1px solid #2E2E45", borderRadius: 14, padding: "14px 16px", marginBottom: 12 };
  const h3 = { fontSize: 15, fontWeight: 800, margin: "22px 0 10px" };
  const btn = (bg) => ({ background: bg || "#3B82F6", border: "none", borderRadius: 10, padding: "9px 14px", color: "#fff", fontWeight: 700, fontSize: 13, cursor: "pointer" });
  const input = { background: "#12121F", border: "1px solid #3A3A55", borderRadius: 10, padding: "10px 12px", color: "#E8E8F5", fontSize: 14, outline: "none", boxSizing: "border-box", width: "100%" };
  const chip = (s) => ({ background: STATE_COLOR[s] + "22", color: STATE_COLOR[s], border: `1px solid ${STATE_COLOR[s]}`, borderRadius: 99, fontSize: 11, fontWeight: 800, padding: "2px 10px", whiteSpace: "nowrap" });

  const wrap = (children) => (
    <div style={{ fontFamily: "system-ui,-apple-system,sans-serif", minHeight: "100vh", background: "#0E0E1C", color: "#E8E8F5" }}>
      <div style={{ maxWidth: 760, margin: "0 auto", padding: "22px 16px 60px" }}>
        <button onClick={onBack} style={{ background: "none", border: "none", color: "#55557A", cursor: "pointer", fontSize: 14, padding: 0, marginBottom: 16 }}>← Home</button>
        {children}
      </div>
    </div>
  );

  if (!data) return wrap(<div style={{ color: err ? "#EF4444" : "#8888AA" }}>{err || "Loading your classes…"}</div>);

  const materialsList = (items, canDelete) => (
    items.length === 0 ? <div style={{ color: "#55557A", fontSize: 13 }}>No materials yet.</div> :
    items.map(m => (
      <div key={m.id} style={card}>
        <div style={{ display: "flex", justifyContent: "space-between", gap: 10 }}>
          <div style={{ fontWeight: 700 }}>{m.kind === "assignment" ? "📝" : "🔗"} {m.title}</div>
          {canDelete && <button onClick={() => run({ action: "delete_material", material_id: m.id }, "Material deleted.")} style={{ background: "none", border: "none", color: "#EF4444", cursor: "pointer", fontSize: 13 }}>Delete</button>}
        </div>
        {m.description && <div style={{ color: "#A0A0C0", fontSize: 13, marginTop: 4, whiteSpace: "pre-wrap" }}>{m.description}</div>}
        {m.url && <a href={m.url} target="_blank" rel="noopener noreferrer" style={{ color: "#3B82F6", fontSize: 13, wordBreak: "break-all" }}>{m.url}</a>}
        <div style={{ color: "#55557A", fontSize: 11, marginTop: 4 }}>
          {data.groups.find(g => g.id === m.group_id)?.name || ""} · {fmtDT(m.created_at)}{m.due_at ? ` · Due ${fmtDT(m.due_at)}` : ""}
        </div>
      </div>
    ))
  );

  const banner = (
    <div>
      {data.can_teach && (
        <div style={{ display: "flex", gap: 8, marginBottom: 14 }}>
          {["student", "teacher"].map(r => (
            <button key={r} onClick={() => { localStorage.setItem("nsm_live_as", r); setData(null); setAsRole(r); }}
              style={{ flex: 1, padding: "9px 12px", borderRadius: 10, cursor: "pointer", fontWeight: 700, fontSize: 13,
                border: `1px solid ${data.role === r ? "#3B82F6" : "#2E2E45"}`,
                background: data.role === r ? "#1E2A4A" : "#1C1C2E", color: "#E8E8F5" }}>
              {r === "student" ? "🎒 Student view" : "🎓 Teacher view"}
            </button>
          ))}
        </div>
      )}
      {err && <div style={{ background: "#2E0A0A", border: "1px solid #7F1D1D", color: "#FCA5A5", borderRadius: 10, padding: "10px 14px", fontSize: 14, marginBottom: 12 }}>{err}</div>}
      {msg && <div style={{ background: "#0A2318", border: "1px solid #1B5C35", color: "#86EFAC", borderRadius: 10, padding: "10px 14px", fontSize: 14, marginBottom: 12 }}>{msg}</div>}
    </div>
  );

  // ───────── STUDENT ─────────
  if (data.role === "student") {
    const upcoming = data.classes.filter(c => ["upcoming", "live", "waiting"].includes(classState(c))).sort((a, b) => Date.parse(a.scheduled_start) - Date.parse(b.scheduled_start));
    const past = data.classes.filter(c => ["completed", "cancelled"].includes(classState(c)));
    const unread = data.notifications.filter(n => !n.read_at).length;
    const attFor = (cid) => data.attendance.find(a => a.class_id === cid);

    return wrap(
      <div>
        <h2 style={{ fontSize: 24, fontWeight: 900, margin: "0 0 4px" }}>🎥 Live Classes</h2>
        <div style={{ color: "#8888AA", fontSize: 13, marginBottom: 16 }}>@{username}</div>
        {banner}

        {data.teacher_pending && (
          <div style={{ ...card, borderColor: "#F59E0B" }}>
            <div style={{ fontWeight: 700, marginBottom: 4 }}>🎓 Your teacher application is pending</div>
            <div style={{ color: "#A0A0C0", fontSize: 13 }}>Your account will get teacher access after it is approved. Until then you can use MathMind as a student.</div>
          </div>
        )}

        {data.groups.length === 0 && (
          <div style={card}>
            <div style={{ fontWeight: 700, marginBottom: 4 }}>You are not enrolled in any class yet.</div>
            <div style={{ color: "#A0A0C0", fontSize: 13 }}>Give your teacher your username (<b>@{username}</b>) so they can add you to their class.</div>
          </div>
        )}

        {data.notifications.length > 0 && (
          <div>
            <div style={{ ...h3, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <span>🔔 Notifications {unread > 0 ? `(${unread} new)` : ""}</span>
              {unread > 0 && <button style={btn("#1C1C2E")} onClick={() => run({ action: "read_notifications" })}>Mark as read</button>}
            </div>
            {data.notifications.slice(0, 6).map(n => (
              <div key={n.id} style={{ ...card, padding: "10px 14px", borderColor: n.read_at ? "#2E2E45" : "#3B82F6" }}>
                <div style={{ fontSize: 14 }}>{n.message}</div>
                <div style={{ color: "#55557A", fontSize: 11 }}>{fmtDT(n.created_at)}</div>
              </div>
            ))}
          </div>
        )}

        <div style={h3}>Upcoming and live classes</div>
        {upcoming.length === 0 && <div style={{ color: "#55557A", fontSize: 13 }}>No upcoming classes.</div>}
        {upcoming.map(c => {
          const s = classState(c);
          return (
            <div key={c.id} style={{ ...card, borderColor: s === "live" ? "#22C55E" : "#2E2E45" }}>
              <div style={{ display: "flex", justifyContent: "space-between", gap: 10, alignItems: "center" }}>
                <div style={{ fontWeight: 800 }}>{c.title}</div>
                <span style={chip(s)}>{STATE_LABEL[s]}</span>
              </div>
              {c.topic && <div style={{ color: "#A0A0C0", fontSize: 13, marginTop: 2 }}>Topic: {c.topic}</div>}
              <div style={{ color: "#8888AA", fontSize: 13, marginTop: 4 }}>
                {fmtDT(c.scheduled_start)} · {c.duration_min} min · Teacher: {data.names[c.teacher_id] ? "@" + data.names[c.teacher_id] : "—"}
              </div>
              <div style={{ marginTop: 10 }}>
                <button disabled={s !== "live"} onClick={() => onOpen(c.id, "join")}
                  style={{ ...btn(s === "live" ? "#22C55E" : "#2E2E45"), cursor: s === "live" ? "pointer" : "not-allowed", opacity: s === "live" ? 1 : 0.7 }}>
                  {s === "live" ? "Join Class" : s === "waiting" ? "Waiting for the teacher to start" : "Opens when the teacher starts"}
                </button>
              </div>
            </div>
          );
        })}

        <div style={h3}>Attendance history</div>
        {past.length === 0 && <div style={{ color: "#55557A", fontSize: 13 }}>No completed classes yet.</div>}
        {past.map(c => {
          const a = attFor(c.id);
          const s = classState(c);
          return (
            <div key={c.id} style={{ ...card, padding: "10px 14px" }}>
              <div style={{ display: "flex", justifyContent: "space-between", gap: 10 }}>
                <div style={{ fontWeight: 700, fontSize: 14 }}>{c.title}</div>
                <span style={chip(s)}>{STATE_LABEL[s]}</span>
              </div>
              <div style={{ color: "#8888AA", fontSize: 12, marginTop: 2 }}>
                {fmtDT(c.scheduled_start)} · {s === "cancelled" ? "Cancelled" : a ? `Attended ${Math.max(1, Math.round(a.seconds / 60))} min` : "Absent"}
              </div>
            </div>
          );
        })}

        <div style={h3}>Class materials and assignments</div>
        {materialsList(data.materials, false)}
      </div>
    );
  }

  // ───────── TEACHER ─────────
  const nameOf = (id) => (data.names[id] ? "@" + data.names[id] : "student");
  const groupName = (id) => (data.groups.find(g => g.id === id) || {}).name || "";
  const upcoming = data.classes.filter(c => ["upcoming", "live", "waiting"].includes(classState(c))).sort((a, b) => Date.parse(a.scheduled_start) - Date.parse(b.scheduled_start));
  const past = data.classes.filter(c => ["completed", "cancelled"].includes(classState(c)));

  async function saveClass() {
    const f = form;
    if (!f.group_id && !f.id) { setErr("Please choose a group."); return; }
    if (!f.title.trim() || !f.start) { setErr("Please enter a title and a start time."); return; }
    const body = { title: f.title, topic: f.topic, scheduled_start: new Date(f.start).toISOString(), duration_min: f.duration };
    const ok = f.id
      ? await run({ action: "update_class", class_id: f.id, ...body }, "Class updated.")
      : await run({ action: "create_class", group_id: f.group_id, ...body }, "Class scheduled. Students were notified.");
    if (ok) setForm({ id: null, group_id: f.group_id, title: "", topic: "", start: "", duration: 60 });
  }

  return wrap(
    <div>
      <h2 style={{ fontSize: 24, fontWeight: 900, margin: "0 0 4px" }}>🎓 Teacher Dashboard</h2>
      <div style={{ color: "#8888AA", fontSize: 13, marginBottom: 16 }}>@{username}</div>
      {banner}

      <div style={h3}>My groups and students</div>
      {data.groups.map(g => {
        const members = data.members.filter(m => m.group_id === g.id);
        return (
          <div key={g.id} style={card}>
            <div style={{ fontWeight: 800, marginBottom: 6 }}>{g.name} <span style={{ color: "#55557A", fontWeight: 400, fontSize: 12 }}>({members.length} students)</span></div>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginBottom: 8 }}>
              {members.map(m => (
                <span key={m.student_id} style={{ background: "#12121F", border: "1px solid #2E2E45", borderRadius: 99, padding: "3px 10px", fontSize: 12 }}>
                  {nameOf(m.student_id)}{" "}
                  <button onClick={() => run({ action: "remove_student", group_id: g.id, student_id: m.student_id }, "Student removed.")}
                    style={{ background: "none", border: "none", color: "#EF4444", cursor: "pointer", fontSize: 12 }}>✕</button>
                </span>
              ))}
              {members.length === 0 && <span style={{ color: "#55557A", fontSize: 12 }}>No students yet.</span>}
            </div>
            <div style={{ display: "flex", gap: 8 }}>
              <input style={input} placeholder="Search student username" value={addName[g.id] || ""}
                onChange={e => {
                  const v = e.target.value;
                  setAddName(a => ({ ...a, [g.id]: v }));
                  clearTimeout(sTimer.current);
                  if (v.trim().length < 2) { setSuggest({ gid: g.id, list: [] }); return; }
                  sTimer.current = setTimeout(async () => {
                    try { const r = await liveApi({ action: "search_students", q: v }); setSuggest({ gid: g.id, list: r.users || [] }); }
                    catch (er) { /* ignore */ }
                  }, 300);
                }} />
              <button style={btn()} onClick={async () => { if (await run({ action: "add_student", group_id: g.id, username: addName[g.id] || "" }, "Student added.")) setAddName(a => ({ ...a, [g.id]: "" })); }}>Add</button>
            </div>
            {suggest.gid === g.id && suggest.list.length > 0 && (
              <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginTop: 8 }}>
                {suggest.list.map(u => (
                  <button key={u} onClick={() => { setAddName(a => ({ ...a, [g.id]: u })); setSuggest({ gid: null, list: [] }); }}
                    style={{ background: "#12121F", border: "1px solid #3B82F6", color: "#E8E8F5", borderRadius: 99, padding: "4px 12px", fontSize: 12, cursor: "pointer" }}>@{u}</button>
                ))}
              </div>
            )}
          </div>
        );
      })}
      <div style={{ display: "flex", gap: 8, marginBottom: 6 }}>
        <input style={input} placeholder="New group name (e.g. Book 1 – Evening)" value={gName} onChange={e => setGName(e.target.value)} />
        <button style={btn("#8B5CF6")} onClick={async () => { if (await run({ action: "create_group", name: gName }, "Group created.")) setGName(""); }}>Create group</button>
      </div>

      <div style={h3}>{form.id ? "Edit class" : "Schedule a live class"}</div>
      <div style={card}>
        {!form.id && (
          <select style={{ ...input, marginBottom: 8 }} value={form.group_id} onChange={e => setForm(f => ({ ...f, group_id: e.target.value }))}>
            <option value="">Choose group…</option>
            {data.groups.map(g => <option key={g.id} value={g.id}>{g.name}</option>)}
          </select>
        )}
        <input style={{ ...input, marginBottom: 8 }} placeholder="Class title" maxLength={120} value={form.title} onChange={e => setForm(f => ({ ...f, title: e.target.value }))} />
        <input style={{ ...input, marginBottom: 8 }} placeholder="Maths topic (e.g. Quadratic equations)" maxLength={160} value={form.topic} onChange={e => setForm(f => ({ ...f, topic: e.target.value }))} />
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 10 }}>
          <input type="datetime-local" style={{ ...input, flex: 2, minWidth: 190 }} value={form.start} onChange={e => setForm(f => ({ ...f, start: e.target.value }))} />
          <select style={{ ...input, flex: 1, minWidth: 110 }} value={form.duration} onChange={e => setForm(f => ({ ...f, duration: Number(e.target.value) }))}>
            {[30, 45, 60, 90, 120].map(m => <option key={m} value={m}>{m} min</option>)}
          </select>
        </div>
        <div style={{ display: "flex", gap: 8 }}>
          <button style={btn()} disabled={busy} onClick={saveClass}>{form.id ? "Save changes" : "Schedule class"}</button>
          {form.id && <button style={btn("#2E2E45")} onClick={() => setForm({ id: null, group_id: "", title: "", topic: "", start: "", duration: 60 })}>Cancel edit</button>}
        </div>
        <div style={{ color: "#55557A", fontSize: 12, marginTop: 8 }}>Each class allows 1 teacher and up to 5 students.</div>
      </div>

      <div style={h3}>Upcoming and live classes</div>
      {upcoming.length === 0 && <div style={{ color: "#55557A", fontSize: 13 }}>No upcoming classes.</div>}
      {upcoming.map(c => {
        const s = classState(c);
        const activeNow = data.active.filter(a => a.class_id === c.id);
        const canStart = Date.now() >= Date.parse(c.scheduled_start) - 15 * 60000;
        return (
          <div key={c.id} style={{ ...card, borderColor: s === "live" ? "#22C55E" : "#2E2E45" }}>
            <div style={{ display: "flex", justifyContent: "space-between", gap: 10, alignItems: "center" }}>
              <div style={{ fontWeight: 800 }}>{c.title}</div>
              <span style={chip(s)}>{STATE_LABEL[s]}</span>
            </div>
            <div style={{ color: "#8888AA", fontSize: 13, marginTop: 4 }}>
              {groupName(c.group_id)} · {fmtDT(c.scheduled_start)} · {c.duration_min} min{c.topic ? ` · ${c.topic}` : ""}
            </div>
            {s === "live" && (
              <div style={{ color: "#86EFAC", fontSize: 13, marginTop: 4 }}>
                In class now ({activeNow.length}/5): {activeNow.length ? activeNow.map(a => nameOf(a.user_id)).join(", ") : "nobody yet"}
              </div>
            )}
            <div style={{ display: "flex", gap: 8, marginTop: 10, flexWrap: "wrap" }}>
              {s === "live" ? (
                <button style={btn("#22C55E")} onClick={() => onOpen(c.id, "join")}>Rejoin class</button>
              ) : (
                <button style={{ ...btn(canStart ? "#22C55E" : "#2E2E45"), opacity: canStart ? 1 : 0.7, cursor: canStart ? "pointer" : "not-allowed" }}
                  disabled={!canStart} onClick={() => onOpen(c.id, "start")}>
                  {canStart ? "Start class" : "Opens 15 min before start"}
                </button>
              )}
              {c.status === "scheduled" && (
                <button style={btn("#1C1C2E")} onClick={() => { setForm({ id: c.id, group_id: c.group_id, title: c.title, topic: c.topic || "", start: toLocalInput(c.scheduled_start), duration: c.duration_min }); window.scrollTo(0, 0); }}>Edit</button>
              )}
              {c.status === "scheduled" && (
                <button style={btn("#7F1D1D")} onClick={() => { if (window.confirm("Cancel this class? Students will be notified.")) run({ action: "cancel_class", class_id: c.id }, "Class cancelled."); }}>Cancel class</button>
              )}
            </div>
          </div>
        );
      })}

      <div style={h3}>Previous classes and attendance</div>
      {past.length === 0 && <div style={{ color: "#55557A", fontSize: 13 }}>No previous classes yet.</div>}
      {past.map(c => {
        const s = classState(c);
        const enrolled = data.members.filter(m => m.group_id === c.group_id).map(m => m.student_id);
        const att = data.attendance.filter(a => a.class_id === c.id);
        const ids = [...new Set([...enrolled, ...att.map(a => a.user_id)])];
        return (
          <div key={c.id} style={card}>
            <div style={{ display: "flex", justifyContent: "space-between", gap: 10 }}>
              <div style={{ fontWeight: 700 }}>{c.title}</div>
              <span style={chip(s)}>{STATE_LABEL[s]}</span>
            </div>
            <div style={{ color: "#8888AA", fontSize: 12, marginTop: 2 }}>{groupName(c.group_id)} · {fmtDT(c.scheduled_start)}</div>
            {s === "completed" && (
              <div style={{ marginTop: 8 }}>
                {ids.length === 0 && <div style={{ color: "#55557A", fontSize: 12 }}>No students.</div>}
                {ids.map(id => {
                  const a = att.find(x => x.user_id === id);
                  return (
                    <div key={id} style={{ display: "flex", justifyContent: "space-between", fontSize: 13, padding: "2px 0" }}>
                      <span>{nameOf(id)}</span>
                      <span style={{ color: a ? "#86EFAC" : "#FCA5A5" }}>{a ? `Present · ${Math.max(1, Math.round(a.seconds / 60))} min` : "Absent"}</span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        );
      })}

      <div style={h3}>Share material or assignment</div>
      <div style={card}>
        <select style={{ ...input, marginBottom: 8 }} value={mat.group_id} onChange={e => setMat(m => ({ ...m, group_id: e.target.value }))}>
          <option value="">Choose group…</option>
          {data.groups.map(g => <option key={g.id} value={g.id}>{g.name}</option>)}
        </select>
        <select style={{ ...input, marginBottom: 8 }} value={mat.kind} onChange={e => setMat(m => ({ ...m, kind: e.target.value }))}>
          <option value="link">Link (Google Drive, YouTube, PDF link…)</option>
          <option value="assignment">Assignment (text)</option>
        </select>
        <input style={{ ...input, marginBottom: 8 }} placeholder="Title" maxLength={120} value={mat.title} onChange={e => setMat(m => ({ ...m, title: e.target.value }))} />
        {mat.kind === "link" && <input style={{ ...input, marginBottom: 8 }} placeholder="https://…" value={mat.url} onChange={e => setMat(m => ({ ...m, url: e.target.value }))} />}
        <textarea style={{ ...input, marginBottom: 8, minHeight: 70 }} placeholder={mat.kind === "assignment" ? "Describe the assignment" : "Note (optional)"} value={mat.description} onChange={e => setMat(m => ({ ...m, description: e.target.value }))} />
        {mat.kind === "assignment" && <input type="datetime-local" style={{ ...input, marginBottom: 8 }} value={mat.due} onChange={e => setMat(m => ({ ...m, due: e.target.value }))} />}
        <button style={btn()} disabled={busy} onClick={async () => {
          if (!mat.group_id) { setErr("Please choose a group."); return; }
          const ok = await run({ action: "add_material", group_id: mat.group_id, kind: mat.kind, title: mat.title, url: mat.url, description: mat.description, due_at: mat.due ? new Date(mat.due).toISOString() : null }, "Shared with your students.");
          if (ok) setMat(m => ({ ...m, title: "", url: "", description: "", due: "" }));
        }}>Share</button>
      </div>
      <div style={h3}>Shared materials</div>
      {materialsList(data.materials, true)}
    </div>
  );
}

function ClassroomScreen({ classId, mode, onExit }) {
  const boxRef   = useRef(null);
  const frameRef = useRef(null);
  const endedRef = useRef(false);
  const leaveRef = useRef(null);
  const [info, setInfo]     = useState(null);
  const [status, setStatus] = useState("Connecting…");
  const [err, setErr]       = useState("");
  const [now, setNow]       = useState(Date.now());

  leaveRef.current = async function leave() {
    if (endedRef.current) return;
    endedRef.current = true;
    try { if (frameRef.current) await frameRef.current.leave(); } catch (e) { /* ignore */ }
    try { await liveApi({ action: "leave", class_id: classId }); } catch (e) { /* ignore */ }
    onExit();
  };

  useEffect(() => {
    let cancelled = false;
    let hb = null;
    let frame = null;
    (async () => {
      try {
        const d = await liveApi({ action: mode === "start" ? "start" : "join", class_id: classId });
        if (cancelled) { liveApi({ action: "leave", class_id: classId }).catch(() => {}); return; }
        setInfo(d);
        const old = DailyIframe.getCallInstance();
        if (old) await old.destroy();
        if (cancelled || !boxRef.current) return;
        frame = DailyIframe.createFrame(boxRef.current, {
          iframeStyle: { width: "100%", height: "100%", border: "0" },
          showLeaveButton: false,
          showFullscreenButton: true
        });
        frameRef.current = frame;
        frame.on("joined-meeting", () => setStatus("Connected"));
        frame.on("left-meeting", () => { if (leaveRef.current) leaveRef.current(); });
        frame.on("error", () => { setErr("The video connection failed. Please leave and join again."); setStatus("Disconnected"); });
        frame.on("network-connection", (ev) => setStatus(ev && ev.event === "interrupted" ? "Reconnecting…" : "Connected"));
        await frame.join({ url: d.room_url, token: d.token });
        hb = setInterval(async () => {
          try {
            const r = await liveApi({ action: "heartbeat", class_id: classId });
            if (!r.alive || r.status !== "live") {
              window.alert("The class has ended.");
              if (leaveRef.current) leaveRef.current();
            }
          } catch (e) { /* temporary network problem */ }
        }, 30000);
      } catch (e) {
        if (!cancelled) { setErr(e.message || "Could not join the class."); setStatus("Not connected"); }
      }
    })();
    return () => {
      cancelled = true;
      if (hb) clearInterval(hb);
      if (frame) frame.destroy().catch(() => {});
    };
  }, [classId, mode]);

  useEffect(() => {
    const iv = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(iv);
  }, []);

  async function endClass() {
    if (!window.confirm("End the class for everyone?")) return;
    try { await liveApi({ action: "end", class_id: classId }); }
    catch (e) { setErr(e.message || "Could not end the class."); return; }
    endedRef.current = true;
    try { if (frameRef.current) await frameRef.current.destroy(); } catch (e) { /* ignore */ }
    onExit();
  }

  const pad = (n) => String(n).padStart(2, "0");
  const mmss = (ms) => { const s = Math.max(0, Math.floor(ms / 1000)); return `${pad(Math.floor(s / 60))}:${pad(s % 60)}`; };
  const startMs = info ? Date.parse(info.started_at) : now;
  const elapsed = now - startMs;
  const remaining = info ? info.duration_min * 60000 - elapsed : 0;
  const dot = status === "Connected" ? "#22C55E" : status === "Reconnecting…" || status === "Connecting…" ? "#F59E0B" : "#EF4444";
  const isTeacher = info && info.role === "teacher";
  const hbtn = (bg) => ({ background: bg, border: "none", borderRadius: 9, padding: "8px 14px", color: "#fff", fontWeight: 700, fontSize: 13, cursor: "pointer" });

  return (
    <div style={{ position: "fixed", inset: 0, zIndex: 500, background: "#0E0E1C", color: "#E8E8F5", display: "flex", flexDirection: "column", fontFamily: "system-ui,sans-serif" }}>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 10, alignItems: "center", justifyContent: "space-between", padding: "8px 12px", background: "#12121F", borderBottom: "1px solid #2E2E45" }}>
        <div style={{ minWidth: 0 }}>
          <div style={{ fontWeight: 800, fontSize: 15, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis", maxWidth: "60vw" }}>{info ? info.title : "Live class"}</div>
          {info && info.topic && <div style={{ color: "#8888AA", fontSize: 12 }}>{info.topic}</div>}
        </div>
        <div style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
          <span style={{ fontSize: 12, display: "flex", alignItems: "center", gap: 6 }}>
            <span style={{ width: 9, height: 9, borderRadius: 99, background: dot, display: "inline-block" }} />{status}
          </span>
          {info && (
            <span style={{ fontSize: 13, fontVariantNumeric: "tabular-nums", color: remaining < 0 ? "#F59E0B" : "#E8E8F5" }}>
              ⏱ {mmss(elapsed)} · {remaining >= 0 ? `${mmss(remaining)} left` : "overtime"}
            </span>
          )}
          <button style={hbtn("#2E2E45")} onClick={() => leaveRef.current && leaveRef.current()}>Leave</button>
          {isTeacher && <button style={hbtn("#B91C1C")} onClick={endClass}>End Class</button>}
        </div>
      </div>
      <div ref={boxRef} style={{ flex: 1, minHeight: 0, position: "relative" }} />
      {err && (
        <div style={{ position: "absolute", left: 0, right: 0, top: 70, margin: "0 auto", maxWidth: 420, background: "#1C1C2E", border: "1px solid #7F1D1D", borderRadius: 14, padding: "16px 18px", textAlign: "center" }}>
          <div style={{ color: "#FCA5A5", fontSize: 15, marginBottom: 12 }}>{err}</div>
          <button style={hbtn("#3B82F6")} onClick={onExit}>Back to classes</button>
        </div>
      )}
    </div>
  );
}

async function schoolApi(body) {
  const { data: sess } = await supabase.auth.getSession();
  const token = sess && sess.session ? sess.session.access_token : null;
  if (!token) throw new Error("Your session has expired. Please sign in again.");
  const res = await fetch("/api/school", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
    body: JSON.stringify(body)
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || `School service error (HTTP ${res.status}). Please try again later.`);
  return data;
}

const SCH = {
  page: { minHeight: "100vh", background: "#0E0E1C", color: "#E8E8F5", fontFamily: "system-ui,sans-serif" },
  wrap: { maxWidth: 820, margin: "0 auto", padding: "24px 18px" },
  card: { background: "#1C1C2E", border: "1px solid #2E2E45", borderRadius: 16, padding: "16px 18px", marginBottom: 14 },
  input: { background: "#12121F", border: "1px solid #2E2E45", borderRadius: 10, padding: "10px 12px", color: "#E8E8F5", fontSize: 14, outline: "none", minWidth: 0 },
  btn: (c) => ({ background: c || "#3B82F6", border: "none", borderRadius: 10, padding: "9px 14px", color: "#fff", fontWeight: 700, fontSize: 13, cursor: "pointer" }),
  head: { fontSize: 13, color: "#8888AA", fontWeight: 700, marginBottom: 10 },
  err: { background: "#2E0A0A", color: "#EF4444", borderRadius: 10, padding: "9px 12px", fontSize: 13, marginBottom: 12 },
  ok: { background: "#0A2318", color: "#4ADE80", borderRadius: 10, padding: "9px 12px", fontSize: 13, marginBottom: 12 }
};

const SCHOOL_PLANS = [
  { id: "small", name: "Small", price: "$100", color: "#3B82F6", students: 150, pool: "7,100 questions · 280 AI quizzes · 6,100 AI Teacher chats" },
  { id: "medium", name: "Medium", price: "$199", color: "#A855F7", students: 300, pool: "13,400 questions · 600 AI quizzes · 13,400 AI Teacher chats" },
  { id: "large", name: "Large", price: "$399", color: "#F59E0B", students: 500, pool: "26,900 questions · 1,200 AI quizzes · 26,900 AI Teacher chats" },
];
const SCHOOL_PLAN_FEATURES = [
  "20 questions per day for every student",
  "AI Quiz: up to 10 per student each month",
  "AI Teacher: 5 chats per day for every student",
  "3 free hints per day and see the right step",
  "No ads",
  "Dashboards for the principal, campus heads and teachers",
];

function UsageBar({ label, used, limit }) {
  const pct = limit > 0 ? Math.min(100, Math.round((used / limit) * 100)) : 0;
  return (
    <div style={{ marginBottom: 10 }}>
      <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12, color: "#A0A0C0", marginBottom: 4 }}>
        <span>{label}</span><span>{used.toLocaleString()} / {limit.toLocaleString()}</span>
      </div>
      <div style={{ background: "#0E0E1C", borderRadius: 99, height: 8, overflow: "hidden" }}>
        <div style={{ width: pct + "%", height: "100%", background: pct > 90 ? "#EF4444" : "#3B82F6" }} />
      </div>
    </div>
  );
}

function SchoolPlanCard({ school, onRequest }) {
  const u = school.usage || { questions: 0, quizzes: 0, chats: 0 };
  return (
    <div style={SCH.card}>
      <div style={SCH.head}>School plan: <span style={{ color: "#E8E8F5" }}>{school.plan === "trial" ? "Free trial" : school.plan}</span></div>
      <UsageBar label="Students" used={school.used} limit={school.student_limit} />
      <UsageBar label="Questions this month" used={u.questions} limit={school.q_limit} />
      <UsageBar label="AI quizzes this month" used={u.quizzes} limit={school.quiz_limit} />
      <UsageBar label="AI Teacher chats this month" used={u.chats} limit={school.chat_limit} />
      <div style={{ fontSize: 13, color: "#8888AA", margin: "16px 0 10px", fontWeight: 700 }}>Choose a plan (per month)</div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(200px,1fr))", gap: 10 }}>
        {SCHOOL_PLANS.map(p => (
          <div key={p.id} style={{ background: "#12121F", border: `2px solid ${school.plan === p.id ? p.color : "#2E2E45"}`, borderRadius: 14, padding: "14px" }}>
            <div style={{ fontWeight: 800, color: p.color }}>{p.name}</div>
            <div style={{ fontSize: 26, fontWeight: 900, margin: "4px 0" }}>{p.price}<span style={{ fontSize: 12, color: "#55557A" }}> / month</span></div>
            <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 6 }}>Up to {p.students} students</div>
            <ul style={{ margin: "0 0 8px", paddingLeft: 16, fontSize: 12, color: "#C0C0DC", lineHeight: 1.6 }}>
              {SCHOOL_PLAN_FEATURES.map(f => <li key={f}>{f}</li>)}
            </ul>
            <div style={{ fontSize: 11, color: "#8888AA", marginBottom: 10 }}>School monthly pool: {p.pool}</div>
            {school.plan === p.id
              ? <div style={{ fontSize: 12, color: "#4ADE80", fontWeight: 700 }}>Current plan</div>
              : (school.plan === "trial" || school.plan === "expired")
                ? <button style={{ ...SCH.btn(p.color), width: "100%" }} onClick={() => onRequest(p.id)}>Subscribe {p.name}</button>
                : <div style={{ fontSize: 11, color: "#55557A" }}>To change plan, email us.</div>}
          </div>
        ))}
      </div>
      <div style={{ fontSize: 11, color: "#55557A", marginTop: 10 }}>You pay on a secure Polar checkout and your plan activates automatically after payment.</div>
    </div>
  );
}

function SchoolDashboard({ onBack }) {
  const [data, setData] = useState(null);
  const [campus, setCampus] = useState("");
  const [err, setErr] = useState("");
  const [msg, setMsg] = useState("");
  const [detail, setDetail] = useState(null);
  const [cls, setCls] = useState({});
  const [newCampus, setNewCampus] = useState({ name: "", city: "", area: "", student_count: "" });
  const [staff, setStaff] = useState({ username: "", role: "teacher", campus_id: "", class_name: "" });

  const load = useCallback(async () => {
    try { setData(await schoolApi({ action: "dashboard", campus_id: campus })); setErr(""); }
    catch (e) { setErr(e.message || "Could not load the dashboard."); }
  }, [campus]);
  useEffect(() => { load(); }, [load]);

  async function act(body, okMsg) {
    setMsg(""); setErr("");
    try { await schoolApi(body); setMsg(okMsg); await load(); return true; }
    catch (e) { setErr(e.message || "Something went wrong."); return false; }
  }
  async function openDetail(m) {
    try { setDetail(await schoolApi({ action: "student_detail", member_id: m.member_id })); }
    catch (e) { setErr(e.message || "Could not load this student."); }
  }
  function copy(text) {
    try { navigator.clipboard.writeText(text); setMsg("Copied."); } catch (e) { setMsg(text); }
  }

  const manage = data && (data.role === "owner" || data.role === "campus_head");
  const pending = data ? data.students.filter(s => s.status === "pending") : [];
  const active = data ? data.students.filter(s => s.status === "active") : [];
  const origin = typeof window !== "undefined" ? window.location.origin : "";

  return (
    <div style={SCH.page}>
      <div style={SCH.wrap}>
        <button onClick={onBack} style={{ background: "none", border: "none", color: "#55557A", cursor: "pointer", fontSize: 14, padding: 0, marginBottom: 16 }}>← Home</button>
        {err && <div style={SCH.err}>{err}</div>}
        {msg && <div style={SCH.ok}>{msg}</div>}
        {!data && !err && <div style={{ color: "#8888AA" }}>Loading…</div>}
        {data && (
          <div>
            <h1 style={{ fontSize: 26, margin: "0 0 4px" }}>🏫 {data.school.name}</h1>
            <div style={{ color: "#55557A", fontSize: 13, marginBottom: 18 }}>
              {data.role === "owner" ? "Owner" : data.role === "campus_head" ? "Campus head" : "Teacher" + (data.class_name ? " · class " + data.class_name : "")}
              {" · "}Plan: {data.school.plan} · {data.school.used}/{data.school.student_limit} students
            </div>

            {data.campuses.length > 1 && (
              <select value={campus} onChange={e => setCampus(e.target.value)} style={{ ...SCH.input, marginBottom: 14, width: "100%" }}>
                <option value="">All campuses</option>
                {data.campuses.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            )}

            <div style={{ display: "grid", gridTemplateColumns: "repeat(3,1fr)", gap: 10, marginBottom: 14 }}>
              {[["Students", data.summary.active], ["Active this week", data.summary.active_7d], ["Pending", data.summary.pending]].map(([l, v]) => (
                <div key={l} style={{ ...SCH.card, marginBottom: 0, textAlign: "center" }}>
                  <div style={{ fontSize: 26, fontWeight: 900 }}>{v}</div>
                  <div style={{ fontSize: 12, color: "#8888AA" }}>{l}</div>
                </div>
              ))}
            </div>

            {data.role === "owner" && (
              <SchoolPlanCard school={data.school} onRequest={async (p) => { try { const r = await schoolApi({ action: "checkout", plan: p }); window.location.href = r.url; } catch (e) { alert(e.message); } }} />
            )}

            {manage && pending.length > 0 && (
              <div style={SCH.card}>
                <div style={SCH.head}>Waiting for approval</div>
                {pending.map(s => (
                  <div key={s.member_id} style={{ display: "flex", flexWrap: "wrap", gap: 8, alignItems: "center", padding: "8px 0", borderTop: "1px solid #2A2A3E" }}>
                    <div style={{ flex: "1 1 140px" }}><b>{s.full_name ? s.full_name + " " : ""}@{s.username}</b><div style={{ fontSize: 12, color: "#55557A" }}>{s.campus_name}</div></div>
                    <input placeholder="Class (e.g. O Level A)" value={cls[s.member_id] || ""} onChange={e => setCls(c => ({ ...c, [s.member_id]: e.target.value }))} style={{ ...SCH.input, width: 150 }} />
                    <button style={SCH.btn("#22C55E")} onClick={() => act({ action: "approve", member_id: s.member_id, class_name: cls[s.member_id] || "" }, "Student approved.")}>Approve</button>
                    <button style={SCH.btn("#7F1D1D")} onClick={() => act({ action: "remove", member_id: s.member_id }, "Request removed.")}>Reject</button>
                  </div>
                ))}
              </div>
            )}

            <div style={SCH.card}>
              <div style={SCH.head}>Students ({active.length})</div>
              {active.length === 0 && (
                <div style={{ color: "#55557A", fontSize: 13 }}>
                  {data.role === "teacher" && !data.class_name ? "No class is assigned to you yet. Ask the principal or campus head to assign one." : "No students yet. Share a join code or link below so students can join."}
                </div>
              )}
              {active.map(s => (
                <div key={s.member_id} onClick={() => openDetail(s)} style={{ padding: "10px 0", borderTop: "1px solid #2A2A3E", cursor: "pointer" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", gap: 8 }}>
                    <b>{s.full_name ? s.full_name + " " : ""}<span style={{ fontWeight: s.full_name ? 400 : 700, color: s.full_name ? "#8888AA" : "inherit" }}>@{s.username}</span></b>
                    <span style={{ fontSize: 12, color: "#8888AA" }}>{s.class_name || "No class"}{data.campuses.length > 1 ? " · " + s.campus_name : ""}</span>
                  </div>
                  <div style={{ fontSize: 12, color: "#A0A0C0", marginTop: 4 }}>
                    {s.xp} XP · {s.solved} solved · {s.quizzes} quizzes{s.avg !== null ? ` (avg ${s.avg}%)` : ""} · {s.week_questions} questions this week · last active {s.last_active || "never"}
                  </div>
                  {manage && (
                    <div style={{ marginTop: 6 }} onClick={e => e.stopPropagation()}>
                      <button style={{ ...SCH.btn("#3A3A55"), padding: "4px 10px", fontSize: 12 }}
                        onClick={() => { const v = window.prompt("Class name for @" + s.username, s.class_name || ""); if (v !== null) act({ action: "set_class", member_id: s.member_id, class_name: v }, "Class updated."); }}>Set class</button>{" "}
                      <button style={{ ...SCH.btn("#7F1D1D"), padding: "4px 10px", fontSize: 12 }}
                        onClick={() => { if (window.confirm("Remove @" + s.username + " from the school?")) act({ action: "remove", member_id: s.member_id }, "Student removed."); }}>Remove</button>
                    </div>
                  )}
                </div>
              ))}
            </div>

            {manage && (
              <div style={SCH.card}>
                <div style={SCH.head}>Join codes and links</div>
                {data.campuses.map(c => (
                  <div key={c.id} style={{ padding: "8px 0", borderTop: "1px solid #2A2A3E" }}>
                    <div><b>{c.name}</b> · code <b style={{ color: "#93C5FD" }}>{c.code}</b></div>
                    <div style={{ fontSize: 12, color: "#8888AA" }}>{[c.area, c.city].filter(Boolean).join(", ")}{c.student_count ? " · about " + c.student_count + " students" : ""}</div>
                    <div style={{ fontSize: 12, color: "#55557A", wordBreak: "break-all", margin: "4px 0 6px" }}>{origin}/join/{c.code}</div>
                    <button style={{ ...SCH.btn("#3A3A55"), padding: "4px 10px", fontSize: 12 }} onClick={() => copy(origin + "/join/" + c.code)}>Copy link</button>{" "}
                    <button style={{ ...SCH.btn("#3A3A55"), padding: "4px 10px", fontSize: 12 }} onClick={() => copy(c.code)}>Copy code</button>
                  </div>
                ))}
                {data.role === "owner" && (
                  <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginTop: 12 }}>
                    <input placeholder="New campus name" value={newCampus.name} onChange={e => setNewCampus(n => ({ ...n, name: e.target.value }))} style={{ ...SCH.input, flex: "1 1 150px" }} />
                    <input placeholder="City" value={newCampus.city} onChange={e => setNewCampus(n => ({ ...n, city: e.target.value }))} style={{ ...SCH.input, width: 110 }} />
                    <input placeholder="Area" value={newCampus.area} onChange={e => setNewCampus(n => ({ ...n, area: e.target.value }))} style={{ ...SCH.input, width: 110 }} />
                    <input placeholder="Students" inputMode="numeric" value={newCampus.student_count} onChange={e => setNewCampus(n => ({ ...n, student_count: e.target.value }))} style={{ ...SCH.input, width: 90 }} />
                    <button style={SCH.btn("#8B5CF6")} onClick={async () => { if (await act({ action: "add_campus", ...newCampus }, "Campus added.")) setNewCampus({ name: "", city: "", area: "", student_count: "" }); }}>Add campus</button>
                  </div>
                )}
              </div>
            )}

            {manage && (
              <div style={SCH.card}>
                <div style={SCH.head}>Add a teacher or campus head</div>
                <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                  <input placeholder="Their username" value={staff.username} onChange={e => setStaff(s => ({ ...s, username: e.target.value }))} style={{ ...SCH.input, flex: "1 1 140px" }} />
                  {data.role === "owner" && (
                    <select value={staff.role} onChange={e => setStaff(s => ({ ...s, role: e.target.value }))} style={SCH.input}>
                      <option value="teacher">Teacher</option>
                      <option value="campus_head">Campus head</option>
                    </select>
                  )}
                  {data.role === "owner" && (
                    <select value={staff.campus_id} onChange={e => setStaff(s => ({ ...s, campus_id: e.target.value }))} style={SCH.input}>
                      <option value="">Campus…</option>
                      {data.campuses.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                    </select>
                  )}
                  <input placeholder="Class (teachers)" value={staff.class_name} onChange={e => setStaff(s => ({ ...s, class_name: e.target.value }))} style={{ ...SCH.input, width: 130 }} />
                  <button style={SCH.btn()} onClick={async () => { if (await act({ action: "add_staff", ...staff }, "Staff member added.")) setStaff({ username: "", role: "teacher", campus_id: "", class_name: "" }); }}>Add</button>
                </div>
                <div style={{ fontSize: 11, color: "#55557A", marginTop: 8 }}>The person must already have an account.</div>
              </div>
            )}
          </div>
        )}
      </div>

      {detail && (
        <div onClick={() => setDetail(null)} style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.75)", zIndex: 500, display: "flex", alignItems: "center", justifyContent: "center", padding: 16 }}>
          <div onClick={e => e.stopPropagation()} style={{ ...SCH.card, maxWidth: 520, width: "100%", maxHeight: "85vh", overflowY: "auto", marginBottom: 0 }}>
            <div style={{ display: "flex", justifyContent: "space-between" }}>
              <b style={{ fontSize: 17 }}>@{detail.username}</b>
              <button onClick={() => setDetail(null)} style={{ background: "none", border: "none", color: "#8888AA", fontSize: 20, cursor: "pointer" }}>×</button>
            </div>
            <div style={{ fontSize: 13, color: "#A0A0C0", margin: "6px 0 12px" }}>
              {detail.xp} XP · Easy {detail.totalSolved.Easy || 0} · Medium {detail.totalSolved.Medium || 0} · Hard {detail.totalSolved.Hard || 0}
            </div>
            <div style={SCH.head}>Recent quizzes</div>
            {detail.attempts.length === 0 && <div style={{ color: "#55557A", fontSize: 13 }}>No quizzes yet.</div>}
            {detail.attempts.map((a, i) => (
              <div key={i} style={{ display: "flex", justifyContent: "space-between", gap: 8, fontSize: 13, padding: "6px 0", borderTop: "1px solid #2A2A3E" }}>
                <span>{String(a.created_at).slice(0, 10)} · {a.topic || a.chapter || a.book || "Quiz"}</span>
                <b>{a.score == null ? "—" : `${a.score}/${a.total}`}</b>
              </div>
            ))}
            <div style={{ ...SCH.head, marginTop: 14 }}>Questions per day (last 14 days)</div>
            {detail.usage.length === 0 && <div style={{ color: "#55557A", fontSize: 13 }}>No activity yet.</div>}
            {detail.usage.map((u, i) => (
              <div key={i} style={{ display: "flex", justifyContent: "space-between", fontSize: 13, padding: "4px 0" }}>
                <span>{u.day}</span><b>{u.questions}</b>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function JoinSchool({ onBack }) {
  const [code, setCode] = useState(() => localStorage.getItem("nsm_join_code") || "");
  const [me, setMe] = useState(undefined);
  const [consent, setConsent] = useState(false);
  const [fullName, setFullName] = useState("");
  const [klass, setKlass] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [msg, setMsg] = useState("");

  const load = useCallback(async () => {
    try { const r = await schoolApi({ action: "me" }); setMe(r.member); }
    catch (e) { setErr(e.message || "Could not load."); setMe(null); }
  }, []);
  useEffect(() => { load(); }, [load]);

  async function submit() {
    if (busy) return;
    setBusy(true); setErr(""); setMsg("");
    try {
      await schoolApi({ action: "join", code, consent, full_name: fullName, class_name: klass });
      localStorage.removeItem("nsm_join_code");
      setMsg("Request sent. Your school will approve you soon.");
      await load();
    } catch (e) { setErr(e.message || "Could not join."); }
    setBusy(false);
  }
  async function leave() {
    if (!window.confirm("Leave this school? It will no longer see your progress.")) return;
    try { await schoolApi({ action: "leave" }); setMsg("You left the school."); await load(); }
    catch (e) { setErr(e.message || "Could not leave."); }
  }

  return (
    <div style={SCH.page}>
      <div style={{ ...SCH.wrap, maxWidth: 460 }}>
        <button onClick={onBack} style={{ background: "none", border: "none", color: "#55557A", cursor: "pointer", fontSize: 14, padding: 0, marginBottom: 16 }}>← Home</button>
        <h1 style={{ fontSize: 24, margin: "0 0 14px" }}>🏫 My school</h1>
        {err && <div style={SCH.err}>{err}</div>}
        {msg && <div style={SCH.ok}>{msg}</div>}
        {me === undefined && <div style={{ color: "#8888AA" }}>Loading…</div>}
        {me && (
          <div style={SCH.card}>
            <div style={{ fontWeight: 800, fontSize: 17 }}>{me.school_name}</div>
            <div style={{ color: "#A0A0C0", fontSize: 13, margin: "4px 0 10px" }}>{me.campus_name}{me.class_name ? " · " + me.class_name : ""}</div>
            <div style={{ fontSize: 14, marginBottom: 12 }}>
              {me.status === "pending" ? "⏳ Waiting for the school to approve your request." : "✅ You are a member of this school."}
            </div>
            {me.role === "student" && <button style={SCH.btn("#7F1D1D")} onClick={leave}>Leave school</button>}
          </div>
        )}
        {me === null && (
          <div style={SCH.card}>
            <div style={SCH.head}>Enter your school code</div>
            <input value={code} onChange={e => setCode(e.target.value.toUpperCase())} placeholder="e.g. ABC-4K9Q" style={{ ...SCH.input, width: "100%", marginBottom: 12 }} />
            <input value={fullName} onChange={e => setFullName(e.target.value)} placeholder="Your full name" style={{ ...SCH.input, width: "100%", marginBottom: 10 }} />
            <input value={klass} onChange={e => setKlass(e.target.value)} placeholder="Your class (e.g. O Level Year 10)" style={{ ...SCH.input, width: "100%", marginBottom: 12 }} />
            <label style={{ display: "flex", gap: 8, fontSize: 13, color: "#A0A0C0", lineHeight: 1.45, marginBottom: 14, cursor: "pointer" }}>
              <input type="checkbox" checked={consent} onChange={e => setConsent(e.target.checked)} style={{ marginTop: 3 }} />
              <span>I understand that my school (principal, campus head and my class teacher) will be able to see my progress, XP and quiz results.</span>
            </label>
            <button style={{ ...SCH.btn(), width: "100%", padding: 12, opacity: busy || !consent || !code ? 0.5 : 1 }} disabled={busy || !consent || !code} onClick={submit}>
              {busy ? "…" : "Send join request"}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}


function useMySchool() {
  const [m, setM] = useState(null);
  useEffect(() => {
    let on = true;
    schoolApi({ action: "me" }).then(r => { if (on) setM(r.member || null); }).catch(() => {});
    return () => { on = false; };
  }, []);
  return m;
}

function AppInner() {
  const [username, setUsername] = useState(null);
  const [userId, setUserId]     = useState(null);
  const [profile, setProfile]   = useState(null);
  const [authReady, setAuthReady] = useState(false);
  const [progress, setProgress] = useState(null);
  const [view, setView]         = useState("home");
  const [paid, setPaid]         = useState(false);
  const manualSync = useCallback(async () => {
    const r = await syncPlan();
    if (r && r.plan) setProfile(p => (p ? { ...p, plan: r.plan, bonus_hints: r.bonus_hints || 0 } : p));
    return r;
  }, []);
  const [bookKey, setBookKey]   = useState(null);
  const [chapter, setChapter]   = useState(null);
  const [section, setSection]   = useState(null);
  const [difficulty, setDiff]   = useState("Medium");
  const [question, setQuestion] = useState(null);
  const [loading, setLoading]   = useState(false);
  const [currentStep, setStep]  = useState(0);
  const [input, setInput]       = useState("");
  const [results, setResults]   = useState([]);
  const [checking, setChecking] = useState(false);
  const [showSol, setShowSol]   = useState(false);
  const [hintText, setHintText] = useState(null);
  const [showHint, setShowHint] = useState(false);
  const [xpToast, setXpToast]   = useState(null);
  const inputRef = useRef(null);
  const [showReview, setShowReview] = useState(false);
  const [showTeacher, setShowTeacher] = useState(false);
  const [liveClass, setLiveClass] = useState(null);
  const [schoolMember, setSchoolMember] = useState(null);

  useEffect(() => {
    const m = window.location.pathname.match(/^\/join\/([A-Za-z0-9-]{4,30})\/?$/);
    if (m) { localStorage.setItem("nsm_join_code", m[1].toUpperCase()); window.history.replaceState({}, "", "/"); }
    if (new URLSearchParams(window.location.search).get("school_paid")) { window.history.replaceState({}, "", "/"); setView("school"); }
  }, []);

  useEffect(() => {
    if (!userId) { setSchoolMember(null); return; }
    schoolApi({ action: "setup" }).then(r => {
      setSchoolMember(r.member || null);
      if (r.notice) alert(r.notice);
      if (r.created) setView("school");
    }).catch(() => {});
    if (localStorage.getItem("nsm_join_code")) setView("join");
  }, [userId]);

  const schoolBenefit = !!(schoolMember && schoolMember.status === "active" && schoolMember.role === "student" && ["trial", "small", "medium", "large"].includes(schoolMember.school_plan));
  const realPlan = profile && profile.plan ? profile.plan : "free";
  const uiPlan = schoolBenefit && (PLAN_ORDER[realPlan] || 0) < PLAN_ORDER.plus ? "plus" : realPlan;
  CURRENT_PLAN = uiPlan;

  const clearUser = useCallback(() => {
    setUserId(null); setUsername(null); setProfile(null); setProgress(null);
  }, []);

  const refreshSession = useCallback(async () => {
    if (!supabase) { setAuthReady(true); return; }
    const { data } = await supabase.auth.getSession();
    const session = data ? data.session : null;
    if (!session) { clearUser(); setAuthReady(true); return; }
    try {
      const prof = await loadProfile(session.user.id);
      setUserId(session.user.id);
      setUsername(prof.username || (session.user.email || "student").split("@")[0]);
      setProfile({ role: prof.role, plan: prof.plan, bonus_hints: prof.bonus_hints || 0 });
      setProgress(normalizeProgress(prof.progress));
    } catch (e) {
      console.error("Profile load failed:", e);
      alert("Could not load your profile. Please refresh the page and try again.");
    }
    setAuthReady(true);
  }, [clearUser]);

  useEffect(() => {
    const open = () => setView("pricing");
    window.addEventListener("nsm-open-pricing", open);
    return () => window.removeEventListener("nsm-open-pricing", open);
  }, []);

  useEffect(() => {
    if (!/checkout=success/.test(window.location.search)) return undefined;
    window.history.replaceState({}, "", "/");
    setPaid(true); setView("pricing");
    let n = 0;
    const iv = setInterval(async () => {
      const r = await syncPlan();
      if (r && r.plan) setProfile(p => (p ? { ...p, plan: r.plan, bonus_hints: r.bonus_hints || 0 } : p));
      n += 1;
      if (n >= 12 || (r && r.plan && r.plan !== "free")) clearInterval(iv);
    }, 2500);
    return () => clearInterval(iv);
  }, []);

  useEffect(() => {
    if (!userId) return;
    syncPlan().then(r => {
      if (r && r.plan) setProfile(p => (p ? { ...p, plan: r.plan, bonus_hints: r.bonus_hints || 0 } : p));
    });
  }, [userId]);

  useEffect(() => {
    refreshSession();
    if (!supabase) return undefined;
    const { data } = supabase.auth.onAuthStateChange((event) => {
      if (event === "SIGNED_OUT") clearUser();
    });
    return () => data.subscription.unsubscribe();
  }, [refreshSession, clearUser]);

  const updateProgress = useCallback((updater) => {
    setProgress(prev => {
      const next = updater(prev);
      saveProgressRemote(userId, next);
      return next;
    });
  }, [userId]);

  async function handleLogout() {
    if (supabase) await supabase.auth.signOut();
    clearUser();
    setView("home");
  }

  const book = bookKey ? BOOKS[bookKey] : null;
  const allDone = question && currentStep >= question.steps.length;

  async function fetchQuestion(sec, ch, bk, diff) {
    if (loading) return;
    setLoading(true);
    try {
      const memKey = `${bk}-${sec.id}-${diff}`;
      const q = await callAI(makeQPrompt(BOOKS[bk].label, ch.title, sec.title, diff) + makeExtraRules(getRecent(memKey)), "question");
      if (!q || !Array.isArray(q.steps) || q.steps.length === 0) {
        throw new Error("The question came back in an invalid format. Please try again.");
      }
      saveRecent(memKey, q.question);
      setStep(0); setInput(""); setResults([]);
      setHintText(null); setShowHint(false); setShowSol(false); setShowReview(false); setShowTeacher(false);
      setQuestion(q); setView("question");
    } catch (e) {
      if (e && e.code === "limit") {
        window.dispatchEvent(new CustomEvent("nsm-limit", { detail: e.message }));
      } else {
        alert((e && e.message) || "Could not generate a question. Please try again.");
      }
    }
    setLoading(false);
  }

  async function checkStep() {
    if (!input.trim() || checking) return;
    setChecking(true); setShowHint(false);
    try {
      const step = question.steps[currentStep];
      const r = await callAI(makeCheckPrompt(step.task, step.answer, input));
      const newRes = [...results, { ...r, studentAnswer: input }];
      setResults(newRes);
      if (r.correct) {
        if (currentStep + 1 >= question.steps.length) {
          const gain = XP_MAP[difficulty];
          updateProgress(p => ({
            ...p, xp: p.xp + gain,
            totalSolved: { ...p.totalSolved, [difficulty]: (p.totalSolved[difficulty]||0)+1 },
            chapterProgress: {
              ...p.chapterProgress,
              [`${bookKey}-${chapter.id}`]: {
                ...(p.chapterProgress[`${bookKey}-${chapter.id}`]||{}),
                [difficulty]: ((p.chapterProgress[`${bookKey}-${chapter.id}`]||{})[difficulty]||0)+1
              }
            }
          }));
          setXpToast({ amount: gain, diff: difficulty });
        }
        setStep(c => c+1); setInput("");
        setTimeout(() => inputRef.current?.focus(), 80);
      } else { setHintText(r.hint); }
    } catch (e) { alert((e && e.message) || "Could not check your answer. Please try again."); }
    setChecking(false);
  }

  async function useHint() {
    const freeLeft = HINT_FREE - (progress.hintsUsedToday||0);
    if (freeLeft <= 0) {
      if (profile && profile.bonus_hints > 0 && supabase) {
        const { data: bh, error: bhErr } = await supabase.rpc("use_bonus_hint");
        if (bhErr || !bh || !bh.ok) { alert("Could not use a bonus hint. Please try again."); return; }
        setProfile(p => ({ ...p, bonus_hints: bh.left }));
      } else {
        if (progress.xp < HINT_COST) { alert("Not enough XP! Need 15 XP for a hint."); return; }
        updateProgress(p => ({ ...p, xp: p.xp - HINT_COST, hintsUsedToday: p.hintsUsedToday+1 }));
      }
    } else {
      updateProgress(p => ({ ...p, hintsUsedToday: p.hintsUsedToday+1 }));
    }
    setHintText(hintText || question?.steps[currentStep]?.hint || "Think about the method carefully.");
    setShowHint(true);
  }

  if (!authReady) {
    return <div style={{minHeight:"100vh",background:"#0E0E1C",color:"#8888AA",display:"flex",alignItems:"center",justifyContent:"center",fontFamily:"system-ui"}}>Loading…</div>;
  }
  if (!supabase) {
    return <div style={{minHeight:"100vh",background:"#0E0E1C",color:"#EF4444",display:"flex",alignItems:"center",justifyContent:"center",padding:24,textAlign:"center",fontFamily:"system-ui"}}>Supabase setup is missing. Set REACT_APP_SUPABASE_URL and REACT_APP_SUPABASE_PUBLISHABLE_KEY in Vercel, then redeploy.</div>;
  }
  if (!username || !progress) return <LoggedOutHome onAuthed={refreshSession} />;
  if (view === "stats") return <StatsScreen progress={progress} username={username} plan={profile ? profile.plan : "free"} onBack={()=>setView("home")} onLogout={handleLogout} />;
  if (view === "school") return <SchoolDashboard onBack={()=>setView("home")} />;
  if (view === "join") return <JoinSchool onBack={()=>{ setView("home"); schoolApi({ action: "me" }).then(r => setSchoolMember(r.member || null)).catch(() => {}); }} />;

  if (view === "live") return <LiveDashboard username={username} onBack={()=>setView("home")} onOpen={(id, mode)=>{ setLiveClass({ id, mode }); setView("classroom"); }} />;
  if (view === "classroom" && liveClass) return <ClassroomScreen classId={liveClass.id} mode={liveClass.mode} onExit={()=>{ setLiveClass(null); setView("live"); }} />;

  if (view === "quiz") return <QuizScreen plan={uiPlan} onBack={()=>setView("home")} onXp={(xp)=>updateProgress(p=>({...p, xp:p.xp+xp}))} />;

  if (view === "pricing") return <PricingScreen plan={profile ? profile.plan : "free"} bonusHints={profile ? profile.bonus_hints : 0} paid={paid} onSync={manualSync} onBack={()=>{setPaid(false);setView("home");}} />;

  const S = { fontFamily:"system-ui,-apple-system,sans-serif", minHeight:"100vh", background:"#0E0E1C", color:"#E8E8F5" };

  if (view === "home") return (
    <div style={S}>
      {xpToast && <XPToast amount={xpToast.amount} diff={xpToast.diff} onDone={()=>setXpToast(null)}/>}
      <div style={{maxWidth:680,margin:"0 auto",padding:"32px 20px"}}>
        <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:24}}>
          <div>
            <div style={{fontSize:10,letterSpacing:4,color:"#55557A",textTransform:"uppercase",marginBottom:6}}>NSM 8th Ed.</div>
            <h1 style={{fontSize:26,fontWeight:900,margin:0,letterSpacing:-1}}>Cambridge O Level</h1>
          </div>
          <div style={{display:"flex",gap:8,alignItems:"center",flexWrap:"wrap",justifyContent:"flex-end"}}>
            <button onClick={()=>setView("quiz")}
              style={{background:"#1C1C2E",border:"1px solid #3B82F6",borderRadius:12,padding:"8px 14px",cursor:"pointer",color:"#E8E8F5",fontSize:13,fontWeight:700}}>
              🧠 AI Quiz
            </button>
            <button onClick={()=>setView(schoolMember && schoolMember.status === "active" && schoolMember.role !== "student" ? "school" : "join")}
              style={{background:"#1C1C2E",border:"1px solid #22C55E",borderRadius:12,padding:"8px 14px",cursor:"pointer",color:"#E8E8F5",fontSize:13,fontWeight:700}}>
              🏫 {schoolMember ? (schoolMember.role === "student" ? "My school" : "School") : "Join school"}
            </button>
            {(!profile || profile.plan === "free" || profile.plan === "pro") && (
              <button onClick={()=>setView("pricing")}
                style={{background:"#3B82F6",border:"none",borderRadius:12,padding:"8px 14px",cursor:"pointer",color:"#fff",fontSize:13,fontWeight:700}}>
                ⭐ Upgrade
              </button>
            )}
            {profile && (profile.plan === "plus" || profile.plan === "live") && (
              <button onClick={()=>setView("pricing")}
                style={{background:"#1C1C2E",border:"1px solid #A855F7",borderRadius:12,padding:"8px 14px",cursor:"pointer",color:"#D8B4FE",fontSize:13,fontWeight:700}}>
                ⭐ {PLAN_NAMES[profile.plan]}
              </button>
            )}
            <button onClick={()=>setView("stats")}
              style={{background:"#1C1C2E",border:"1px solid #2E2E45",borderRadius:12,padding:"8px 14px",cursor:"pointer",color:"#E8E8F5",fontSize:13,fontWeight:600}}>
              @{username} 📊
            </button>
          </div>
        </div>

        <div style={{background:"#1C1C2E",borderRadius:16,padding:"14px 18px",marginBottom:18,border:"1px solid #2E2E45",display:"flex",alignItems:"center",gap:14}}>
          <XPBar xp={progress.xp}/>
          <div style={{display:"flex",gap:4,flexShrink:0}}>
            {[0,1,2].map(i=>(
              <span key={i} style={{fontSize:16,opacity:i<HINT_FREE-(progress.hintsUsedToday||0)?1:0.2}}>💡</span>
            ))}
          </div>
        </div>

        <AdBanner />

        <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:12}}>
          {Object.entries(BOOKS).map(([k,b]) => {
            const solved = b.chapters.reduce((s,ch) => {
              const cp = progress.chapterProgress[`${k}-${ch.id}`]||{};
              return s+(cp.Easy||0)+(cp.Medium||0)+(cp.Hard||0);
            }, 0);
            return (
              <button key={k} onClick={()=>{setBookKey(k);setView("chapters");}}
                style={{background:"#1C1C2E",border:"2px solid #2E2E45",borderRadius:18,padding:"20px 18px",cursor:"pointer",textAlign:"left",color:"#E8E8F5",transition:"border-color 0.2s"}}
                onMouseEnter={e=>e.currentTarget.style.borderColor=b.color}
                onMouseLeave={e=>e.currentTarget.style.borderColor="#2E2E45"}>
                <div style={{fontSize:28,fontWeight:900,color:b.color,letterSpacing:-1}}>{k}</div>
                <div style={{fontSize:14,fontWeight:700,marginTop:4}}>{b.label}</div>
                <div style={{fontSize:12,color:"#55557A",marginTop:2}}>{b.subtitle}</div>
                <div style={{marginTop:10,fontSize:12,color:"#55557A"}}>{b.chapters.length} chapters · <span style={{color:b.color,fontWeight:700}}>{solved} solved</span></div>
              </button>
            );
          })}
        </div>
      </div>
      <style>{`@keyframes slideIn{from{transform:translateX(60px);opacity:0}to{transform:translateX(0);opacity:1}}`}</style>
    </div>
  );

  if (view === "chapters") return (
    <div style={S}>
      <div style={{maxWidth:740,margin:"0 auto",padding:"22px 20px"}}>
        <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:24}}>
          <button onClick={()=>setView("home")} style={{background:"none",border:"none",color:"#55557A",cursor:"pointer",fontSize:14,padding:0}}>← Books</button>
          <div style={{fontSize:13,color:"#818CF8",fontWeight:700}}>{progress.xp} XP</div>
        </div>
        <div style={{marginBottom:24}}>
          <div style={{fontSize:11,letterSpacing:4,color:book.color,textTransform:"uppercase",marginBottom:6}}>{bookKey} · {book.subtitle}</div>
          <h2 style={{fontSize:22,fontWeight:900,margin:"0 0 18px"}}>{book.label}</h2>
          <DiffPicker val={difficulty} onChange={setDiff}/>
        </div>
        <AdBanner/>
        {book.chapters.map(ch => {
          const chKey=`${bookKey}-${ch.id}`;
          const cp=progress.chapterProgress[chKey]||{};
          return (
            <div key={ch.id} style={{background:"#1C1C2E",borderRadius:14,padding:"14px 16px",marginBottom:10,border:"1px solid #2E2E45"}}>
              <div style={{display:"flex",alignItems:"center",gap:10,marginBottom:10}}>
                <ChapterRing chKey={chKey} progress={progress} color={book.color}/>
                <div style={{flex:1}}>
                  <div style={{fontWeight:700,fontSize:14}}>
                    <span style={{color:book.color,marginRight:6,fontSize:12}}>Ch {ch.id}</span>{ch.title}
                  </div>
                  <div style={{display:"flex",gap:10,marginTop:3}}>
                    {["Easy","Medium","Hard"].map(d=>(
                      <span key={d} style={{fontSize:11,color:DC[d],opacity:0.8}}>{cp[d]||0} {d[0]}</span>
                    ))}
                  </div>
                </div>
              </div>
              <div style={{display:"flex",flexWrap:"wrap",gap:7}}>
                {ch.sections.map(sec=>(
                  <button key={sec.id}
                    onClick={()=>{setChapter(ch);setSection(sec);fetchQuestion(sec,ch,bookKey,difficulty);}}
                    style={{background:"transparent",border:"1.5px solid #3A3A55",borderRadius:20,padding:"5px 12px",fontSize:12,color:"#A0A0C0",cursor:"pointer",transition:"all 0.15s"}}
                    onMouseEnter={e=>{e.currentTarget.style.borderColor=book.color;e.currentTarget.style.color="#fff";e.currentTarget.style.background=`${book.color}20`;}}
                    onMouseLeave={e=>{e.currentTarget.style.borderColor="#3A3A55";e.currentTarget.style.color="#A0A0C0";e.currentTarget.style.background="transparent";}}>
                    <span style={{color:"#444",marginRight:4,fontSize:10}}>{sec.id}</span>{sec.title}
                  </button>
                ))}
              </div>
            </div>
          );
        })}
      </div>
      {loading && (
        <div style={{position:"fixed",inset:0,background:"#0E0E1Cee",display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",gap:16,zIndex:99}}>
          <div style={{width:44,height:44,border:`4px solid ${book.color}33`,borderTop:`4px solid ${book.color}`,borderRadius:"50%",animation:"spin 0.8s linear infinite"}}/>
          <div style={{color:"#55557A",fontSize:14}}>Generating {difficulty} question…</div>
          <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
        </div>
      )}
    </div>
  );

  if (view === "question" && question) {
    const step = !allDone ? question.steps[currentStep] : null;
    const attempts = groupAttempts(question, results);
    const curAtt = attempts[currentStep] || [];
    const lastAtt = curAtt[curAtt.length - 1];
    const freeLeft = HINT_FREE - (progress.hintsUsedToday||0);
    return (
      <div style={{...S,paddingBottom:160}}>
        {xpToast && <XPToast amount={xpToast.amount} diff={xpToast.diff} onDone={()=>setXpToast(null)}/>}
        <div style={{maxWidth:720,margin:"0 auto",padding:"18px 20px"}}>
          <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:18}}>
            <button onClick={()=>setView("chapters")} style={{background:"none",border:"none",color:"#55557A",cursor:"pointer",fontSize:14,padding:0}}>← Chapters</button>
            <div style={{display:"flex",gap:8,alignItems:"center"}}>
              <span style={{background:DB[difficulty],border:`1.5px solid ${DC[difficulty]}`,borderRadius:20,padding:"4px 10px",fontSize:12,color:DC[difficulty],fontWeight:700}}>
                {difficulty} · +{XP_MAP[difficulty]}XP
              </span>
              <span style={{fontSize:12,color:"#818CF8",fontWeight:700}}>{progress.xp}XP</span>
            </div>
          </div>

          <div style={{fontSize:12,color:"#44445A",marginBottom:14}}>{bookKey} › Ch{chapter.id} · §{section.id} · {section.title}</div>

          <div style={{background:"#1C1C2E",borderRadius:16,padding:"18px",marginBottom:16,border:`1px solid ${book.color}40`}}>
            <div style={{fontSize:10,letterSpacing:3,color:book.color,textTransform:"uppercase",marginBottom:10}}>Question</div>
            <div style={{fontSize:16,lineHeight:1.8,whiteSpace:"pre-wrap"}}>{question.question}</div>
            {question.hasParts && question.parts?.map((p,i)=>(
              <div key={i} style={{fontSize:15,color:"#C8C8E5",marginTop:8,paddingLeft:6,lineHeight:1.6}}>{p}</div>
            ))}
          </div>

          {question.steps.slice(0, currentStep).map((st, i) => {
            const a = attempts[i] || [];
            const last = a[a.length - 1];
            if (!last || !last.correct) return null;
            return (
              <div key={i} style={{background:"#0A2318",border:"1px solid #1B5C35",borderRadius:11,padding:"10px 14px",marginBottom:8,display:"flex",justifyContent:"space-between",alignItems:"center"}}>
                <div>
                  <div style={{fontSize:11,color:"#4ADE80",marginBottom:2}}>✓ {st.label}</div>
                  <div style={{color:"#86EFAC",fontSize:13}}>{st.task}</div>
                </div>
                <div style={{color:"#4ADE80",fontWeight:700,fontSize:14}}>{last.studentAnswer}</div>
              </div>
            );
          })}

          {!allDone && step && (
            <div style={{background:"#1E1E35",border:"2px solid #4040AA",borderRadius:14,padding:"16px 18px",marginBottom:12}}>
              <div style={{fontSize:11,color:"#8888CC",marginBottom:6}}>{step.label} · Step {currentStep+1}/{question.steps.length}</div>
              <div style={{fontSize:15,color:"#C8C8E8",marginBottom:14,lineHeight:1.65}}>{step.task}</div>
              {lastAtt&&!lastAtt.correct&&(
                <div style={{background:"#2E0A0A",border:"1px solid #7F1D1D",borderRadius:10,padding:"9px 12px",marginBottom:12}}>
                  <div style={{color:"#FCA5A5",fontSize:13,fontWeight:700}}>❌ {lastAtt.errorMessage}</div>
                </div>
              )}
              <div style={{display:"flex",gap:10}}>
                <input ref={inputRef} value={input} onChange={e=>setInput(e.target.value)}
                  onKeyDown={e=>e.key==="Enter"&&checkStep()}
                  placeholder="Type your answer…"
                  style={{flex:1,background:"#12121F",border:"1px solid #3A3A55",borderRadius:10,padding:"11px 14px",color:"#E8E8F5",fontSize:15,outline:"none"}}/>
                <button onClick={checkStep} disabled={checking||!input.trim()}
                  style={{background:book.color,border:"none",borderRadius:10,padding:"11px 20px",color:"#fff",fontWeight:800,fontSize:15,cursor:checking?"not-allowed":"pointer",opacity:checking||!input.trim()?0.5:1,minWidth:72}}>
                  {checking?"…":"Check"}
                </button>
              </div>
              <div style={{display:"flex",justifyContent:"space-between",marginTop:10}}>
                <button onClick={()=>setShowSol(!showSol)} style={{background:"none",border:"none",color:"#44445A",fontSize:12,cursor:"pointer",padding:0}}>
                  {showSol?"Hide solution":"Show full solution"}
                </button>
                <button onClick={useHint} style={{background:"none",border:"none",color:freeLeft>0?"#F59E0B":"#EF4444",fontSize:12,cursor:"pointer",padding:0,fontWeight:600}}>
                  💡 {freeLeft>0?`Hint (${freeLeft} free)`:(profile && profile.bonus_hints>0 ? `Hint (${profile.bonus_hints} bonus left)` : `Hint (−${HINT_COST} XP)`)}
                </button>
              </div>
            </div>
          )}

          {showSol&&(
            <div style={{background:"#1E1800",border:"1px solid #7A5A00",borderRadius:12,padding:"14px 16px",marginBottom:14}}>
              <div style={{color:"#FCD34D",fontSize:12,fontWeight:700,marginBottom:8}}>📖 Full Solution</div>
              <div style={{color:"#FEF3C7",fontSize:14,lineHeight:1.75,whiteSpace:"pre-wrap"}}>{question.fullSolution}</div>
            </div>
          )}

          {allDone&&(
            <div style={{background:"#0A2318",border:"1px solid #1B5C35",borderRadius:18,padding:"26px",textAlign:"center",marginTop:12}}>
              <div style={{fontSize:36,marginBottom:8}}>🎉</div>
              <div style={{fontSize:20,fontWeight:900,color:"#4ADE80",marginBottom:6}}>Complete!</div>
              <div style={{color:"#F59E0B",fontWeight:700,fontSize:18,marginBottom:20}}>+{XP_MAP[difficulty]} XP earned!</div>
              <button onClick={()=>fetchQuestion(section,chapter,bookKey,difficulty)}
                style={{background:book.color,border:"none",borderRadius:12,padding:"12px 26px",color:"#fff",fontWeight:800,fontSize:15,cursor:"pointer",marginRight:10}}>
                New Question
              </button>
              <button onClick={()=>setView("chapters")}
                style={{background:"#1C1C2E",border:"1px solid #2E2E45",borderRadius:12,padding:"12px 18px",color:"#8888AA",fontWeight:600,fontSize:14,cursor:"pointer"}}>
                Change Section
              </button>
            </div>
          )}
          <AdBanner/>
        </div>

        <button onClick={()=>setShowTeacher(true)}
          style={{position:"fixed",left:16,bottom:68,zIndex:150,background:"#1C1C2E",border:"1.5px solid #A855F7",borderRadius:12,padding:"10px 14px",color:"#D8B4FE",fontWeight:700,fontSize:13,cursor:"pointer"}}>
          🎓 AI Teacher
        </button>
        <button onClick={()=>setShowReview(true)}
          style={{position:"fixed",left:16,bottom:16,zIndex:150,background:"#1C1C2E",border:"1.5px solid #3B82F6",borderRadius:12,padding:"10px 14px",color:"#93C5FD",fontWeight:700,fontSize:13,cursor:"pointer"}}>
          📋 Show right steps
        </button>
        {showTeacher && <TeacherPanel question={question} plan={uiPlan} onClose={()=>setShowTeacher(false)} />}
        {showReview && <ReviewPanel question={question} attempts={attempts} onClose={()=>setShowReview(false)} />}
        {loading && (
          <div style={{position:"fixed",inset:0,background:"#0E0E1Cee",display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",gap:16,zIndex:300}}>
            <div style={{width:44,height:44,border:`4px solid ${book.color}33`,borderTop:`4px solid ${book.color}`,borderRadius:"50%",animation:"spin 0.8s linear infinite"}}/>
            <div style={{color:"#8888AA",fontSize:14}}>Generating {difficulty} question…</div>
          </div>
        )}
        {showHint&&hintText&&(
          <div style={{position:"fixed",bottom:24,right:24,maxWidth:280,background:"#1E1A2E",border:"2px solid #F59E0B",borderRadius:16,padding:"14px 16px",boxShadow:"0 8px 30px #F59E0B40",zIndex:100}}>
            <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:8}}>
              <div style={{fontSize:13,fontWeight:700,color:"#F59E0B"}}>💡 Hint</div>
              <button onClick={()=>setShowHint(false)} style={{background:"none",border:"none",color:"#44445A",cursor:"pointer",fontSize:18,lineHeight:1}}>×</button>
            </div>
            <div style={{color:"#C0C0E0",fontSize:14,lineHeight:1.6}}>{hintText}</div>
          </div>
        )}
        <style>{`@keyframes spin{to{transform:rotate(360deg)}}@keyframes slideIn{from{transform:translateX(60px);opacity:0}to{transform:translateX(0);opacity:1}}`}</style>
      </div>
    );
  }
  return (
    <div style={{...S,display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",gap:14}}>
      <div>Something failed to load.</div>
      <button onClick={()=>setView("home")} style={{background:"#3B82F6",border:"none",borderRadius:10,padding:"10px 18px",color:"#fff",fontWeight:700,cursor:"pointer"}}>Go to Home</button>
    </div>
  );
}


class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { err: null };
  }
  static getDerivedStateFromError(err) {
    return { err };
  }
  componentDidCatch(err, info) {
    console.error("APP CRASH:", err, info && info.componentStack);
  }
  render() {
    if (!this.state.err) return this.props.children;
    return (
      <div style={{minHeight:"100vh",background:"#0E0E1C",color:"#E8E8F5",padding:24,fontFamily:"system-ui"}}>
        <h2>Something went wrong</h2>
        <p style={{color:"#EF4444",wordBreak:"break-word"}}>{String(this.state.err && this.state.err.message)}</p>
        <button onClick={() => window.location.reload()}
          style={{background:"#3B82F6",border:"none",borderRadius:10,padding:"10px 18px",color:"#fff",fontWeight:700,cursor:"pointer"}}>
          Reload app
        </button>
      </div>
    );
  }
}


const SITE_NAME = "Math Mind";
const SUPPORT_EMAIL = "hafizsmhashir228@gmail.com";
const LEGAL_UPDATED = "24 December 2026";

const LEGAL_DOCS = {
  privacy: {
    title: "Privacy Policy",
    sections: [
      ["Who we are", `${SITE_NAME} is an online practice platform for Cambridge O Level Mathematics. This policy explains what personal information we collect, why we collect it and the choices you have. Contact: ${SUPPORT_EMAIL}.`],
      ["Information we collect", "Account details (email address, username and a password that is stored in hashed form by our authentication provider); learning data (questions attempted, quiz results, XP, streaks, plan and usage counters); the text you type into AI features such as the AI Teacher and AI Quiz; payment status for paid plans (we do not receive or store your card number); and basic technical data such as device, browser and IP address that our hosting and security providers process."],
      ["How we use it", "To create and secure your account, provide questions, quizzes and progress tracking, enforce plan limits, process subscriptions, answer support requests, prevent abuse and improve the service."],
      ["Service providers", "We use trusted providers to run the service: Supabase (authentication and database), Vercel (hosting), Polar (payments, acting as merchant of record), a third-party AI provider (to generate AI answers and quizzes from the text you submit), and Google (advertising on free plans, where shown). Live classes, when available, use Daily for video. These providers process data only to deliver their service to us and under their own privacy terms."],
      ["Advertising and cookies", "Free plans may show ads served by Google. Google and its partners may use cookies or similar technologies to serve and measure ads. We do not use ads to personalise content for minors. We also use local storage in your browser to keep you signed in and remember preferences."],
      ["AI features", "Text you send to the AI Teacher or AI Quiz is sent to our AI provider to produce a response. Please do not enter personal, sensitive or confidential information. AI answers can be wrong, so check important results with your textbook or teacher."],
      ["Children and age", `${SITE_NAME} is made for students. If you are a minor, please use it with the knowledge and permission of your parent or guardian. If you are a parent and want your child's account or data deleted, contact ${SUPPORT_EMAIL} and we will delete it.`],
      ["Retention and deletion", `We keep your data while your account is active. You can ask us to delete your account and associated data at any time by emailing ${SUPPORT_EMAIL}. We may keep limited records where required for payments, tax, fraud prevention or legal reasons.`],
      ["Your rights", "Depending on where you live, you may have the right to access, correct, export or delete your personal data, and to object to or restrict some processing. Email us to exercise these rights."],
      ["Security", "We use industry-standard protections, including encrypted connections and access controls. No online service is completely secure, so please use a strong, unique password."],
      ["Changes", "We may update this policy. The date at the top shows the latest version. Significant changes will be announced in the app or by email."],
    ],
  },
  terms: {
    title: "Terms of Service",
    sections: [
      ["Acceptance", `By creating an account or using ${SITE_NAME} you agree to these Terms and to our Privacy Policy. If you do not agree, please do not use the service.`],
      ["Eligibility", "If you are a minor, you may use the service only with the permission of your parent or guardian, who accepts these Terms on your behalf. Teacher accounts require approval by us before they are activated."],
      ["Your account", "Keep your password secret and provide accurate information. You are responsible for activity on your account. One person should not share an account with others."],
      ["Plans and payments", "Free, Pro, Plus and Live plans have different features and limits, shown on the Plans page. Paid plans are billed by our payment provider, Polar, on a recurring basis until cancelled. You can cancel at any time and keep access until the end of the paid period. Prices and features may change with notice. Refunds are described in the Refund section below."],
      ["Refunds", `If something went wrong with a purchase, contact ${SUPPORT_EMAIL} within 7 days of the charge and we will review the request in good faith. Where local consumer law gives you additional rights, those rights are not affected.`],
      ["Acceptable use", "Do not misuse the service: no attempts to break, overload or reverse-engineer it, no automated scraping, no sharing paid content publicly, no abusive, unlawful or harmful content, and no impersonation. In live classes, behave respectfully and do not record or share sessions without permission from the teacher and participants."],
      ["Educational content and AI", "Questions, solutions, hints and AI responses are study aids. They may contain mistakes and do not guarantee any exam result. We provide the service independently and are not affiliated with, endorsed by or sponsored by Cambridge University Press & Assessment, Cambridge International Education or any textbook publisher. All trademarks belong to their owners."],
      ["Live classes", "Live classes are run by teachers who are independent of us unless stated otherwise. Each class allows one teacher and a limited number of students. We may remove users who break these Terms from a class."],
      ["Intellectual property", `The ${SITE_NAME} app, design and original content belong to us or our licensors. You get a personal, non-transferable licence to use the service for your own study.`],
      ["Suspension and termination", "We may suspend or close accounts that break these Terms or put the service or other users at risk. You may stop using the service and delete your account at any time."],
      ["Disclaimer and liability", "The service is provided \"as is\" and may be unavailable from time to time. To the extent permitted by law, we are not liable for indirect or consequential losses, and our total liability for any claim is limited to the amount you paid us in the 12 months before the claim."],
      ["Changes and contact", `We may update these Terms; continued use after changes means you accept them. Questions: ${SUPPORT_EMAIL}.`],
    ],
  },
};

function LegalPage({ kind }) {
  const doc = LEGAL_DOCS[kind];
  const other = kind === "privacy" ? "terms" : "privacy";
  return (
    <div style={{ minHeight: "100vh", background: "#0E0E1C", color: "#E8E8F5", padding: "24px 16px" }}>
      <div style={{ maxWidth: 760, margin: "0 auto" }}>
        <a href="/" style={{ color: "#3B82F6", textDecoration: "none", fontWeight: 700, fontSize: 14 }}>← {SITE_NAME}</a>
        <h1 style={{ fontSize: 30, margin: "18px 0 4px" }}>{doc.title}</h1>
        <div style={{ color: "#55557A", fontSize: 13, marginBottom: 24 }}>Last updated: {LEGAL_UPDATED}</div>
        {doc.sections.map(([h, p]) => (
          <div key={h} style={{ marginBottom: 20 }}>
            <h2 style={{ fontSize: 18, margin: "0 0 6px" }}>{h}</h2>
            <p style={{ color: "#B8B8D0", fontSize: 15, lineHeight: 1.65, margin: 0 }}>{p}</p>
          </div>
        ))}
        <div style={{ borderTop: "1px solid #2E2E45", paddingTop: 16, marginTop: 28, fontSize: 13 }}>
          <a href={"/" + other} style={{ color: "#3B82F6", textDecoration: "none", marginRight: 16 }}>
            {other === "privacy" ? "Privacy Policy" : "Terms of Service"}
          </a>
          <a href={"mailto:" + SUPPORT_EMAIL} style={{ color: "#55557A", textDecoration: "none" }}>{SUPPORT_EMAIL}</a>
        </div>
      </div>
    </div>
  );
}

// ─── PUBLIC WEBSITE (SEO pages, visible without login) ───────────────────────
const SITE_URL = "https://mathmind-olevel.vercel.app";

function useSEO({ title, description, path, jsonLd }) {
  useEffect(() => {
    document.title = title;
    const setMeta = (attr, key, value) => {
      let el = document.head.querySelector(`meta[${attr}="${key}"]`);
      if (!el) { el = document.createElement("meta"); el.setAttribute(attr, key); document.head.appendChild(el); }
      el.setAttribute("content", value);
    };
    const url = SITE_URL + path;
    setMeta("name", "description", description);
    setMeta("property", "og:title", title);
    setMeta("property", "og:description", description);
    setMeta("property", "og:url", url);
    setMeta("name", "twitter:title", title);
    setMeta("name", "twitter:description", description);
    let link = document.head.querySelector('link[rel="canonical"]');
    if (!link) { link = document.createElement("link"); link.setAttribute("rel", "canonical"); document.head.appendChild(link); }
    link.setAttribute("href", url);
    let script = document.getElementById("page-jsonld");
    if (script) script.remove();
    if (jsonLd) {
      script = document.createElement("script");
      script.type = "application/ld+json";
      script.id = "page-jsonld";
      script.text = JSON.stringify(jsonLd);
      document.head.appendChild(script);
    }
  }, [title, description, path, jsonLd]);
}

const PUB = {
  page: { minHeight: "100vh", background: "#0E0E1C", color: "#E8E8F5", fontFamily: "system-ui,-apple-system,sans-serif", lineHeight: 1.6 },
  wrap: { maxWidth: 920, margin: "0 auto", padding: "0 18px" },
  h1: { fontSize: "clamp(28px,5vw,42px)", lineHeight: 1.15, margin: "28px 0 12px", fontWeight: 900 },
  h2: { fontSize: 24, margin: "36px 0 10px", fontWeight: 800 },
  h3: { fontSize: 17, margin: "0 0 6px", fontWeight: 800 },
  p: { color: "#C0C0DC", fontSize: 16, margin: "0 0 12px" },
  card: { background: "#1C1C2E", border: "1px solid #2E2E45", borderRadius: 16, padding: "16px 18px" },
  grid: { display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(240px,1fr))", gap: 14 },
  btn: (bg) => ({ display: "inline-block", background: bg || "#3B82F6", color: "#fff", border: "none", borderRadius: 12, padding: "13px 22px", fontWeight: 800, fontSize: 16, textDecoration: "none", cursor: "pointer" }),
  link: { color: "#60A5FA", textDecoration: "none" }
};

const NAV_LINKS = [
  ["/cambridge-o-level-mathematics", "O Level Maths"],
  ["/how-it-works", "How it works"],
  ["/for-schools", "For schools"],
  ["/faq", "FAQ"]
];

function PublicLayout({ children }) {
  return (
    <div style={PUB.page}>
      <header style={{ borderBottom: "1px solid #2E2E45" }}>
        <div style={{ ...PUB.wrap, display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 10, padding: "14px 18px" }}>
          <a href="/" style={{ color: "#E8E8F5", textDecoration: "none", fontWeight: 900, fontSize: 20 }}>🧠 {SITE_NAME}</a>
          <nav style={{ display: "flex", gap: 16, flexWrap: "wrap", alignItems: "center", fontSize: 14 }}>
            {NAV_LINKS.map(([href, label]) => <a key={href} href={href} style={{ color: "#A0A0C0", textDecoration: "none" }}>{label}</a>)}
            <a href="/?start=1" style={{ ...PUB.btn(), padding: "8px 16px", fontSize: 14 }}>Start free</a>
          </nav>
        </div>
      </header>
      <main style={PUB.wrap}>{children}</main>
      <footer style={{ borderTop: "1px solid #2E2E45", marginTop: 48 }}>
        <div style={{ ...PUB.wrap, padding: "22px 18px", fontSize: 13, color: "#8888AA", display: "flex", gap: 16, flexWrap: "wrap" }}>
          <a href="/about" style={PUB.link}>About</a>
          <a href="/contact" style={PUB.link}>Contact</a>
          <a href="/faq" style={PUB.link}>FAQ</a>
          <a href="/privacy" style={PUB.link}>Privacy</a>
          <a href="/terms" style={PUB.link}>Terms</a>
          <span>© {new Date().getFullYear()} {SITE_NAME}. Not affiliated with or endorsed by Cambridge University Press &amp; Assessment.</span>
        </div>
      </footer>
    </div>
  );
}

function Section({ title, children }) {
  return (<section><h2 style={PUB.h2}>{title}</h2>{children}</section>);
}

function HomeLanding({ onStart }) {
  useSEO({
    title: "Math Mind | Step-by-Step O Level Maths Practice with Hints and an AI Teacher",
    description: "Practise Cambridge O Level style maths one step at a time. Get instant feedback on every step, hints, AI quizzes and an AI teacher. Free to start; school plans available.",
    path: "/",
    jsonLd: {
      "@context": "https://schema.org", "@type": "WebApplication", name: SITE_NAME, url: SITE_URL + "/",
      applicationCategory: "EducationalApplication", operatingSystem: "Any",
      description: "Step-by-step maths practice with instant feedback, hints, AI quizzes and an AI teacher.",
      offers: { "@type": "Offer", price: "0", priceCurrency: "USD" }
    }
  });
  const steps = [
    ["1. Pick a chapter", "Choose from four books, from Foundation to Advanced, with 44 chapters in total."],
    ["2. Solve one step at a time", "Each question is broken into steps. You enter your working, not just a final answer."],
    ["3. Get feedback straight away", "See immediately if a step is right. Use a hint when you are stuck."]
  ];
  const features = [
    ["Instant step feedback", "Find out exactly which step went wrong instead of waiting for a marked paper."],
    ["Hints when you need them", "Every student gets 3 free hints a day. Extra hints cost XP."],
    ["AI quizzes", "Generate a quiz on a chapter to test yourself (Pro and Plus)."],
    ["AI teacher", "Ask an AI teacher to explain a method or a mistake (Plus)."],
    ["XP, levels and progress", "Earn XP for correct work and track what you have solved."],
    ["Dashboards for schools", "Principals, campus heads and teachers can follow student progress."]
  ];
  return (
    <PublicLayout>
      <h1 style={PUB.h1}>Practise O Level maths one step at a time</h1>
      <p style={{ ...PUB.p, fontSize: 18, maxWidth: 680 }}>
        {SITE_NAME} breaks every question into steps and checks each one as you go, so you learn where you are losing marks. Free to start. No card needed.
      </p>
      <div style={{ display: "flex", gap: 12, flexWrap: "wrap", margin: "18px 0 6px" }}>
        {onStart
          ? <button onClick={onStart} style={PUB.btn()}>Start free</button>
          : <a href="/?start=1" style={PUB.btn()}>Start free</a>}
        <a href="/for-schools" style={{ ...PUB.btn("#1C1C2E"), border: "1px solid #3B82F6" }}>For schools</a>
      </div>

      <Section title="How it works">
        <div style={PUB.grid}>{steps.map(([h, t]) => (<div key={h} style={PUB.card}><h3 style={PUB.h3}>{h}</h3><p style={{ ...PUB.p, margin: 0 }}>{t}</p></div>))}</div>
        <p style={{ ...PUB.p, marginTop: 12 }}><a href="/how-it-works" style={PUB.link}>See the full walkthrough →</a></p>
      </Section>

      <Section title="What you get">
        <div style={PUB.grid}>{features.map(([h, t]) => (<div key={h} style={PUB.card}><h3 style={PUB.h3}>{h}</h3><p style={{ ...PUB.p, margin: 0, fontSize: 14 }}>{t}</p></div>))}</div>
      </Section>

      <Section title="What you can practise">
        <p style={PUB.p}>Four books cover number, algebra, geometry, trigonometry, statistics and probability, from the basics to exam revision.</p>
        <p style={PUB.p}><a href="/cambridge-o-level-mathematics" style={PUB.link}>Browse all chapters →</a></p>
      </Section>

      <Section title="Plans for students">
        <div style={PUB.grid}>
          {PLANS.filter(p => !p.soon).map(p => (
            <div key={p.id} style={{ ...PUB.card, borderColor: p.color }}>
              <h3 style={{ ...PUB.h3, color: p.color }}>{p.name}</h3>
              <div style={{ fontSize: 28, fontWeight: 900 }}>{p.price}{p.id !== "free" && <span style={{ fontSize: 13, color: "#8888AA" }}> / month</span>}</div>
              <ul style={{ paddingLeft: 18, margin: "8px 0 0", color: "#C0C0DC", fontSize: 14 }}>{p.features.map(f => <li key={f}>{f}</li>)}</ul>
            </div>
          ))}
        </div>
      </Section>

      <Section title="Using Math Mind in a school?">
        <p style={PUB.p}>Schools get a principal dashboard, campus and teacher accounts, and student progress reports, with monthly plans from {SCHOOL_PLANS[0].price}.</p>
        <p style={PUB.p}><a href="/for-schools" style={PUB.link}>See school plans →</a></p>
      </Section>
    </PublicLayout>
  );
}

function HubPage() {
  useSEO({
    title: "Cambridge O Level Maths Practice by Chapter | Math Mind",
    description: "Practise O Level style maths chapter by chapter, from Primes, HCF and LCM to Vectors and revision. Step-by-step questions with instant feedback.",
    path: "/cambridge-o-level-mathematics"
  });
  const books = Object.values(BOOKS);
  return (
    <PublicLayout>
      <h1 style={PUB.h1}>Cambridge O Level maths practice, chapter by chapter</h1>
      <p style={{ ...PUB.p, fontSize: 18 }}>
        Math Mind organises practice into four books with {books.reduce((n, b) => n + b.chapters.length, 0)} chapters. Pick a chapter, solve each question step by step and see straight away whether your working is right.
      </p>
      <p style={PUB.p}>
        The official syllabus is published by Cambridge: <a style={PUB.link} href="https://www.cambridgeinternational.org/Images/662480-2025-2027-syllabus.pdf" rel="noopener noreferrer">O Level Mathematics (Syllabus D) 4024 for 2025 to 2027</a> and <a style={PUB.link} href="https://www.cambridgeinternational.org/Images/744869-2028-2030-syllabus.pdf" rel="noopener noreferrer">for 2028 to 2030</a>.
        Always check the syllabus for your exam year to see exactly which topics are examined.
      </p>
      <a href="/?start=1" style={PUB.btn()}>Start practising free</a>

      <Section title="Topic guides">
        <div style={PUB.grid}>
          {TOPICS.map(t => (
            <a key={t.slug} href={"/o-level-maths/" + t.slug} style={{ ...PUB.card, textDecoration: "none", color: "#E8E8F5" }}>
              <h3 style={PUB.h3}>{t.name}</h3>
              <p style={{ ...PUB.p, margin: 0, fontSize: 13 }}>Key ideas, a worked example and common mistakes.</p>
            </a>
          ))}
        </div>
      </Section>

      {books.map(b => (
        <Section key={b.label} title={`${b.label}: ${b.subtitle}`}>
          <div style={PUB.grid}>
            {b.chapters.map(c => (
              <div key={c.id} style={PUB.card}>
                <h3 style={PUB.h3}>{c.title}</h3>
                <p style={{ ...PUB.p, margin: 0, fontSize: 13, color: "#8888AA" }}>{c.sections.map(s => s.title).join(" · ")}</p>
              </div>
            ))}
          </div>
        </Section>
      ))}

      <Section title="How to get the most from step-by-step practice">
        <ul style={{ ...PUB.p, paddingLeft: 20 }}>
          <li>Write each step before you check it. Guessing the answer teaches you much less.</li>
          <li>When a step is marked wrong, find the exact line where your working changed from the correct method.</li>
          <li>Use hints sparingly. Try the step again first, then ask for help.</li>
          <li>Repeat a chapter a few days later. Short, regular practice beats one long session.</li>
          <li>Finish with the revision chapters in Book 4 to mix topics together.</li>
        </ul>
      </Section>
      <p style={{ ...PUB.p, fontSize: 13, color: "#8888AA" }}>
        Questions on Math Mind are created for practice and are not copied from Cambridge past papers. AI-generated content can contain mistakes, so check anything important with your teacher or textbook.
      </p>
    </PublicLayout>
  );
}

function HowItWorksPage() {
  useSEO({
    title: "How Math Mind Works | Step-by-Step Maths Practice with Hints and AI",
    description: "See how Math Mind checks your working step by step, how hints, AI quizzes and the AI teacher work, and what each plan includes.",
    path: "/how-it-works"
  });
  const blocks = [
    ["Step-by-step questions", "Each question is split into steps. You type your working for one step at a time, and Math Mind tells you straight away if it is correct."],
    ["Hints", `Every student gets ${HINT_FREE} free hints per day. After that, a hint costs ${HINT_COST} XP. Pro includes 20 one-time bonus hints.`],
    ["See the right step", "On the Plus plan you can reveal the correct step when you are stuck, then continue from there."],
    ["AI quiz", "Pro and Plus students can generate a quiz on a chapter (Pro: 15 quizzes per month)."],
    ["AI teacher", "Plus students can chat with an AI teacher (5 chats per day) to understand a method or a mistake."],
    ["XP, levels and progress", "Correct work earns XP. Your level and the number of questions you have solved are shown on your stats page."]
  ];
  return (
    <PublicLayout>
      <h1 style={PUB.h1}>How Math Mind works</h1>
      <p style={{ ...PUB.p, fontSize: 18 }}>Math Mind is built for practice, not just answers. Here is what happens when you study.</p>
      {blocks.map(([h, t]) => (<div key={h} style={{ ...PUB.card, marginBottom: 12 }}><h2 style={{ ...PUB.h3, fontSize: 19 }}>{h}</h2><p style={{ ...PUB.p, margin: 0 }}>{t}</p></div>))}
      <Section title="Plans">
        <div style={PUB.grid}>
          {PLANS.filter(p => !p.soon).map(p => (
            <div key={p.id} style={{ ...PUB.card, borderColor: p.color }}>
              <h3 style={{ ...PUB.h3, color: p.color }}>{p.name} · {p.price}{p.id !== "free" ? " / month" : ""}</h3>
              <ul style={{ paddingLeft: 18, margin: "6px 0 0", color: "#C0C0DC", fontSize: 14 }}>{p.features.map(f => <li key={f}>{f}</li>)}</ul>
            </div>
          ))}
        </div>
      </Section>
      <p style={{ marginTop: 20 }}><a href="/?start=1" style={PUB.btn()}>Start free</a></p>
    </PublicLayout>
  );
}

function ForSchoolsPage() {
  const sm = useMySchool();
  const [payMsg, setPayMsg] = useState("");
  useSEO({
    title: "Math Mind for Schools | Maths Practice and Progress Dashboards",
    description: "Give every student step-by-step maths practice and give principals, campus heads and teachers clear progress dashboards. Monthly school plans from $100.",
    path: "/for-schools"
  });
  const demo = `mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent("Math Mind school demo")}&body=${encodeURIComponent("School name:\nCity / country:\nNumber of students:\nYour role:\nPreferred plan:\n")}`;
  const roles = [
    ["Principal / school owner", "Create the school, add campuses and staff, approve students and see activity across every campus."],
    ["Campus head", "See the students and teachers of your campus and approve join requests."],
    ["Teacher", "See the progress of the students in your class, including solved questions, XP and quiz results."],
    ["Student", "Joins with a school code or link, practises step by step and gets the features of the school plan."]
  ];
  const onboarding = [
    "Create a school account and add your campuses.",
    "Share the join code or link with students. Students request to join and you approve them.",
    "Assign each student to a class so teachers see the right progress.",
    "Subscribe to a monthly plan when you are ready. You can start with a free trial of up to 30 students."
  ];
  return (
    <PublicLayout>
      <h1 style={PUB.h1}>Maths practice and progress dashboards for schools</h1>
      <p style={{ ...PUB.p, fontSize: 18 }}>
        Students practise step by step with instant feedback. Staff see who is practising, what they have solved and where they struggle.
      </p>
      <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
        <a href={demo} style={PUB.btn("#22C55E")}>Book a demo</a>
        <a href="/?start=1" style={{ ...PUB.btn("#1C1C2E"), border: "1px solid #3B82F6" }}>Create a school account</a>
      </div>

      <Section title="Who sees what">
        <div style={PUB.grid}>{roles.map(([h, t]) => (<div key={h} style={PUB.card}><h3 style={PUB.h3}>{h}</h3><p style={{ ...PUB.p, margin: 0, fontSize: 14 }}>{t}</p></div>))}</div>
      </Section>

      <Section title="School plans (monthly)">
        <div style={PUB.grid}>
          {SCHOOL_PLANS.map(p => (
            <div key={p.id} style={{ ...PUB.card, borderColor: p.color }}>
              <h3 style={{ ...PUB.h3, color: p.color }}>School {p.name}</h3>
              <div style={{ fontSize: 30, fontWeight: 900 }}>{p.price}<span style={{ fontSize: 13, color: "#8888AA" }}> / month</span></div>
              <div style={{ fontWeight: 700, fontSize: 14, margin: "4px 0" }}>Up to {p.students} students</div>
              <ul style={{ paddingLeft: 18, margin: "6px 0", color: "#C0C0DC", fontSize: 13 }}>{SCHOOL_PLAN_FEATURES.map(f => <li key={f}>{f}</li>)}</ul>
              <div style={{ fontSize: 12, color: "#8888AA" }}>Monthly school pool: {p.pool}</div>
              <button onClick={async () => {
                  if (sm && sm.role === "owner" && sm.status === "active") {
                    try { const r = await schoolApi({ action: "checkout", plan: p.id }); window.location.href = r.url; } catch (e) { setPayMsg(e.message); }
                  } else {
                    window.location.href = "/?start=1";
                  }
                }}
                style={{ ...PUB.btn(p.color), width: "100%", marginTop: 12 }}>Subscribe</button>
            </div>
          ))}
        </div>
        <p style={{ ...PUB.p, fontSize: 13, color: "#8888AA", marginTop: 10 }}>Prices are in US dollars. The monthly pool is shared by the whole school as a fair-use limit.</p>
        {payMsg && <p style={{ ...PUB.p, color: "#F87171" }}>{payMsg}</p>}
      </Section>

      <Section title="Getting started">
        <ol style={{ ...PUB.p, paddingLeft: 22 }}>{onboarding.map(t => <li key={t}>{t}</li>)}</ol>
      </Section>

      <Section title="Student privacy">
        <p style={PUB.p}>
          When a student joins a school, they are told that the principal, campus head and class teacher can see their progress, XP and quiz results. Read our <a href="/privacy" style={PUB.link}>Privacy Policy</a> for details.
        </p>
      </Section>
      <p><a href={demo} style={PUB.btn("#22C55E")}>Book a demo</a></p>
    </PublicLayout>
  );
}

function AboutPage() {
  useSEO({
    title: "About Math Mind",
    description: "Math Mind is an independent online maths practice platform for O Level students, teachers and schools.",
    path: "/about"
  });
  return (
    <PublicLayout>
      <h1 style={PUB.h1}>About {SITE_NAME}</h1>
      <p style={PUB.p}>{SITE_NAME} is an independent online platform that helps students practise maths one step at a time. The idea is simple: a final answer tells you little, but a checked step tells you exactly where to improve.</p>
      <p style={PUB.p}>Students can start free. Schools can use the same practice with dashboards for principals, campus heads and teachers.</p>
      <p style={PUB.p}>Questions and feedback are partly generated with AI, so we ask students to check important work with a teacher or textbook. We are not affiliated with or endorsed by Cambridge University Press &amp; Assessment.</p>
      <p style={PUB.p}>Questions or ideas? <a href="/contact" style={PUB.link}>Contact us</a>.</p>
    </PublicLayout>
  );
}

function ContactPage() {
  useSEO({ title: "Contact Math Mind", description: "Contact Math Mind for support, school demos and partnership questions.", path: "/contact" });
  const mail = (s) => `mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent(s)}`;
  return (
    <PublicLayout>
      <h1 style={PUB.h1}>Contact us</h1>
      <p style={PUB.p}>Email us at <a href={"mailto:" + SUPPORT_EMAIL} style={PUB.link}>{SUPPORT_EMAIL}</a>.</p>
      <div style={PUB.grid}>
        <div style={PUB.card}><h3 style={PUB.h3}>Student support</h3><p style={PUB.p}>Problems with your account, plan or questions.</p><a href={mail("Math Mind support")} style={PUB.link}>Email support →</a></div>
        <div style={PUB.card}><h3 style={PUB.h3}>School demo</h3><p style={PUB.p}>See the principal and teacher dashboards.</p><a href={mail("Math Mind school demo")} style={PUB.link}>Book a demo →</a></div>
        <div style={PUB.card}><h3 style={PUB.h3}>Teachers</h3><p style={PUB.p}>Want to use Math Mind with your class?</p><a href={mail("Math Mind for my class")} style={PUB.link}>Write to us →</a></div>
      </div>
    </PublicLayout>
  );
}

const FAQ_ITEMS = [
  ["Is Math Mind free?", "Yes, you can start for free with daily questions and 3 free hints a day. Paid plans add more questions, AI quizzes, an AI teacher and fewer ads."],
  ["Which level is Math Mind for?", "It is made for O Level style maths practice, from foundation topics to advanced chapters and revision."],
  ["Does Math Mind use Cambridge past papers?", "No. Questions are created for practice and are not copied from Cambridge past papers."],
  ["Can the AI make mistakes?", "Yes. AI-generated questions and explanations can contain errors. Check important work with your teacher or textbook."],
  ["How do schools join?", "A school owner creates a school account, adds campuses and shares a join code. Students request to join and the school approves them."],
  ["Who can see a student's progress in a school?", "The principal, campus head and the student's class teacher can see progress, XP and quiz results. Students are told this before they join."],
  ["How do I contact you?", `Email ${SUPPORT_EMAIL}.`]
];

function FaqPage() {
  useSEO({
    title: "Math Mind FAQ | Plans, AI, Schools and Privacy",
    description: "Answers about Math Mind: free plan, AI accuracy, Cambridge past papers, school accounts and student privacy.",
    path: "/faq",
    jsonLd: { "@context": "https://schema.org", "@type": "FAQPage", mainEntity: FAQ_ITEMS.map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })) }
  });
  return (
    <PublicLayout>
      <h1 style={PUB.h1}>Frequently asked questions</h1>
      {FAQ_ITEMS.map(([q, a]) => (<div key={q} style={{ ...PUB.card, marginBottom: 12 }}><h2 style={{ ...PUB.h3, fontSize: 18 }}>{q}</h2><p style={{ ...PUB.p, margin: 0 }}>{a}</p></div>))}
    </PublicLayout>
  );
}

function LoggedOutHome({ onAuthed }) {
  const [showAuth, setShowAuth] = useState(() => /[?&]start=1/.test(window.location.search) || !!localStorage.getItem("nsm_join_code"));
  if (showAuth) return <AuthScreen onAuthed={onAuthed} />;
  return <HomeLanding onStart={() => setShowAuth(true)} />;
}

const TOPICS = [{"slug": "number", "name": "Number", "desc": "O Level maths Number guide: HCF and LCM, fractions, percentages, ratio, standard form and estimation, with a worked example and common mistakes.", "intro": "Number is the base of every other topic. Fast, accurate arithmetic saves marks in algebra, geometry and statistics too.", "ideas": ["Write numbers as products of prime factors. For HCF take the lowest power of each common prime. For LCM take the highest power of every prime.", "Percentage change = change ÷ original × 100. The original value is always the base.", "To share a total in a ratio, add the parts, divide the total by that sum, then multiply by each part.", "Standard form is a × 10ⁿ with 1 ≤ a < 10.", "Estimate by rounding each number to 1 significant figure before you calculate."], "ex": {"q": "Find the HCF and LCM of 84 and 90.", "steps": ["84 = 2² × 3 × 7 and 90 = 2 × 3² × 5.", "HCF uses the lowest powers of the common primes: 2 × 3 = 6.", "LCM uses the highest power of every prime: 2² × 3² × 5 × 7 = 1260.", "Check: HCF × LCM = 6 × 1260 = 7560 and 84 × 90 = 7560."], "a": "HCF = 6 and LCM = 1260."}, "mistakes": ["Rounding in the middle of a calculation. Round only the final answer.", "Using the new value instead of the original as the base of a percentage change.", "Mixing units in a ratio, such as metres and centimetres."], "chapters": ["Primes, HCF and LCM", "Fractions", "Decimals", "Integers, Rational and Real Numbers", "Approximation and Estimation", "Percentage", "Ratio and Rate", "Direct and Inverse Proportion", "Indices, Surds and Standard Form", "Financial Transactions"]}, {"slug": "algebra-and-graphs", "name": "Algebra and graphs", "desc": "O Level maths Algebra and graphs guide: equations, factorising, quadratics, inequalities and graphs, with a worked example and common mistakes.", "intro": "Algebra is where most marks are won or lost. The key is to keep every step tidy so that sign errors do not hide.", "ideas": ["Do the same thing to both sides of an equation.", "Factorise a quadratic when you can. Otherwise use x = (−b ± √(b² − 4ac)) ÷ 2a.", "For simultaneous equations use elimination or substitution, then check in the other equation.", "When you multiply or divide an inequality by a negative number, reverse the sign.", "A straight line is y = mx + c, where m is the gradient and c is where it crosses the y-axis."], "ex": {"q": "Solve 3x² − 5x − 2 = 0.", "steps": ["Find two numbers that multiply to 3 × (−2) = −6 and add to −5. They are −6 and +1.", "Split the middle term: 3x² − 6x + x − 2 = 0.", "Factorise in pairs: 3x(x − 2) + 1(x − 2) = 0, so (3x + 1)(x − 2) = 0.", "Either 3x + 1 = 0 or x − 2 = 0.", "Check x = 2: 3(4) − 10 − 2 = 0. Check x = −1/3: 3(1/9) + 5/3 − 2 = 0."], "a": "x = 2 or x = −1/3."}, "mistakes": ["Sign errors when expanding brackets, especially with a minus in front.", "Forgetting the second solution of a quadratic.", "Dividing both sides by x, which can lose a solution.", "Forgetting to reverse an inequality sign after multiplying by a negative."], "chapters": ["Basic Algebra", "Linear Equations", "Linear Functions and Graphs", "Linear Graphs and Simultaneous Equations", "Linear Inequalities", "Expansion and Factorisation", "Number Patterns", "Algebraic Fractions and Formulae", "Quadratic Equations and Graphs", "Quadratic and Fractional Equations", "Graphs of Functions", "Linear Inequalities in Two Variables"]}, {"slug": "coordinate-geometry", "name": "Coordinate geometry", "desc": "O Level maths Coordinate geometry guide: gradient, midpoint, distance and equation of a line, with a worked example and common mistakes.", "intro": "Coordinate geometry joins algebra and geometry. Most questions use just four ideas: gradient, midpoint, distance and the equation of a line.", "ideas": ["Gradient = (y₂ − y₁) ÷ (x₂ − x₁). Use the same order on top and bottom.", "Midpoint = the average of the x-values and the average of the y-values.", "Distance between two points comes from Pythagoras' theorem.", "Parallel lines have equal gradients. Perpendicular gradients multiply to −1.", "To find a line's equation, use y − y₁ = m(x − x₁)."], "ex": {"q": "A is (1, 2) and B is (5, 10). Find the gradient, the equation of line AB, the midpoint and the length AB.", "steps": ["Gradient = (10 − 2) ÷ (5 − 1) = 8 ÷ 4 = 2.", "Equation: y − 2 = 2(x − 1), which simplifies to y = 2x.", "Midpoint = ((1 + 5) ÷ 2, (2 + 10) ÷ 2) = (3, 6).", "Length = √(4² + 8²) = √80 = 4√5."], "a": "Gradient 2, equation y = 2x, midpoint (3, 6), length 4√5 (about 8.94)."}, "mistakes": ["Subtracting the x-values in one order and the y-values in the other.", "Using the same gradient for a perpendicular line instead of the negative reciprocal.", "Mixing up x and y when substituting."], "chapters": ["Coordinate Geometry", "Linear Functions and Graphs"]}, {"slug": "geometry", "name": "Geometry", "desc": "O Level maths Geometry guide: angle rules, polygons, similarity, congruence and Pythagoras, with a worked example and common mistakes.", "intro": "Geometry questions reward clear reasons. Write the rule you use next to each angle you find.", "ideas": ["Angles on a straight line add to 180°, around a point to 360°, and in a triangle to 180°.", "With parallel lines, corresponding and alternate angles are equal, and co-interior angles add to 180°.", "The exterior angles of any polygon add to 360°. The interior angles add to (n − 2) × 180°.", "For similar shapes with length scale factor k, areas scale by k² and volumes by k³.", "Triangles are congruent by SSS, SAS, ASA or RHS."], "ex": {"q": "Each interior angle of a regular polygon is 150°. How many sides does it have?", "steps": ["Exterior angle = 180° − 150° = 30°.", "Number of sides = 360° ÷ 30° = 12.", "Check: the interior angle sum is (12 − 2) × 180° = 1800°, and 1800° ÷ 12 = 150°."], "a": "The polygon has 12 sides."}, "mistakes": ["Giving an answer without a reason when the question asks for one.", "Assuming a diagram is drawn to scale.", "Scaling an area by k instead of k²."], "chapters": ["Basic Geometry", "Polygons and Constructions", "Congruence and Similarity", "Pythagoras' Theorem", "Loci"]}, {"slug": "mensuration", "name": "Mensuration", "desc": "O Level maths Mensuration guide: area, volume and surface area of circles, cones, spheres and prisms, with a worked example and common mistakes.", "intro": "Mensuration is about measuring length, area and volume. Most errors come from using the wrong radius or the wrong unit.", "ideas": ["Circle: circumference = 2πr and area = πr².", "Sector: arc length = (θ ÷ 360) × 2πr and area = (θ ÷ 360) × πr².", "Prism and cylinder: volume = area of cross-section × length.", "Cone: volume = ⅓πr²h, curved surface area = πrl, where l is the slant height.", "Sphere: volume = 4⁄3πr³ and surface area = 4πr²."], "ex": {"q": "A cone has base radius 6 cm and height 8 cm. Find its volume and curved surface area.", "steps": ["Slant height l = √(6² + 8²) = √100 = 10 cm.", "Volume = ⅓ × π × 6² × 8 = 96π cm³, about 302 cm³.", "Curved surface area = π × 6 × 10 = 60π cm², about 188 cm²."], "a": "Volume 96π cm³ (302 cm³) and curved surface area 60π cm² (188 cm²)."}, "mistakes": ["Using the diameter as the radius.", "Using the height instead of the slant height for a curved surface.", "Mixing units, for example cm and m, or writing cm² for a volume."], "chapters": ["Perimeter and Area", "Volume and Surface Area", "Pyramids, Cones and Spheres"]}, {"slug": "trigonometry", "name": "Trigonometry", "desc": "O Level maths Trigonometry guide: SOH CAH TOA, sine and cosine rules, area of a triangle and bearings, with a worked example and common mistakes.", "intro": "Trigonometry connects angles and lengths. Label the sides first, then choose the ratio.", "ideas": ["In a right-angled triangle, sin = opposite ÷ hypotenuse, cos = adjacent ÷ hypotenuse and tan = opposite ÷ adjacent.", "Sine rule: a ÷ sin A = b ÷ sin B. Cosine rule: a² = b² + c² − 2bc cos A.", "Area of a triangle = ½ab sin C.", "Bearings are measured clockwise from north and written with three figures.", "Check that your calculator is in degree mode."], "ex": {"q": "A 5 m ladder leans against a wall. Its foot is 1.8 m from the wall. Find the angle the ladder makes with the ground and how high it reaches.", "steps": ["The adjacent side is 1.8 m and the hypotenuse is 5 m, so cos θ = 1.8 ÷ 5 = 0.36.", "θ = cos⁻¹(0.36) = 68.9° (1 decimal place).", "Height = √(5² − 1.8²) = √21.76 = 4.66 m (2 decimal places)."], "a": "The angle is 68.9° and the ladder reaches 4.66 m up the wall."}, "mistakes": ["Labelling opposite and adjacent from the wrong angle.", "Leaving the calculator in radian mode.", "Rounding early and losing accuracy in the final answer."], "chapters": ["Trigonometric Ratios", "Pythagoras' Theorem"]}, {"slug": "transformations-and-vectors", "name": "Transformations and vectors", "desc": "O Level maths Transformations and vectors guide: reflection, rotation, translation, enlargement and vector arithmetic, with a worked example and common mistakes.", "intro": "Transformations move shapes. Vectors describe those moves with numbers. Both reward exact, complete descriptions.", "ideas": ["A reflection needs a mirror line. A rotation needs a centre, an angle and a direction. A translation needs a vector. An enlargement needs a centre and a scale factor.", "Add vectors tip to tail. Subtract by adding the negative.", "The magnitude of the vector (x, y) is √(x² + y²).", "Parallel vectors are multiples of each other.", "Vector BA is the negative of vector AB."], "ex": {"q": "a = (3, −2) and b = (1, 4). Find 2a − b and its magnitude.", "steps": ["2a = (6, −4).", "2a − b = (6 − 1, −4 − 4) = (5, −8).", "Magnitude = √(5² + (−8)²) = √89 ≈ 9.43."], "a": "2a − b = (5, −8) and its magnitude is √89 ≈ 9.43."}, "mistakes": ["Describing a transformation with only part of the information, such as a rotation without a centre.", "Confusing AB with BA.", "Forgetting that a negative scale factor flips the image to the other side of the centre."], "chapters": ["Further Geometrical Transformations", "Vectors"]}, {"slug": "probability", "name": "Probability", "desc": "O Level maths Probability guide: single and combined events, tree diagrams, Venn diagrams and sets, with a worked example and common mistakes.", "intro": "Probability questions are short but easy to get wrong. Decide first whether the events are independent or the second draw changes.", "ideas": ["Probability is between 0 and 1. P(not A) = 1 − P(A).", "For independent events, multiply. For mutually exclusive events, add.", "Without replacement, the total changes for the second pick.", "Tree diagrams multiply along the branches and add between the branches that fit.", "Venn diagrams help with sets. Fill the overlap first."], "ex": {"q": "A bag has 5 red and 3 blue counters. Two are taken out without replacement. Find the probability that both are red, and the probability that they are different colours.", "steps": ["P(both red) = 5/8 × 4/7 = 20/56 = 5/14.", "P(red then blue) = 5/8 × 3/7 = 15/56, and P(blue then red) = 3/8 × 5/7 = 15/56.", "P(different colours) = 15/56 + 15/56 = 30/56 = 15/28."], "a": "P(both red) = 5/14 and P(different colours) = 15/28."}, "mistakes": ["Keeping the same denominator for the second pick when there is no replacement.", "Adding when the events need to be multiplied.", "Forgetting that \"different colours\" can happen in two orders."], "chapters": ["Sets and Probability", "Further Sets", "Probability of Combined Events"]}, {"slug": "statistics", "name": "Statistics", "desc": "O Level maths Statistics guide: mean, median, mode, range, cumulative frequency and histograms, with a worked example and common mistakes.", "intro": "Statistics asks you to summarise data and compare sets of data. Give a measure of average and a measure of spread.", "ideas": ["Mean = total ÷ number of values. Median is the middle value of ordered data. Mode is the most common value. Range = largest − smallest.", "For grouped data, estimate the mean using the midpoint of each class.", "Use cumulative frequency graphs to read the median and quartiles.", "Histogram: frequency density = frequency ÷ class width, and the area shows the frequency.", "To compare two sets, comment on an average and on the spread."], "ex": {"q": "Find the mean, median, mode and range of 4, 7, 7, 9, 10, 13.", "steps": ["Mean = (4 + 7 + 7 + 9 + 10 + 13) ÷ 6 = 50 ÷ 6 = 8.33 (3 significant figures).", "The data is already in order. The middle two values are 7 and 9, so the median is (7 + 9) ÷ 2 = 8.", "The mode is 7, because it appears twice.", "Range = 13 − 4 = 9."], "a": "Mean 8.33, median 8, mode 7 and range 9."}, "mistakes": ["Finding the median before putting the data in order.", "Using the bar height instead of the area in an unequal-width histogram.", "Comparing two data sets without mentioning spread."], "chapters": ["Statistical Data Handling", "Averages of Statistical Data", "Statistical Data Analysis"]}];
const TOPIC_ROUTES = {};
TOPICS.forEach(t => { TOPIC_ROUTES["/o-level-maths/" + t.slug] = t; });

function TopicPage({ topic }) {
  const path = "/o-level-maths/" + topic.slug;
  useSEO({
    title: `O Level Maths ${topic.name}: Guide and Worked Example | Math Mind`,
    description: topic.desc,
    path
  });
  return (
    <PublicLayout>
      <p style={{ margin: "22px 0 0", fontSize: 13 }}><a href="/cambridge-o-level-mathematics" style={PUB.link}>← All O Level maths topics</a></p>
      <h1 style={PUB.h1}>O Level maths: {topic.name}</h1>
      <p style={{ ...PUB.p, fontSize: 18 }}>{topic.intro}</p>

      <Section title="Key ideas">
        <ul style={{ ...PUB.p, paddingLeft: 20 }}>{topic.ideas.map(i => <li key={i} style={{ marginBottom: 6 }}>{i}</li>)}</ul>
      </Section>

      <Section title="Worked example">
        <div style={PUB.card}>
          <p style={{ ...PUB.p, color: "#E8E8F5", fontWeight: 700 }}>{topic.ex.q}</p>
          <ol style={{ ...PUB.p, paddingLeft: 22 }}>{topic.ex.steps.map(s => <li key={s} style={{ marginBottom: 4 }}>{s}</li>)}</ol>
          <p style={{ ...PUB.p, margin: 0, color: "#4ADE80", fontWeight: 700 }}>Answer: {topic.ex.a}</p>
        </div>
      </Section>

      <Section title="Common mistakes">
        <ul style={{ ...PUB.p, paddingLeft: 20 }}>{topic.mistakes.map(m => <li key={m} style={{ marginBottom: 6 }}>{m}</li>)}</ul>
      </Section>

      <Section title="Practise this topic on Math Mind">
        <p style={PUB.p}>These chapters in Math Mind match this topic. Each question is split into steps with instant feedback.</p>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginBottom: 16 }}>
          {topic.chapters.map(c => <span key={c} style={{ background: "#1C1C2E", border: "1px solid #2E2E45", borderRadius: 99, padding: "6px 12px", fontSize: 13, color: "#C0C0DC" }}>{c}</span>)}
        </div>
        <a href="/?start=1" style={PUB.btn()}>Practise free</a>
      </Section>

      <Section title="Other topics">
        <div style={{ display: "flex", flexWrap: "wrap", gap: 10 }}>
          {TOPICS.filter(t => t.slug !== topic.slug).map(t => <a key={t.slug} href={"/o-level-maths/" + t.slug} style={PUB.link}>{t.name}</a>)}
        </div>
      </Section>
      <p style={{ ...PUB.p, fontSize: 12, color: "#8888AA", marginTop: 24 }}>This guide is an original summary for revision. Check the official Cambridge syllabus for your exam year.</p>
    </PublicLayout>
  );
}

const PUBLIC_ROUTES = {
  "/cambridge-o-level-mathematics": HubPage,
  "/how-it-works": HowItWorksPage,
  "/for-schools": ForSchoolsPage,
  "/about": AboutPage,
  "/contact": ContactPage,
  "/faq": FaqPage
};

export default function App() {
  const legalPath = window.location.pathname.replace(/\/+$/, "");
  if (legalPath === "/privacy") return <LegalPage kind="privacy" />;
  if (legalPath === "/terms") return <LegalPage kind="terms" />;
  const PublicPage = PUBLIC_ROUTES[legalPath];
  if (PublicPage) return <PublicPage />;
  if (TOPIC_ROUTES[legalPath]) return <TopicPage topic={TOPIC_ROUTES[legalPath]} />;
  return (
    <ErrorBoundary>
      <AppInner />
      <LimitModal />
    </ErrorBoundary>
  );
}
