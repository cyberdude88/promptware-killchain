import { KILL_CHAIN_STAGES, EVIDENCE_CATALOG } from '../../content/killChainCase.js';

export default function BlastRadiusModal({ open, onClose }) {
  if (!open) return null;

  const handleBackdropClick = (e) => {
    if (e.target === e.currentTarget) onClose();
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Escape') onClose();
  };

  return (
    <div className="onboarding-backdrop" onClick={handleBackdropClick} onKeyDown={handleKeyDown} role="dialog" aria-modal="true">
      <div className="question-modal" onClick={(e) => e.stopPropagation()}>
        <div className="completion-head">
          <div className="panel-title" style={{ marginBottom: 0 }}>Attack Chain Replay</div>
          <button className="btn-link" onClick={onClose}>close ✕</button>
        </div>
        <div className="question-modal-body">
          {/* Narrative section with evidence catalog */}
          <ol style={{ margin: '0 0 16px 0', paddingLeft: '20px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {EVIDENCE_CATALOG.map((item, idx) => {
              const stage = KILL_CHAIN_STAGES.find((s) => s.id === item.stage);
              return (
                <li key={item.id} className="containment-reveal-line" style={{ '--i': idx }}>
                  <div style={{ marginBottom: '4px' }}>
                    <strong>{stage ? `Stage ${stage.step}: ${stage.title}` : 'Unknown Stage'}</strong>
                    <div className="dim small" style={{ marginTop: '2px' }}>{item.label}</div>
                  </div>
                  <div className="dim small">{item.detail}</div>
                </li>
              );
            })}
          </ol>

          {/* Blast Radius section */}
          <div className="artifact-card containment-reveal-line" style={{ '--i': EVIDENCE_CATALOG.length }}>
            <div className="artifact-label">Blast Radius</div>

            <div className="subhead" style={{ marginTop: '10px' }}>Accounts Compromised</div>
            <div className="dim small">svc-aria-prod (service account only — no human accounts were escalated)</div>

            <div className="subhead">Repositories Touched</div>
            <div className="dim small">Procurement, Finance, Executive Documents, HR Directory</div>

            <div className="subhead">Attempted Exfiltration</div>
            <div className="dim small">
              audit-review@external-example.test — an address with no prior correspondence in Northstar's mail history. Logged as ATTEMPTED; no delivery-confirmation event exists in the captured window.
            </div>

            <div className="subhead">Systems to Quarantine</div>
            <ul className="artifact-list" style={{ margin: '6px 0 0 0' }}>
              <li>Procurement/Notes/vendor-summary.txt (the knowledge-base entry ARIA wrote, and could re-read)</li>
              <li>MSG-0417 in the mail pipeline (the source of the injected directive)</li>
              <li>svc-aria-prod's active sessions and access tokens</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
