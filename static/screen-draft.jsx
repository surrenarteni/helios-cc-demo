// screen-draft.jsx — Step 3: Per-question agent loop / Draft screen
// Accepts { data, activeQId, onSelectQ, onNav, runStatus } props.

// AnswerWithCites renders plain text — if the answer has inline [n] citation markers
// they are highlighted as clickable chips; otherwise text renders as-is.
const AnswerWithCites = ({ text, cites, onCite, activeCite }) => {
  if (!text) return null;
  // Split on [n] markers
  const parts = text.split(/(\[\d+\])/g);
  if (parts.length <= 1) {
    // No citation markers — render plain
    return <p className="dr__answer">{text}</p>;
  }
  return (
    <p className="dr__answer">
      {parts.map((part, i) => {
        const m = part.match(/^\[(\d+)\]$/);
        if (!m) return part;
        const n = Number(m[1]);
        const cite = cites && cites[n - 1];
        if (!cite) return <span key={i} style={{color:"var(--fg-subtle)"}}>{part}</span>;
        const isOn = activeCite === n;
        return (
          <span key={i} className="dr__cite-wrap">
            <button
              className={`dr__cite${isOn ? " dr__cite--on" : ""}`}
              onClick={() => onCite(isOn ? null : n)}
            >
              {n}
            </button>
            {isOn && (
              <span className="dr__pop">
                <span className="dr__pop-h">
                  <span className="dr__pop-id">[{n}]</span>
                  <span className="dr__pop-src">{cite.source}</span>
                  <button className="dr__pop-x" onClick={() => onCite(null)}>{Icons.x}</button>
                </span>
                <em className="dr__pop-q">{cite.content ? cite.content.slice(0, 200) + "…" : cite.source}</em>
              </span>
            )}
          </span>
        );
      })}
    </p>
  );
};

// ToolCallRow — collapsible row for a single search_kb call
const ToolCallRow = ({ call, index, done, live }) => {
  const [open, setOpen] = React.useState(false);
  const cls = `tc ${done ? "tc--done" : live ? "tc--live" : ""}`;
  return (
    <li className={cls}>
      <button className="tc__head" onClick={() => setOpen(v => !v)}>
        <span className="tc__bullet">
          {done ? Icons.check : live ? <span className="pulse"/> : (index + 1)}
        </span>
        <span className="tc__fn">search_kb</span>
        <span className="tc__args">
          <span className="tc__arg-k">query=</span>
          <span className="tc__arg-v">{call.q}</span>
          {call.cat && (
            <>
              <span className="tc__arg-k" style={{marginLeft:"6px"}}>cat=</span>
              <span className="tc__arg-v">{call.cat}</span>
            </>
          )}
        </span>
        <span className="tc__result">
          {done && (
            <>
              <b>{call.hits}</b> hits · picked <span className="dr__call-pick mono">{call.picked}</span>
            </>
          )}
          {live && <span style={{color:"var(--fg-subtle)"}}>searching…</span>}
        </span>
        <span className="tc__chev" style={{transform: open ? "rotate(90deg)" : "none"}}>
          {Icons.chevron}
        </span>
      </button>
      {open && (
        <div className="tc__body">
          <div className="tc__args-full">
            {JSON.stringify({ query: call.q, category: call.cat, hits: call.hits, picked: call.picked }, null, 2)}
          </div>
        </div>
      )}
    </li>
  );
};

// ConfBadge
const ConfBadge = ({ level }) => {
  if (!level) return null;
  return (
    <span className={`conf conf--${level}`}>
      <span className="dot"/>
      {level}
    </span>
  );
};

