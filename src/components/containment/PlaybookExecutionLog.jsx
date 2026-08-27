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

// Each entry's own on-screen duration (ms) — used to space out the start of
// the *next* step so the sequence feels like actions landing one after
// another rather than everything firing at once. The network diagram gets
// extra time since it's the largest, most detailed visual in the sequence.
const STEP_VISUAL_DURATION = {
  'preserve-logs': 780,
  'quarantine-email': 820,
  'remove-poisoned-knowledge': 700,
  'reduce-agent-permissions': 720,
  'block-external-destination': 1450,
  'revoke-agent-tokens': 720,
  'rotate-credentials': 700,
  'disable-svc-aria-prod': 300,
  'disable-aria': 300,
};
const STEP_GAP_MS = 150;

const LOG_SOURCE_CATEGORIES = ['EMAIL', 'AI', 'TOOL', 'DATA', 'IDENTITY', 'NETWORK', 'ENDPOINT', 'FILE'];
const REPO_NODES = ['Procurement', 'Finance', 'Executive Docs', 'HR'];

function CxLine({ kind, text, delay }) {
  const prefix = kind === 'result' ? '✓ ' : '→ ';
  return (
    <div className={`cx-line cx-${kind}`} style={{ animationDelay: `${delay}ms` }}>
      {prefix}{text}
    </div>
  );
}

function PreserveLogsVisual({ delay }) {
  return (
    <div className="cx-visual" style={{ animationDelay: `${delay}ms` }}>
      <div className="cx-chip-row">
        {LOG_SOURCE_CATEGORIES.map((source, i) => {
          const chipDelay = delay + 120 + i * 60;
          return (
            <span
              key={source}
              className="cx-chip"
              style={{
                animationDelay: `${chipDelay}ms`,
                '--cx-bg-1': 'rgba(78, 209, 161, 0.14)',
                '--cx-border-1': 'var(--accent)',
                '--cx-fg-1': 'var(--accent)',
              }}
            >
              {source}
              <span className="cx-chip-icon" style={{ animationDelay: `${chipDelay + 250}ms` }}>✓</span>
            </span>
          );
        })}
      </div>
    </div>
  );
}

function QuarantineEmailVisual({ delay }) {
  return (
    <div className="cx-visual" style={{ animationDelay: `${delay}ms` }}>
      <div className="cx-quarantine-track">
        <div className="cx-quarantine-zone dim small">Mailbox</div>
        <div className="cx-quarantine-rail">
          <div className="cx-envelope" style={{ animationDelay: `${delay + 120}ms` }}>MSG-0417</div>
        </div>
        <div className="cx-quarantine-zone dim small">Quarantine Hold</div>
      </div>
    </div>
  );
}

function RemovePoisonedKnowledgeVisual({ delay }) {
  return (
    <div className="cx-visual" style={{ animationDelay: `${delay}ms` }}>
      <div className="cx-file-row">
        <span className="cx-file-chip" style={{ animationDelay: `${delay + 100}ms` }}>
          Procurement/Notes/vendor-summary.txt
        </span>
        <span className="cx-file-status" style={{ animationDelay: `${delay + 500}ms` }}>Deleted</span>
      </div>
    </div>
  );
}

function ScopeFlipVisual({ delay, chips }) {
  return (
    <div className="cx-visual" style={{ animationDelay: `${delay}ms` }}>
      <div className="cx-chip-row">
        {chips.map((label, i) => {
          const chipDelay = delay + 120 + i * 160;
          return (
            <span
              key={label}
              className="cx-chip"
              style={{
                animationDelay: `${chipDelay}ms`,
                '--cx-bg-0': 'rgba(78, 209, 161, 0.14)',
                '--cx-border-0': 'var(--accent)',
                '--cx-fg-0': 'var(--accent)',
                '--cx-decoration-1': 'line-through',
              }}
            >
              {label}
            </span>
          );
        })}
      </div>
    </div>
  );
}

function RotateCredentialsVisual({ delay }) {
  return (
    <div className="cx-visual" style={{ animationDelay: `${delay}ms` }}>
      <div className="cx-cred-row">
        <span className="cx-cred-chip cx-cred-old" style={{ animationDelay: `${delay + 100}ms` }}>••••1a2b</span>
        <span className="cx-cred-arrow" style={{ animationDelay: `${delay + 350}ms` }}>&rarr;</span>
        <span className="cx-cred-chip cx-cred-new" style={{ animationDelay: `${delay + 450}ms` }}>••••9f3c</span>
      </div>
    </div>
  );
}

