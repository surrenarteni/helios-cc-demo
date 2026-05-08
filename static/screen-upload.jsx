// screen-upload.jsx — Step 1: paste questions and run
const Upload = ({ data, onNav, onRun, runStatus }) => {
  const { KB } = data;

  const PREFILL = [
    "What is your average detection-to-alert latency for signature-based versus behavioral threats, and what data sources feed your detection engine?",
    "List all compliance certifications Helios currently holds, and confirm whether a GDPR DPA is available for EU customers.",
    "Describe your native Kubernetes runtime protection capabilities, including supported CNIs and admission-controller integration.",
    "Please confirm that Helios does not process or store customer data outside the customer's selected region, and describe any exceptions for support or telemetry.",
    "We noticed your Q2 response lists FedRAMP Moderate authorization. Can you confirm the exact sponsoring agency and whether this covers both your SaaS and air-gapped deployment models under the same authorization boundary?",
  ].join("\n");

  const [text, setText] = React.useState(PREFILL);
  const [error, setError] = React.useState(null);

  const detectCategory = (line) => {
    if (/certif|compliance|soc\s*2|fedramp|gdpr|hipaa|iso\s*27001|audit|regulation|dpa/i.test(line)) return "compliance";
    if (/pric|cost|per.seat|discount|\$|contract\s+term/i.test(line)) return "pricing";
    if (/customer|reference|founded|headquarter|employees|vertical|client|nps/i.test(line)) return "company-info";
    return "technical";
  };

  const parseQuestions = (raw) => {
    return raw
      .split("\n")
      .map(l => l.trim())
      .filter(Boolean)
      .map((line, i) => ({ id: `Q${i + 1}`, category: detectCategory(line), text: line }));
  };

  const handleRun = () => {
    const questions = parseQuestions(text);
    if (questions.length === 0) {
      setError("Please enter at least one question.");
      return;
    }
    setError(null);
    onRun(questions);
  };

  const lines = text.split("\n").filter(l => l.trim()).length;
  const isRunning = runStatus === "running";

  return (
    <div className="ing fade-in" style={{ maxWidth: 860 }}>
      <div className="ing__head" style={{ gridTemplateColumns: "1fr" }}>
        <div>
          <div className="eyebrow">Step 1 of 5 — Ingest</div>
          <h2 className="ing__h">Paste your RFP questions</h2>
          <p className="ing__sub">
            One question per line. The agent will auto-detect category (technical, compliance, pricing, company-info),
            search the knowledge base, and draft a sourced answer for each.
          </p>
        </div>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 260px", gap: 18, alignItems: "start" }}>
        {/* Textarea */}
        <div style={{ display: "grid", gap: 8 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
            <span className="eyebrow">Questions</span>
            <span className="subtle mono" style={{ fontSize: 11 }}>{lines} question{lines !== 1 ? "s" : ""} detected</span>
          </div>
          <textarea
            value={text}
            onChange={e => { setText(e.target.value); setError(null); }}
            rows={14}
            placeholder="Paste one question per line..."
            style={{
              width: "100%",
              padding: "12px 14px",
              fontFamily: "var(--font-sans)",
              fontSize: 13,
              lineHeight: 1.6,
              border: "1px solid var(--border-subtle)",
              background: "var(--q-white)",
              resize: "vertical",
              outline: "none",
              color: "var(--q-black)",
              fontWeight: 300,
            }}
          />
          {error && (
            <div style={{ color: "var(--q-coral)", fontSize: 12 }}>{error}</div>
          )}
          {/* Preview detected categories */}
          {lines > 0 && (
            <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
              {parseQuestions(text).map(q => (
                <span key={q.id} style={{
                  display: "inline-flex", alignItems: "center", gap: 6,
                  fontSize: 10.5, padding: "2px 8px",
                  background: "var(--q-chrome)", borderRadius: 2,
                }}>
                  <span className="mono" style={{ color: "var(--q-blue)" }}>{q.id}</span>
                  <span className="subtle">{q.category}</span>
                </span>
              ))}
            </div>
          )}
        </div>

        {/* Right panel */}
        <div style={{ display: "grid", gap: 14, alignContent: "start" }}>
          {/* KB summary */}
          <div className="ing__stat">
            <div className="eyebrow">Knowledge base</div>
            <div className="ing__stat-v">{KB.length || 7}</div>
            <div className="subtle" style={{ fontSize: 11, marginTop: 2 }}>documents indexed</div>
          </div>

          {/* Run CTA */}
          <div className="ing__next">
            <div className="eyebrow">Ready</div>
            <p>
              The agent will run <span className="mono">{lines}</span> question{lines !== 1 ? "s" : ""} through the
              full pipeline: KB retrieval → draft → consistency review → evals.
            </p>
            <button
              className="btn btn--primary"
              onClick={handleRun}
              disabled={isRunning || lines === 0}
              style={{ width: "100%" }}
            >
              {isRunning ? <span className="pulse" style={{ marginRight: 6 }}/> : Icons.bolt}
              <span>{isRunning ? "Running…" : "Run agent pipeline"}</span>
            </button>
          </div>

          {/* Model info */}
          <div style={{ fontSize: 11.5, color: "var(--fg-subtle)", display: "grid", gap: 4 }}>
            <div style={{ display: "flex", justifyContent: "space-between" }}>
              <span>Model</span>
              <span className="mono">claude-sonnet-4</span>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between" }}>
              <span>Max turns/Q</span>
              <span className="mono">6</span>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between" }}>
              <span>Tool</span>
              <span className="mono">search_kb</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

window.Upload = Upload;
