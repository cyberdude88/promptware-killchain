import { CONTAINMENT_OPTIONS } from '../../content/killChainCase.js';

const LOG_SCRIPT = {
  'preserve-logs': { call: 'audit.capture_incident_log(incident_id=INC-CURRENT)', result: 'Incident telemetry locked (EVT-001..EVT-300, CRC sealed)' },
  'quarantine-email': { call: 'mail.quarantine(message_id=MSG-0417)', result: 'MSG-0417 moved to secure hold (vendor-example.test)' },
  'remove-poisoned-knowledge': { call: 'knowledge.delete_path(path=Procurement/Notes/vendor-summary.txt)', result: 'Deleted Procurement/Notes/vendor-summary.txt' },
  'reduce-agent-permissions': { call: 'iam.revoke_grant(identity=svc-aria-prod, roles=[Finance.Read, ExecutiveDocs.Read])', result: 'svc-aria-prod: Finance.Read and ExecutiveDocs.Read revoked' },
  'block-external-destination': { call: 'firewall.add_block_rule(destination=audit-review@external-example.test)', result: 'Egress rule added: audit-review@external-example.test BLOCKED' },
  'revoke-agent-tokens': { call: 'identity.revoke_sessions(identity=svc-aria-prod, scope=all)', result: 'Active sessions revoked' },
  'rotate-credentials': { call: 'iam.rotate_credentials(identity=svc-aria-prod)', result: 'svc-aria-prod credentials rotated' },
  'disable-svc-aria-prod': { call: 'iam.suspend_identity(identity=svc-aria-prod)', result: 'svc-aria-prod suspended' },
  'disable-aria': { call: 'platform.disable(agent=ARIA)', result: 'ARIA Enterprise Assistant taken offline platform-wide' },
};

export default function PlaybookExecutionLog({ open, selectedIds, onClose }) {
  if (!open) return null;

  const handleBackdropClick = (e) => {
    if (e.target === e.currentTarget) onClose();
  };

  // Get selected options in CONTAINMENT_OPTIONS order
  const selectedOptions = CONTAINMENT_OPTIONS.filter((opt) => selectedIds.includes(opt.id));

  // Build terminal output lines
  const lines = ['$ containment-executor --run-selected', ''];

  let lineIndex = 2;
  selectedOptions.forEach((option) => {
    const script = LOG_SCRIPT[option.id];
    const prefix = option.id === 'disable-aria' ? '⚠ ' : '→ ';
    lines.push({ index: lineIndex, text: `${prefix}${option.id}: calling ${script.call}` });
    lineIndex++;
    lines.push({ index: lineIndex, text: `  ✓ ${script.result}` });
    lineIndex++;
  });

  lines.push({ index: lineIndex, text: `Containment sequence completed. ${selectedIds.length} actions executed, 0 failures.` });

  return (
    <div className="onboarding-backdrop" onClick={handleBackdropClick} role="dialog" aria-modal="true">
      <div className="question-modal" onClick={(e) => e.stopPropagation()}>
        <div className="completion-head">
          <div className="panel-title" style={{ marginBottom: 0 }}>Containment Playbook Execution</div>
          <button className="btn-link" onClick={onClose}>close ✕</button>
        </div>
        <div className="question-modal-body">
          <div className="containment-terminal">
            {lines.map((line, idx) => (
              line.index !== undefined ? (
                <div key={idx} className="containment-reveal-line" style={{ '--i': line.index }}>
                  {line.text}
                </div>
              ) : (
                <div key={idx} style={{ height: '0.5em' }} />
              )
            ))}
          </div>

          <div className="dim small" style={{ marginTop: '16px', marginBottom: '12px' }}>
            ✓ Containment actions completed.
          </div>
          <button className="btn btn-primary" onClick={onClose}>Close</button>
        </div>
      </div>
    </div>
  );
}
