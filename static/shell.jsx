// shell.jsx — TopBar with 5-step stepper matching the notebook
const STEPS = [
  { id: "ingest", label: "Ingest",  sub: "Parse RFP" },
  { id: "kb",     label: "Index",   sub: "Load KB + tools" },
  { id: "draft",  label: "Draft",   sub: "Per-Q agent loop" },
  { id: "review", label: "Review",  sub: "Consistency check" },
  { id: "export", label: "Export",  sub: "JSON + evals" },
];

const TopBar = ({ stage, onStage }) => {
  const { RFP } = window.QData;
  const idx = STEPS.findIndex(s => s.id === stage);
  return (
    <header className="topbar">
      <div className="topbar__brand">
        <img src="quantium-icon-black.svg" alt="Q"/>
        <div>
          <div className="topbar__product">Q.<b>Respond</b></div>
          <div className="topbar__doc">{RFP.id} · {RFP.title}</div>
        </div>
      </div>

      <ol className="stepper" role="tablist">
        {STEPS.map((s, i) => {
          const state = i < idx ? "done" : i === idx ? "current" : "todo";
          return (
            <li key={s.id} className={`stepper__item stepper__item--${state}`}>
              <button onClick={() => onStage(s.id)} className="stepper__btn">
                <span className="stepper__num">{i < idx ? Icons.check : (i+1)}</span>
                <span className="stepper__txt">
                  <span className="stepper__lbl">{s.label}</span>
                  <span className="stepper__sub">{s.sub}</span>
                </span>
              </button>
              {i < STEPS.length - 1 && <span className="stepper__line" aria-hidden/>}
            </li>
          );
        })}
      </ol>

      <div className="topbar__status">
        <span className="chip mono">claude-sonnet-4</span>
        <span className="topbar__pulse"><span className="pulse"/>agent running</span>
      </div>
    </header>
  );
};

window.TopBar = TopBar;
window.STEPS = STEPS;
