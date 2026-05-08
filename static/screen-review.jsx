// screen-review.jsx — Step 4: Consistency review screen
// Accepts { data, onNav, onSelectQ, onJumpDraft } props.

const Review = ({ data, onNav, onSelectQ, onJumpDraft }) => {
  const { REVIEW, QUESTIONS } = data;

  const [openIssue, setOpenIssue] = React.useState(null);

  const issues = REVIEW.issues || [];
  const isWaiting = !REVIEW || REVIEW.issues === undefined;
  const isClean = REVIEW.status === "clean";

  const issueCount = issues.length;
  const warnCount = issues.filter(iss => iss.type === "inconsistency" || iss.type === "contradiction").length;

  const getTypeClass = (type) => {
    if (!type) return "";
    const t = type.toLowerCase();
    if (t.includes("inconsist") || t.includes("contradict")) return "rv__type--inconsistency";
    return "rv__type--missing_info";
  };

  const getTypeIcon = (type) => {
    if (!type) return Icons.warn;
    const t = type.toLowerCase();
    if (t.includes("inconsist") || t.includes("contradict")) return Icons.warn;
    return Icons.bolt;
  };

  return (
    <div className="rv fade-in">
      <div className="rv__head">
        <div>
          <div className="eyebrow">Step 4 of 5 — Review</div>
          <h1 className="ing__h">Consistency check</h1>
          <p className="ing__sub">
            Cross-answer review for contradictions, data mismatches, and tone inconsistencies.
            Issues are flagged with suggested fixes.
          </p>
        </div>

        {/* Status pill */}
        <div className="rv__status">
          {isWaiting ? (
            <span className="rv__status-pill rv__status-pill--ok">
              <span className="pulse"/>
              <span>Reviewing…</span>
            </span>
          ) : isClean ? (
            <span className="rv__status-pill rv__status-pill--ok">
              <span className="dot"/>
              <span>All clear</span>
            </span>
          ) : (
            <span className="rv__status-pill rv__status-pill--warn">
              <span className="dot"/>
              <span>Issues found</span>
            </span>
          )}
          <div className="rv__status-counts">
            <b>{issueCount}</b> issue{issueCount !== 1 ? "s" : ""} found
            {warnCount > 0 && (
              <>
                <span style={{color:"var(--border-subtle)"}}>·</span>
                <b>{warnCount}</b> inconsistenc{warnCount !== 1 ? "ies" : "y"}
              </>
            )}
          </div>
        </div>
      </div>

      {/* Overall summary */}
      <div className="rv__overall">
        <div className="eyebrow">Overall assessment</div>
        {isWaiting ? (
          <div style={{display:"flex",alignItems:"center",gap:"10px",padding:"12px 0"}}>
            <span className="pulse"/>
            <span style={{color:"var(--fg-muted)"}}>Running consistency review across all answers…</span>
          </div>
        ) : (
          <p>{REVIEW.overall || "No assessment available."}</p>
        )}
      </div>

      {/* Issues list */}
      {!isWaiting && issues.length > 0 && (
        <ul className="rv__issues">
          {issues.map((iss, i) => {
            const isOpen = openIssue === i;
            const qIds = iss.qs || [];
            return (
              <li key={i} className="rv__issue">
                <button
                  className="rv__issue-h"
                  onClick={() => setOpenIssue(isOpen ? null : i)}
                >
                  <span className={`rv__type ${getTypeClass(iss.type)}`}>
                    {getTypeIcon(iss.type)}
                    <span>{iss.type || "issue"}</span>
                  </span>
                  <span className="rv__issue-qs">
                    {qIds.map((qid, qi) => (
                      <React.Fragment key={qid}>
                        {qi > 0 && <span className="rv__qarrow">{Icons.arrow}</span>}
                        <span className="rv__qchip mono">{qid}</span>
                      </React.Fragment>
                    ))}
                  </span>
                  <span className="rv__issue-summary">{iss.description}</span>
                  <span className="rv__chev" style={{transform: isOpen ? "rotate(90deg)" : "none"}}>
                    {Icons.chevron}
                  </span>
                </button>

                {isOpen && (
                  <div className="rv__issue-body">
                    <div className="rv__panel">
                      <div className="eyebrow">Description</div>
                      <p>{iss.description}</p>
                    </div>
                    {iss.fix && (
                      <div className="rv__panel">
                        <div className="eyebrow">Suggested fix</div>
                        <p>{iss.fix}</p>
                      </div>
                    )}
                    {qIds.length > 0 && (
                      <div className="rv__panel rv__panel--qs">
                        <div className="eyebrow">Affected questions</div>
                        {qIds.map(qid => {
                          const q = QUESTIONS.find(q => q.id === qid);
                          if (!q) return null;
                          return (
                            <div key={qid} className="rv__q">
                              <div className="rv__q-h">
                                <span className="mono">{q.id}</span>
                                <span className="subtle">{q.category}</span>
                                <button
                                  className="btn btn--ghost btn--sm"
                                  onClick={() => { if (onSelectQ) onSelectQ(q.id); if (onJumpDraft) onJumpDraft(); }}
                                >
                                  <span>View answer</span>{Icons.arrow}
                                </button>
                              </div>
                              <p className="rv__q-q">{q.q || q.text}</p>
                              {q.answer && (
                                <p className="rv__q-a">{q.answer}</p>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}

      {/* No issues */}
      {!isWaiting && issues.length === 0 && (
        <div className="rv__overall" style={{textAlign:"center",padding:"28px 18px"}}>
          <span style={{color:"var(--q-turquoise)",display:"inline-flex",marginBottom:"8px"}}>{Icons.check}</span>
          <p style={{margin:0,color:"var(--fg-muted)"}}>No consistency issues found across all answers.</p>
        </div>
      )}

      {/* Footer */}
      <div className="rv__foot">
        <button className="btn btn--ghost btn--sm" onClick={onJumpDraft}>
          {Icons.arrow && <span style={{transform:"rotate(180deg)",display:"inline-flex"}}>{Icons.chevron}</span>}
          <span>Back to draft</span>
        </button>
        <button className="btn btn--primary btn--sm" onClick={() => onNav("export")}>
          <span>Export</span>{Icons.arrow}
        </button>
      </div>
    </div>
  );
};

window.Review = Review;
