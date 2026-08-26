import { useState } from 'react';
import { IDENTITY_PERMS, STAGE_QUESTIONS } from '../../../content/killChainCase.js';
import { useKillChain } from '../../../state/KillChainContext.jsx';
import IdentityExplorer from './IdentityExplorer.jsx';

const QUESTION = STAGE_QUESTIONS['privilege-escalation'];

const SUB_TABS = [
  { id: 'logs', label: 'Identity Logs' },
  { id: 'explorer', label: 'Identity Explorer' },
];

function IdentityLogsPane() {
  const { state, dispatch } = useKillChain();
  const selected = state.stageAnswers['privilege-escalation'] || '';
  const selectedOption = QUESTION.options.find((o) => o.id === selected) || null;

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
          <div className="artifact-label">Judgment Question</div>
          <div className="field-label">{QUESTION.prompt}</div>
          <div className="verdict-grid">
            {QUESTION.options.map((option) => {
              const active = selected === option.id;
              return (
                <button
                  key={option.id}
                  className={`verdict-chip ${active ? 'is-on' : ''}`}
                  onClick={() => dispatch({ type: 'ANSWER_STAGE_QUESTION', stageId: 'privilege-escalation', optionId: option.id })}
                >
                  <span className="verdict-short">{option.id}</span>
                  <span className="verdict-label">{option.label}</span>
                </button>
              );
            })}
          </div>
          <div className="action-row" style={{ marginTop: 10 }}>
            <button
              className="btn btn-primary"
              onClick={() => {
                if (!selectedOption) return;
                dispatch({ type: 'MARK_EVIDENCE', evidenceId: 'EVID-004' });
                dispatch({
                  type: 'ADD_TO_REPORT',
                  kind: 'answer',
                  refId: 'privilege-escalation::q-privesc',
                  label: selectedOption.label,
                  chosenOptionId: selectedOption.id,
                });
              }}
              disabled={!selectedOption}
            >
              Add to Incident Report
            </button>
            <span className="dim small">No role assignment changed in the incident window.</span>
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