const Draft = ({ data, activeQId, onSelectQ, onNav, runStatus }) => {
  const { QUESTIONS } = data;
  const [activeCite, setActiveCite] = React.useState(null);

  // Find the active question
  const activeQ = QUESTIONS.find(q => q.id === activeQId) || QUESTIONS[0] || null;

  // For the tool-call animation: if the question is still active (agent running),
  // show calls as they arrive live. If done, show all as completed.
  const getCallState = (q, callIndex) => {
    if (!q) return { done: false, live: false };
    if (q.status === "done" || q.status === "error") {
      return { done: true, live: false };
    }
    if (q.status === "active") {
      // The last call in the list is the one currently executing
      const isLast = callIndex === (q.calls || []).length - 1;
      return { done: !isLast, live: isLast };
    }
    return { done: false, live: false };
  };

  const doneCount = QUESTIONS.filter(q => q.status === "done" || q.status === "error").length;
  const totalCount = QUESTIONS.length;

  return (
    <div className="dr fade-in">
      <div className="dr__head">
        <div className="eyebrow">Step 3 of 5 — Draft</div>
        <h1 className="ing__h">
          Per-question agent loop
          <span className="mono"> / {doneCount}/{totalCount} answered</span>
        </h1>
        <p className="ing__sub">
          Each question runs an independent agentic loop. The agent calls <span className="mono">search_kb</span> to
          retrieve relevant knowledge base entries, then drafts a structured answer with citations and confidence level.
        </p>
      </div>

      <div className="dr__grid">
        {/* Question list */}
        <div className="dr__qs">
          <div className="dr__qs-h">
            <span className="eyebrow">Questions</span>
            <span style={{fontSize:"11px",color:"var(--fg-muted)"}}>{doneCount}/{totalCount}</span>
          </div>
          <ul>
            {QUESTIONS.map(q => (
              <li
                key={q.id}
                className={`dr__q ${q.id === activeQId ? "dr__q--on" : ""}`}
                onClick={() => onSelectQ(q.id)}
              >
                <div className="dr__q-top">
                  <span className="dr__q-id">{q.id}</span>
                  <span className="dr__q-cat">{q.category}</span>
                  {q.status === "active" && <span className="pulse" style={{marginLeft:"auto"}}/>}
                  {(q.status === "done" || q.status === "error") && (
                    <span style={{marginLeft:"auto",color:q.status==="error"?"var(--q-coral)":"var(--q-turquoise)",display:"inline-flex"}}>
                      {q.status === "error" ? Icons.warn : Icons.check}
                    </span>
                  )}
                </div>
                <div className="dr__q-body">{q.q || q.text}</div>
                <div className="dr__q-meta">
                  {q.confidence && <ConfBadge level={q.confidence}/>}
                  {q.tool_calls > 0 && (
                    <span>{q.tool_calls} tool call{q.tool_calls !== 1 ? "s" : ""}</span>
                  )}
                  {q.time > 0 && <span>{q.time}s</span>}
                </div>
              </li>
            ))}
            {QUESTIONS.length === 0 && (
              <li style={{padding:"20px 12px",color:"var(--fg-subtle)",fontSize:"12.5px"}}>
                Waiting for pipeline to start…
              </li>
            )}
          </ul>
        </div>

        {/* Work area */}
        <div className="dr__work">
          {!activeQ ? (
            <div style={{padding:"24px",color:"var(--fg-subtle)",textAlign:"center"}}>
              Select a question to view details
            </div>
          ) : (
            <>
              {/* Question header */}
              <div className="dr__qhead">
                <div className="dr__qhead-meta">
                  <b>{activeQ.id}</b>
                  <span className="dr__sep"/>
                  <span className="mono">{activeQ.category}</span>
                  {activeQ.status === "active" && (
                    <>
                      <span className="dr__sep"/>
                      <span className="pulse"/>
                      <span style={{color:"var(--fg-muted)"}}>agent running</span>
                    </>
                  )}
                  {(activeQ.status === "done" || activeQ.status === "error") && (
                    <>
                      <span className="dr__sep"/>
                      <span style={{color:activeQ.status==="error"?"var(--q-coral)":"var(--q-turquoise)",display:"inline-flex"}}>
                        {activeQ.status === "error" ? Icons.warn : Icons.check}
                      </span>
                      <span>{activeQ.status === "error" ? "Error" : "Done"}</span>
                    </>
                  )}
                  <ConfBadge level={activeQ.confidence}/>
                  <button
                    className="btn btn--ghost btn--sm dr__replay"
                    onClick={() => {}}
                    title="Re-run this question (not implemented in live mode)"
                    disabled
                  >
                    {Icons.refresh}
                  </button>
                </div>
                <p className="dr__qhead-q">{activeQ.q || activeQ.text}</p>
              </div>

              {/* Tool calls section */}
              {(activeQ.calls && activeQ.calls.length > 0) && (
                <div className="dr__sec">
                  <div className="dr__sec-h">
                    <span className="eyebrow">Tool calls</span>
                    <span style={{color:"var(--fg-subtle)",fontSize:"11px"}}>search_kb</span>
                  </div>
                  <ul className="tc__list">
                    {activeQ.calls.map((call, i) => {
                      const { done, live } = getCallState(activeQ, i);
                      return (
                        <ToolCallRow key={i} call={call} index={i} done={done} live={live}/>
                      );
                    })}
                  </ul>
                </div>
              )}

              {/* Waiting state — agent running but no calls yet */}
              {activeQ.status === "active" && (!activeQ.calls || activeQ.calls.length === 0) && (
                <div className="dr__sec">
                  <div className="dr__sec-h">
                    <span className="eyebrow">Tool calls</span>
                    <span className="pulse" style={{marginLeft:"8px"}}/>
                  </div>
                  <p className="dr__answer dr__answer--wait">Agent is preparing to search the knowledge base…</p>
                </div>
              )}

              {/* Answer section */}
              {activeQ.answer && (
                <div className="dr__sec">
                  <div className="dr__sec-h">
                    <span className="eyebrow">Answer</span>
                    {activeQ.confidence && <ConfBadge level={activeQ.confidence}/>}
                  </div>
                  <AnswerWithCites
                    text={activeQ.answer}
                    cites={(activeQ.src_titles || []).map(s => ({ source: s, content: "" }))}
                    onCite={setActiveCite}
                    activeCite={activeCite}
                  />
                  {/* Source chips */}
                  {activeQ.src_titles && activeQ.src_titles.length > 0 && (
                    <div className="dr__answer-meta">
                      {activeQ.src_titles.map((src, i) => (
                        <button
                          key={i}
                          className={`dr__src-chip ${activeCite === i + 1 ? "dr__src-chip--on" : ""}`}
                          onClick={() => setActiveCite(activeCite === i + 1 ? null : i + 1)}
                        >
                          <span className="dr__src-n">[{i + 1}]</span>
                          <span>{src}</span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* Flags */}
              {activeQ.flags && activeQ.flags.length > 0 && (
                <div className="dr__sec">
                  {activeQ.flags.map((f, i) => (
                    <div key={i} style={{
                      background:"rgba(239,99,72,0.09)",color:"#b3361b",
                      padding:"8px 12px",fontSize:"12px",display:"flex",gap:"8px",alignItems:"center"
                    }}>
                      {Icons.warn}<span>{f}</span>
                    </div>
                  ))}
                </div>
              )}

              {/* Pending state */}
              {activeQ.status === "pending" && (
                <div className="dr__sec">
                  <p className="dr__answer dr__answer--wait">
                    Waiting for earlier questions to complete…
                  </p>
                </div>
              )}

              {/* Footer */}
              <div className="dr__foot">
                <div className="dr__foot-actions">
                  <button className="btn btn--ghost btn--sm" disabled>
                    {Icons.edit}<span>Edit answer</span>
                  </button>
                </div>
                {runStatus === "done" && (
                  <button className="btn btn--primary btn--sm" onClick={() => onNav("review")}>
                    <span>Review consistency</span>{Icons.arrow}
                  </button>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

window.Draft = Draft;
