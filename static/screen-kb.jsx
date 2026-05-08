// screen-kb.jsx — Step 2: Index KB screen
// Accepts { data, onNav } props.

const Kb = ({ data, onNav }) => {
  const { KB, CATEGORIES } = data;

  const [activeCat, setActiveCat] = React.useState(null);
  const [indexedCount, setIndexedCount] = React.useState(0);
  const timerRef = React.useRef(null);

  // Animate indexing rows one-by-one
  React.useEffect(() => {
    if (KB.length === 0) return;
    setIndexedCount(0);
    let count = 0;
    timerRef.current = setInterval(() => {
      count++;
      setIndexedCount(count);
      if (count >= KB.length) {
        clearInterval(timerRef.current);
        // Auto-advance after a short delay so the user sees all done
        setTimeout(() => {
          if (onNav) onNav("draft");
        }, 1200);
      }
    }, 320);
    return () => clearInterval(timerRef.current);
  }, [KB.length, onNav]);

  const filteredKb = activeCat
    ? KB.filter(k => k.category === activeCat)
    : KB;

  // Category counts from KB entries
  const catCounts = {};
  KB.forEach(k => { catCounts[k.category] = (catCounts[k.category] || 0) + 1; });

  const totalChunks = KB.reduce((s, k) => s + (k.chunks || 0), 0);
  const categories = [...new Set(KB.map(k => k.category))];

  return (
    <div className="ing fade-in">
      <div className="ing__head">
        <div>
          <div className="eyebrow">Step 2 of 5 — Index</div>
          <h1 className="ing__h">
            Load knowledge base
            <span className="mono"> / {KB.length} docs</span>
          </h1>
          <p className="ing__sub">
            Indexing Helios Security knowledge base — platform docs, compliance registers, pricing sheets, and past RFP responses.
            The agent's <span className="mono">search_kb</span> tool will query these during drafting.
          </p>
        </div>

        <div className="ing__doc">
          <div className="ing__doc-eye">Knowledge Base</div>
          <div className="ing__doc-name">Helios KB v1.0</div>
          <div className="ing__doc-bars">
            {[1,2,3,4,5,6,7].map(i => <i key={i}/>)}
          </div>
        </div>
      </div>

      {/* Progress bar */}
      <div className="ing__bar">
        <div className="ing__bar-track">
          <i style={{ width: `${KB.length > 0 ? (indexedCount / KB.length) * 100 : 0}%` }}/>
        </div>
        <div className="ing__bar-meta">
          <span className="mono">{indexedCount}/{KB.length} docs</span>
          {indexedCount < KB.length && <span className="pulse"/>}
          {indexedCount >= KB.length && KB.length > 0 && (
            <span style={{color:"var(--q-turquoise)",display:"inline-flex"}}>{Icons.check}</span>
          )}
        </div>
      </div>

      <div className="kb__grid">
        {/* KB docs table */}
        <div style={{gridColumn:"1 / -1"}}>
          <div className="kb__docs">
            <div className="kb__docs-h">
              <span className="eyebrow" style={{fontSize:"9.5px",letterSpacing:"0.06em",textTransform:"uppercase",color:"var(--fg-subtle)"}}>Document</span>
              <span className="eyebrow" style={{fontSize:"9.5px",letterSpacing:"0.06em",textTransform:"uppercase",color:"var(--fg-subtle)"}}>Category</span>
              <span className="eyebrow" style={{fontSize:"9.5px",letterSpacing:"0.06em",textTransform:"uppercase",color:"var(--fg-subtle)",textAlign:"right"}}>Chunks</span>
              <span className="eyebrow" style={{fontSize:"9.5px",letterSpacing:"0.06em",textTransform:"uppercase",color:"var(--fg-subtle)"}}>Status</span>
            </div>
            <ul className="kb__rows">
              {KB.length === 0 && (
                <li className="kb__row kb__row--empty">
                  <span className="subtle">Loading knowledge base…</span>
                </li>
              )}
              {KB.map((doc, i) => {
                const indexed = i < indexedCount;
                const live = i === indexedCount;
                return (
                  <li key={doc.id} className={`kb__row ${live ? "kb__row--live" : ""} ${!indexed && !live ? "kb__row--todo" : ""}`}>
                    <div className="kb__row-name">
                      <span className="kb__row-id">{doc.id}</span>
                      <span>{doc.title}</span>
                    </div>
                    <span className="kb__row-cat">{doc.category}</span>
                    <span className="kb__row-chunks">{doc.chunks}</span>
                    <div className="kb__row-state">
                      {indexed && (
                        <span className="kb__tick">{Icons.check}</span>
                      )}
                      {live && <span className="pulse"/>}
                      {indexed ? "Indexed" : live ? "Indexing…" : "Queued"}
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>
        </div>

        {/* Summary stats */}
        <div className="kb__sums" style={{gridColumn:"1 / -1",marginTop:"4px"}}>
          <div className="kb__sum">
            <div className="eyebrow">Total docs</div>
            <div className="kb__sum-v">{KB.length}</div>
          </div>
          <div className="kb__sum">
            <div className="eyebrow">Total chunks</div>
            <div className="kb__sum-v">{totalChunks}</div>
          </div>
          <div className="kb__sum">
            <div className="eyebrow">Categories</div>
            <div className="kb__sum-v">{categories.length}</div>
          </div>
          <div className="kb__sum">
            <div className="eyebrow">Indexed</div>
            <div className="kb__sum-v">{indexedCount}</div>
          </div>
        </div>
      </div>
    </div>
  );
};

window.Kb = Kb;
