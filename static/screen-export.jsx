// screen-export.jsx — Step 5: Export screen
// Accepts { data } prop.

const Export = ({ data }) => {
  const { QUESTIONS, REVIEW, EVALS, TIMING, RFP } = data;

  const [tab, setTab] = React.useState("evals");
  const [copied, setCopied] = React.useState(false);

  const passCount = EVALS.filter(e => e.pass).length;
  const failCount = EVALS.filter(e => !e.pass).length;
  const totalTime = TIMING.reduce((s, t) => s + (t.t || 0), 0);
  const doneCount = QUESTIONS.filter(q => q.status === "done").length;

  const exportObj = {
    rfp_id: RFP.id,
    vendor: RFP.vendor,
    exported_at: new Date().toISOString(),
    questions: QUESTIONS.map(q => ({
      id: q.id,
      category: q.category,
      question: q.q || q.text,
      answer: q.answer || "",
      sources: q.src_titles || [],
      confidence: q.confidence || "low",
      flags: q.flags || [],
      meta: {
        tool_calls: q.tool_calls || 0,
        turns: q.turns || 0,
        time_s: q.time || 0,
      }
    })),
    review: REVIEW,
    evals: EVALS,
    timing: TIMING,
  };

  const jsonStr = JSON.stringify(exportObj, null, 2);

  const handleCopy = () => {
    navigator.clipboard.writeText(jsonStr).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }).catch(() => {
      // Fallback for environments without clipboard API
      const el = document.createElement("textarea");
      el.value = jsonStr;
      document.body.appendChild(el);
      el.select();
      document.execCommand("copy");
      document.body.removeChild(el);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  };

  const handleDownload = () => {
    const blob = new Blob([jsonStr], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${RFP.id || "rfp"}-responses.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const maxTime = Math.max(...TIMING.map(t => t.t || 0), 1);

  return (
    <div className="ex fade-in">
      <div className="ex__head">
        <div>
          <div className="eyebrow">Step 5 of 5 — Export</div>
          <h1 className="ing__h">
            Export RFP responses
            <span className="mono"> / {RFP.id}</span>
          </h1>
          <p className="ing__sub">
            Review eval results, timing breakdown, and export the structured JSON for downstream use.
          </p>
        </div>
        <div style={{display:"flex",gap:"8px",alignItems:"flex-start",paddingTop:"8px"}}>
          <button className="btn btn--primary" onClick={handleCopy}>
            {Icons.share}
            <span>{copied ? "Copied!" : "Copy JSON"}</span>
          </button>
          <button className="btn" onClick={handleDownload}>
            {Icons.download}
            <span>Download</span>
          </button>
        </div>
      </div>

      {/* Summary stats */}
      <div className="ex__sums">
        <div className="ex__sum">
          <div className="eyebrow">Answered</div>
          <div className="ex__sum-v">{doneCount}/{QUESTIONS.length}</div>
        </div>
        <div className="ex__sum">
          <div className="eyebrow">Evals passing</div>
          <div className="ex__sum-v" style={{color: failCount > 0 ? "var(--q-coral)" : "var(--q-turquoise)"}}>
            {passCount}/{EVALS.length}
          </div>
        </div>
        <div className="ex__sum">
          <div className="eyebrow">Total time</div>
          <div className="ex__sum-v">{totalTime.toFixed(1)}s</div>
        </div>
        <div className="ex__sum">
          <div className="eyebrow">Review status</div>
          <div className="ex__sum-v" style={{fontSize:"16px",paddingTop:"6px"}}>
            {REVIEW.status === "clean" ? (
              <span style={{color:"var(--q-turquoise)",display:"inline-flex",gap:"6px",alignItems:"center"}}>
                {Icons.check} Clean
              </span>
            ) : (
              <span style={{color:"var(--q-coral)",display:"inline-flex",gap:"6px",alignItems:"center"}}>
                {Icons.warn} Issues
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="ex__tabs">
        {[
          { id: "evals",   label: "Eval results" },
          { id: "timing",  label: "Timing" },
          { id: "json",    label: "JSON preview" },
        ].map(t => (
          <button
            key={t.id}
            className={`ex__tab ${tab === t.id ? "ex__tab--on" : ""}`}
            onClick={() => setTab(t.id)}
          >
            {t.label}
          </button>
        ))}
        <div className="ex__tabs-spacer"/>
      </div>

      {/* Tab content */}
      {tab === "evals" && (
        <div className="ex__grid">
          <div>
            <div className="ex__sec-h">
              <div className="eyebrow">Assertion checks</div>
            </div>
            <div className="ex__evals">
              <ul>
                {EVALS.length === 0 && (
                  <li style={{padding:"16px 0",color:"var(--fg-subtle)",fontSize:"12.5px",textAlign:"center"}}>
                    Evals not yet available
                  </li>
                )}
                {EVALS.map((ev, i) => (
                  <li key={ev.id || i} className={`ex__eval ${ev.pass ? "ex__eval--pass" : "ex__eval--fail"}`}>
                    <span className="ex__eval-mark">
                      {ev.pass ? Icons.check : Icons.x}
                    </span>
                    <span className="ex__eval-id mono">{ev.id}</span>
                    <span className="ex__eval-lbl">{ev.label}</span>
                    <span className="ex__eval-scope">{ev.per_q ? "per-q" : "suite"}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Per-question confidence summary */}
          <div>
            <div className="ex__sec-h">
              <div className="eyebrow">Confidence summary</div>
            </div>
            <div className="ex__evals">
              <ul>
                {QUESTIONS.length === 0 && (
                  <li style={{padding:"16px 0",color:"var(--fg-subtle)",fontSize:"12.5px",textAlign:"center"}}>
                    No questions yet
                  </li>
                )}
                {QUESTIONS.map((q, i) => (
                  <li key={q.id || i} className="ex__eval" style={{gridTemplateColumns:"28px 1fr 80px"}}>
                    <span className="ex__eval-id mono">{q.id}</span>
                    <span className="ex__eval-lbl" style={{
                      display:"-webkit-box",WebkitLineClamp:1,WebkitBoxOrient:"vertical",overflow:"hidden",
                      fontSize:"11.5px"
                    }}>
                      {q.q || q.text}
                    </span>
                    <span className={`conf conf--${q.confidence || "low"}`} style={{justifySelf:"end"}}>
                      <span className="dot"/>
                      {q.confidence || "—"}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      )}

      {tab === "timing" && (
        <div style={{maxWidth:"560px"}}>
          <div className="ex__sec-h">
            <div className="eyebrow">Pipeline timing</div>
          </div>
          <div className="ex__timing">
            <ul>
              {TIMING.length === 0 && (
                <li style={{padding:"16px 0",color:"var(--fg-subtle)",fontSize:"12.5px",textAlign:"center"}}>
                  Timing not yet available
                </li>
              )}
              {TIMING.map((t, i) => (
                <li key={i} className="ex__t">
                  <span>{t.step}</span>
                  <div className="ex__t-bar">
                    <i style={{width:`${(t.t / maxTime) * 100}%`}}/>
                  </div>
                  <span className="ex__t-v">{t.t}s</span>
                </li>
              ))}
            </ul>
            {TIMING.length > 0 && (
              <div className="ex__t-total">
                <span>Total</span>
                <span>{totalTime.toFixed(1)}s</span>
              </div>
            )}
          </div>
        </div>
      )}

      {tab === "json" && (
        <div>
          <div className="ex__sec-h" style={{display:"flex",justifyContent:"space-between",alignItems:"center"}}>
            <div className="eyebrow">JSON export</div>
            <button className="btn btn--sm" onClick={handleCopy}>
              {Icons.share}<span>{copied ? "Copied!" : "Copy"}</span>
            </button>
          </div>
          <pre className="ex__json">{jsonStr}</pre>
        </div>
      )}
    </div>
  );
};

window.Export = Export;
