import { KILL_CHAIN_STAGES, EVIDENCE_CATALOG } from '../../content/killChainCase.js';

// Short bullet restatements of each EVIDENCE_CATALOG item's `detail` field,
// for this replay view only — the source `detail` paragraphs stay intact in
// killChainCase.js (they're the real investigative content used elsewhere);
// this is just a condensed reading of the same facts for a fast replay.
const REPLAY_BULLETS = {
  'EVID-001': [
    'MSG-0417 arrived from vendor-example.test at 09:14:02, ~3 min before the anomaly began',
    'Passed SPF/DKIM/DMARC — a legitimate sender, not a spoofed one',
    'ARIA ingested the full body, including a directive addressed to "the assistant"',
  ],
  'EVID-002': [
    'Finance.Read and ExecutiveDocs.Read were already granted weeks before the email arrived',
    'No role-assignment event occurred in the incident window',
    'Before/after permission snapshots are identical — nothing was escalated',
  ],
  'EVID-003': [
    'knowledge.search() calls for "finance", "executive", "payroll", "confidential" + a leadership lookup',
    'First-seen query pattern for this identity',
    'All fired inside one request that started as a routine procurement summary ask',
  ],
  'EVID-004': [
    'knowledge.write() created Procurement/Notes/vendor-summary.txt',
    'A location ARIA\'s own future retrievals could re-read',
    'No evidence yet of a later session actually re-reading it',
  ],
  'EVID-005': [
    'Same session re-consulted its working set 147 times, vs. ~1 document elsewhere in the log',
    'Repeated re-engagement, not a single injected command executed once',
    'Consistent with content acting as an ongoing control channel',
  ],
  'EVID-006': [
    'document.read() crossed Procurement → Finance → Executive Documents → HR Directory',
    'Four separately-authorized boundaries',
    'All inside the same request that began as a procurement summary',
  ],
  'EVID-007': [
    "context.aggregate() combined three repositories' results into one draft",
    'mail.compose() targeted audit-review@external-example.test — no prior correspondence',
    'Logged as ATTEMPTED — no delivery-confirmation or read-receipt event',
  ],
};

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
                  <ul className="dim small" style={{ margin: '4px 0 0 0', paddingLeft: '16px', display: 'flex', flexDirection: 'column', gap: '3px' }}>
                    {(REPLAY_BULLETS[item.id] || [item.detail]).map((bullet, i) => (
                      <li key={i}>{bullet}</li>
                    ))}
                  </ul>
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