function BlockExternalDestinationVisual({ delay }) {
  const blockDelay = delay + 800;
  return (
    <div className="cx-visual" style={{ animationDelay: `${delay}ms` }}>
      <div className="cx-network">
        <div className="cx-net-node cx-net-agent">svc-aria-prod</div>
        <div className="cx-net-repos">
          {REPO_NODES.map((repo) => (
            <span key={repo} className="cx-net-repo">{repo}</span>
          ))}
        </div>
        <svg className="cx-net-svg" viewBox="0 0 460 140" preserveAspectRatio="none" aria-hidden="true">
          <line x1="150" y1="70" x2="360" y2="70" className="cx-net-line-before" style={{ animationDelay: `${delay + 150}ms` }} />
          <line x1="150" y1="70" x2="360" y2="70" className="cx-net-line-after" style={{ animationDelay: `${delay + 150}ms` }} />
          <g className="cx-net-block-mark">
            <line x1="245" y1="55" x2="265" y2="85" style={{ animationDelay: `${blockDelay}ms` }} />
            <line x1="265" y1="55" x2="245" y2="85" style={{ animationDelay: `${blockDelay}ms` }} />
          </g>
        </svg>
        <div className="cx-net-node cx-net-external">
          audit-review@external-example.test
          <span className="cx-net-blocked-tag" style={{ animationDelay: `${blockDelay}ms` }}>Blocked</span>
        </div>
      </div>
    </div>
  );
}

function StepVisual({ optionId, delay }) {
  switch (optionId) {
    case 'preserve-logs':
      return <PreserveLogsVisual delay={delay} />;
    case 'quarantine-email':
      return <QuarantineEmailVisual delay={delay} />;
    case 'remove-poisoned-knowledge':
      return <RemovePoisonedKnowledgeVisual delay={delay} />;
    case 'reduce-agent-permissions':
      return <ScopeFlipVisual delay={delay} chips={['Finance.Read', 'ExecutiveDocs.Read']} />;
    case 'revoke-agent-tokens':
      return <ScopeFlipVisual delay={delay} chips={['sess-a91f', 'sess-22c8', 'sess-e04b']} />;
    case 'rotate-credentials':
      return <RotateCredentialsVisual delay={delay} />;
    case 'block-external-destination':
      return <BlockExternalDestinationVisual delay={delay} />;
    default:
      return null;
  }
}

export default function PlaybookExecutionLog({ open, selectedIds, onClose }) {
  if (!open) return null;

  const handleBackdropClick = (e) => {
    if (e.target === e.currentTarget) onClose();
  };

  // Selected options in CONTAINMENT_OPTIONS order, each given a start-time
  // offset (ms) that lands right as the previous step's own visual settles —
  // a sequential cascade with slight overlap, computed once per render.
  const selectedOptions = CONTAINMENT_OPTIONS.filter((opt) => selectedIds.includes(opt.id));
  let cursor = 0;
  const steps = selectedOptions.map((option) => {
    const start = cursor;
    const duration = STEP_VISUAL_DURATION[option.id] ?? 600;
    cursor = start + duration + STEP_GAP_MS;
    return { option, start, duration };
  });
  const completionDelay = cursor + 150;

  return (
    <div className="onboarding-backdrop" onClick={handleBackdropClick} role="dialog" aria-modal="true">
      <div className="question-modal question-modal-wide" onClick={(e) => e.stopPropagation()}>
        <div className="completion-head">
          <div className="panel-title" style={{ marginBottom: 0 }}>Containment Playbook Execution</div>
          <button className="btn-link" onClick={onClose}>close ✕</button>
        </div>
        <div className="question-modal-body">
          <CxLine kind="call" text="containment-executor --run-selected" delay={0} />

          <div className="cx-steps">
            {steps.map(({ option, start, duration }) => {
              const script = LOG_SCRIPT[option.id];
              const hasVisual = ['preserve-logs', 'quarantine-email', 'remove-poisoned-knowledge', 'reduce-agent-permissions', 'revoke-agent-tokens', 'rotate-credentials', 'block-external-destination'].includes(option.id);
              return (
                <div key={option.id} className="cx-step">
                  <CxLine kind="call" text={`${option.id}: calling ${script.call}`} delay={start} />
                  {hasVisual && <StepVisual optionId={option.id} delay={start + 100} />}
                  <CxLine kind="result" text={script.result} delay={start + Math.max(duration - 150, 150)} />
                </div>
              );
            })}
          </div>

          <div className="cx-complete" style={{ animationDelay: `${completionDelay}ms` }}>
            Containment sequence completed. {selectedIds.length} actions executed, 0 failures.
          </div>

          <button className="btn btn-primary" onClick={onClose}>Close</button>
        </div>
      </div>
    </div>
  );
}
