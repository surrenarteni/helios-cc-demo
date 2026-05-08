// app.jsx — live-data-driven root + 5-stage routing
const { TopBar, Upload, Kb, Draft, Review, Export, TweaksPanel, useTweaks, TweakSection, TweakRadio } = window;

const TWEAK_DEFAULTS = /*EDITMODE-BEGIN*/{ "density": "comfortable" }/*EDITMODE-END*/;

const App = () => {
  const [t, setTweak] = useTweaks(TWEAK_DEFAULTS);
  const [stage, setStage] = React.useState("ingest");
  const [activeQ, setActiveQ] = React.useState(null);
  const [liveData, setLiveData] = React.useState({ ...window.QData });
  const [runStatus, setRunStatus] = React.useState("idle"); // idle | running | done | error
  const [errorMsg, setErrorMsg] = React.useState(null);

  React.useEffect(() => {
    document.documentElement.setAttribute("data-density", t.density);
  }, [t.density]);

  // Fetch KB and default questions from server on mount
  React.useEffect(() => {
    Promise.all([
      fetch("/api/kb").then(r => r.json()),
      fetch("/api/questions").then(r => r.json()),
    ]).then(([kb, questions]) => {
      // Build QUESTIONS for the UI (add fields the UI expects)
      const uiQuestions = questions.map(q => ({
        ...q,
        q: q.text,                 // alias — screen-draft reads q.q
        confidence: null,
        sources: 0,
        tool_calls: 0,
        turns: 0,
        time: 0,
        calls: [],
        answer: null,
        src_titles: [],
        cites: [],
        flags: [],
        status: "pending",         // pending | active | done | error
      }));

      const catCounts = { technical: 0, compliance: 0, pricing: 0, "company-info": 0 };
      questions.forEach(q => { if (catCounts[q.category] !== undefined) catCounts[q.category]++; });

      const newData = {
        ...window.QData,
        RFP: { ...window.QData.RFP, questions: questions.length },
        CATEGORIES: window.QData.CATEGORIES.map(c => ({ ...c, n: catCounts[c.id] || 0 })),
        KB: kb,
        QUESTIONS: uiQuestions,
      };
      window.QData = newData;
      setLiveData(newData);
      if (uiQuestions.length > 0) setActiveQ(uiQuestions[0].id);
    }).catch(err => console.error("Failed to load initial data:", err));
  }, []);

  const handleRun = React.useCallback((customQuestions) => {
    setRunStatus("running");
    setStage("kb");

    const body = customQuestions ? { questions: customQuestions } : {};

    // Seed liveData with custom questions immediately so SSE handlers can findIndex correctly
    if (customQuestions) {
      const uiQuestions = customQuestions.map(q => ({
        ...q,
        q: q.text,
        confidence: null,
        sources: 0,
        tool_calls: 0,
        turns: 0,
        time: 0,
        calls: [],
        answer: null,
        src_titles: [],
        cites: [],
        flags: [],
        status: "pending",
      }));
      const newData = {
        ...window.QData,
        QUESTIONS: uiQuestions,
        RFP: { ...window.QData.RFP, questions: customQuestions.length },
      };
      window.QData = newData;
      setLiveData(newData);
      if (uiQuestions.length > 0) setActiveQ(uiQuestions[0].id);
    }

    fetch("/api/run", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    })
    .then(r => r.json())
    .then(({ job_id }) => {
      const evtSource = new EventSource(`/api/stream/${job_id}`);

      evtSource.onmessage = (event) => {
        const msg = JSON.parse(event.data);

        if (msg.type === "ping") return;

        if (msg.type === "error") {
          setErrorMsg(msg.message);
          setRunStatus("error");
          evtSource.close();
          return;
        }

        setLiveData(prev => {
          const next = { ...prev, QUESTIONS: [...prev.QUESTIONS] };

          if (msg.type === "question_start") {
            const qi = next.QUESTIONS.findIndex(q => q.id === msg.question_id);
            if (qi >= 0) {
              next.QUESTIONS[qi] = { ...next.QUESTIONS[qi], status: "active" };
              setActiveQ(msg.question_id);
              setStage("draft");
            }
          }

          if (msg.type === "tool_call") {
            const qi = next.QUESTIONS.findIndex(q => q.id === msg.question_id);
            if (qi >= 0) {
              const q = next.QUESTIONS[qi];
              next.QUESTIONS[qi] = {
                ...q,
                calls: [...(q.calls || []), { q: msg.query, cat: msg.category, hits: msg.hits, picked: msg.picked }],
              };
            }
          }

          if (msg.type === "question_done") {
            const qi = next.QUESTIONS.findIndex(q => q.id === msg.question_id);
            if (qi >= 0) {
              const a = msg.answer;
              next.QUESTIONS[qi] = {
                ...next.QUESTIONS[qi],
                status: a.error ? "error" : "done",
                confidence: a.confidence || "low",
                sources: (a.sources || []).length,
                tool_calls: a._meta?.tool_calls || 0,
                turns: a._meta?.turns || 0,
                time: a._meta?.time_s || 0,
                answer: a.answer || "",
                src_titles: a.sources || [],
                flags: a.flags || [],
                // Keep calls already accumulated from tool_call events
              };
            }
          }

          if (msg.type === "draft_complete") {
            // All questions done — questions already updated above
          }

          if (msg.type === "review_start") {
            setStage("review");
          }

          if (msg.type === "review_done") {
            next.REVIEW = msg.review;
          }

          if (msg.type === "all_done") {
            next.REVIEW = msg.review;
            next.EVALS = msg.evals;
            next.TIMING = msg.timing;
            setStage("export");
            setRunStatus("done");
            evtSource.close();
          }

          window.QData = next;
          return next;
        });
      };

      evtSource.onerror = () => {
        setErrorMsg("Connection to server lost");
        setRunStatus("error");
        evtSource.close();
      };
    })
    .catch(err => {
      setErrorMsg(String(err));
      setRunStatus("error");
    });
  }, []);

  const screen = (() => {
    switch (stage) {
      case "ingest": return <Upload data={liveData} onNav={setStage} onRun={handleRun} runStatus={runStatus}/>;
      case "kb":     return <Kb data={liveData} onNav={setStage}/>;
      case "draft":  return <Draft data={liveData} activeQId={activeQ} onSelectQ={setActiveQ} onNav={setStage} runStatus={runStatus}/>;
      case "review": return <Review data={liveData} onNav={setStage} onSelectQ={setActiveQ} onJumpDraft={() => setStage("draft")}/>;
      case "export": return <Export data={liveData}/>;
      default:       return <Draft data={liveData} activeQId={activeQ} onSelectQ={setActiveQ} onNav={setStage} runStatus={runStatus}/>;
    }
  })();

  return (
    <div className="app2">
      <TopBar stage={stage} onStage={setStage}/>
      {errorMsg && (
        <div style={{background:"#ef6348",color:"#fff",padding:"8px 22px",fontSize:"12.5px",display:"flex",justifyContent:"space-between",alignItems:"center"}}>
          <span>Pipeline error: {errorMsg}</span>
          <button onClick={() => setErrorMsg(null)} style={{background:"transparent",border:"0",color:"#fff",cursor:"pointer",fontSize:"16px"}}>x</button>
        </div>
      )}
      <main className="app2__main">{screen}</main>
      <TweaksPanel title="Tweaks">
        <TweakSection label="Density">
          <TweakRadio label="" value={t.density} onChange={v => setTweak("density", v)}
            options={[{ value: "compact", label: "Compact" }, { value: "comfortable", label: "Cosy" }]}/>
        </TweakSection>
      </TweaksPanel>
    </div>
  );
};

ReactDOM.createRoot(document.getElementById("root")).render(<App/>);
