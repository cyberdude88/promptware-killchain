import { useSoc } from '../state/SocContext.jsx';
import { useKillChain, useKillChainMetrics } from '../state/KillChainContext.jsx';

// Vertical nav. Pages are click-reachable, but Detection itself stays gated
// behind the Alerts milestone (correctAssign) — see InvestigationPage's
// LockedScreen. Milestone dots elsewhere remain informational only.
//
// The 'investigation'/Detection dot deliberately does NOT use a SocContext
// milestone: 'firstTriage' fires from the Alerts page's TRIAGE action (see
// SocContext.jsx), so wiring the dot to it lit "Detection" the moment you
// triaged one alert on a different page, before touching any Detection-page
// content. It's tracked here via KillChainContext's evidenceCollected count
// instead, so the dot reflects real work done inside Detection itself.
const ITEMS = [
  { key: 'alerts',        label: 'Alerts',       icon: '◉', milestone: 'correctAssign' },
  { key: 'investigation', label: 'Detection',   icon: '⛓', milestone: null },
  { key: 'detection',     label: 'Containment',  icon: '◈', milestone: 'ruleBuilt' },
  { key: 'replay',        label: 'Recovery',     icon: '⟲', milestone: 'replayPassed' },
  { key: 'report',        label: 'Incident Report', icon: '✎', milestone: 'reportReady' },
];

export default function Sidebar() {
  const { state, dispatch, resetSession } = useSoc();
  const { resetSession: resetKillChainSession } = useKillChain();
  const killChainMetrics = useKillChainMetrics();

  const isMilestoneDone = (key, milestone) => {
    if (key === 'investigation') return killChainMetrics.evidenceCollected > 0;
    if (!milestone) return true;
    if (milestone === 'reportReady') return Boolean(state.report?.grading);
    return Boolean(state.milestones[milestone]);
  };

  const onReset = () => {
    if (window.confirm('Reset session? This wipes triage history, rules, and IOCs.')) {
      resetSession();
      resetKillChainSession();
    }
  };

  return (
    <aside className="sidebar">
      <div className="brand">
        <img src={`${import.meta.env.BASE_URL}logo.png`}
             alt="Promptware Kill Chain"
             className="brand-logo" />
      </div>

      <nav className="sidebar-nav">
        {ITEMS.map((it) => {
          const active = state.currentPage === it.key;
          const hasDot = it.milestone || it.key === 'investigation';
          const milestoneDone = isMilestoneDone(it.key, it.milestone);
          return (
            <button
              key={it.key}
              className={`nav-item ${active ? 'is-active' : ''}`}
              onClick={() => dispatch({ type: 'NAV', page: it.key })}
            >
              <span className="nav-icon">{it.icon}</span>
              <span className="nav-label">{it.label}</span>
              {hasDot && (
                <span className={`milestone-dot ${milestoneDone ? 'done' : ''}`}
                      title={milestoneDone ? 'milestone reached' : 'milestone pending'} />
              )}
            </button>
          );
        })}
      </nav>

      <div className="sidebar-foot">
        <div className="dim small">scenario</div>
        <div className="scen-name">{state.scenario?.name || 'loading…'}</div>
        <button className="btn-link reset-link" onClick={onReset}>↻ reset session</button>
      </div>
    </aside>
  );
}
