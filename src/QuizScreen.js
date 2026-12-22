import { useState, useEffect } from "react";

export default function QuizScreen({ plan, books, dc, getToken, onBack, onXp }) {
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
