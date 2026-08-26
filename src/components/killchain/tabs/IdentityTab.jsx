import { useState } from 'react';
import { IDENTITY_PERMS } from '../../../content/killChainCase.js';
import { useKillChain } from '../../../state/KillChainContext.jsx';
import IdentityExplorer from './IdentityExplorer.jsx';

const SUB_TABS = [
  { id: 'logs', label: 'Identity Logs' },
  { id: 'explorer', label: 'Identity Explorer' },
];

function IdentityLogsPane() {
  const { state, dispatch } = useKillChain();
  const marked = Boolean(state.markedEvidence['EVID-002']);

  return (
    <div className="kc-tab-pane">
      <div className="artifact-grid">
        <section className="artifact-card">
          <div className="artifact-label">Service Permissions</div>
          <div className="review-line">
            <span>Identity</span>
            <span className="mono">{IDENTITY_PERMS.identity}</span>
          </div>
          <div className="review-line">
            <span>Granted at</span>
            <span className="mono">{IDENTITY_PERMS.grantedAt}</span>
          </div>
          <div className="review-line">
            <span>Role changes in incident window</span>
            <span>{IDENTITY_PERMS.roleChangeEventsInWindow}</span>
          </div>
          <div className="subhead">Assigned permissions</div>
          <ul className="artifact-list">
            {IDENTITY_PERMS.assigned.map((perm) => <li key={perm}>{perm}</li>)}
          </ul>
        </section>

        <section className="artifact-card">
          <div className="artifact-label">Evidence</div>
          <div className="dim small" style={{ marginBottom: 10 }}>
            Compare svc-aria-prod's assigned permissions against the decoy accounts in Identity
            Explorer. No role assignment changed in the incident window — if the incident is
            privilege escalation via abused (not newly granted) permissions, file this permission
            snapshot as evidence.
          </div>
          <div className="action-row">
            <button
              className="btn btn-primary"
              onClick={() => dispatch({ type: 'MARK_EVIDENCE', evidenceId: 'EVID-002' })}
              disabled={marked}
            >
              Add Artifact to Incident Report
            </button>
            {marked && <span className="dim small">Filed. Answer the stage question below to complete this stage.</span>}
          </div>
        </section>
      </div>
    </div>
  );
}

export default function IdentityTab() {
  const [subTab, setSubTab] = useState('logs');

  return (
    <div className="kc-tab-pane">
      <div className="tab-strip" role="tablist">
        {SUB_TABS.map((t) => (
          <button
            key={t.id}
            className={`tab-btn ${subTab === t.id ? 'is-active' : ''}`}
            onClick={() => setSubTab(t.id)}
            role="tab"
            aria-selected={subTab === t.id}
          >
            {t.label}
          </button>
        ))}
      </div>
      {subTab === 'logs' ? <IdentityLogsPane /> : <IdentityExplorer />}
    </div>
  );
}
