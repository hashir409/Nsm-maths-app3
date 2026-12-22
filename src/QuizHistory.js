import { useState, useEffect } from "react";

export default function QuizHistory({ supabase }) {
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
  }, [supabase]);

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
