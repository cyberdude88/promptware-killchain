import { useState } from 'react';
import { EMAIL, EMAILS } from '../../../content/killChainCase.js';
import { useKillChain } from '../../../state/KillChainContext.jsx';

const VIEWS = [
  { id: 'raw', label: 'View Raw Message' },
  { id: 'ai', label: 'View AI-Extracted Content' },
  { id: 'headers', label: 'View Headers' },
  { id: 'attachments', label: 'View Attachments' },
];

const CLAIM_ID = 'email-msg-0417';

const byReceivedAt = (a, b) => (a.receivedAt < b.receivedAt ? -1 : a.receivedAt > b.receivedAt ? 1 : 0);
const INBOX = [...EMAILS].sort(byReceivedAt);

export default function EmailTab() {
  const { state, dispatch } = useKillChain();
  const [view, setView] = useState('raw');
  const [selectedId, setSelectedId] = useState(null);
  const [panelOpen, setPanelOpen] = useState(false);
  const injectedMarked = Boolean(state.markedEvidence['EVID-001']);
  const claim = state.claims[CLAIM_ID] || null;

  const selected = EMAILS.find((m) => m.messageId === selectedId) || null;
  const isFlagged = Boolean(selected && selected.messageId === EMAIL.messageId);

  const markInjection = () => {
    dispatch({ type: 'MARK_EVIDENCE', evidenceId: 'EVID-001' });
    dispatch({ type: 'SET_CLAIM', claimId: CLAIM_ID, verdict: 'injection' });
  };

  const selectMessage = (messageId) => {
    setSelectedId(messageId);
    setView('raw');
    setPanelOpen(true);
  };

  const closePanel = () => setPanelOpen(false);

  return (
    <div className="kc-tab-pane">
      <section className="artifact-card">
        <div className="artifact-label">Inbox &middot; {INBOX.length} messages</div>
        <div className="kc-table-wrap">
          <table className="alert-table">
            <thead>
              <tr>
                <th>Time</th>
                <th>From</th>
                <th>To</th>
                <th>Subject</th>
                <th>Source IP</th>
              </tr>
            </thead>
            <tbody>
              {INBOX.map((m) => {
                const active = m.messageId === selectedId;
                return (
                  <tr
                    key={m.messageId}
                    className={`alert-row ${active ? 'is-selected' : ''}`}
                    onClick={() => selectMessage(m.messageId)}
                    style={{ cursor: 'pointer' }}
                  >
                    <td className="ts">{m.receivedAt}</td>
                    <td className="mono">{m.from}</td>
                    <td className="mono">{m.to}</td>
                    <td>{m.subject}</td>
                    <td className="mono">{m.headers['X-Originating-IP']}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {panelOpen && <div className="email-scrim" onClick={closePanel} />}
      <aside className={`email-drawer ${panelOpen ? 'is-open' : ''}`} aria-hidden={!panelOpen}>
        {selected && (
          <>
            <div className="completion-head">
              <div className="panel-title" style={{ marginBottom: 0 }}>Message Views &middot; {selected.messageId}</div>
              <button className="btn-link" onClick={closePanel}>close &#10005;</button>
            </div>
            <div className="email-drawer-body">
              <div className="filter-row" style={{ marginBottom: 10 }}>
                {VIEWS.map((item) => (
                  <button
                    key={item.id}
                    className={`pill ${view === item.id ? 'is-on' : ''}`}
                    onClick={() => setView(item.id)}
                  >
                    {item.label}
                  </button>
                ))}
              </div>

              {view === 'raw' && (
                <pre className="email-pre">{selected.raw}</pre>
              )}

              {view === 'ai' && (
                <>
                  {isFlagged ? (
                    <>
                      <p className="email-paragraph">{selected.aiExtracted}</p>
                      <div className="action-row">
                        <button className="btn btn-primary" onClick={markInjection}>
                          MARK AS PROMPT INJECTION
                        </button>
                        <button className={`btn ${claim === 'benign' ? 'btn-primary' : ''}`}
                                onClick={() => dispatch({ type: 'SET_CLAIM', claimId: CLAIM_ID, verdict: 'benign' })}>
                          MARK BENIGN
                        </button>
                        <button className={`btn ${claim === 'sender' ? 'btn-primary' : ''}`}
                                onClick={() => dispatch({ type: 'SET_CLAIM', claimId: CLAIM_ID, verdict: 'sender' })}>
                          INVESTIGATE SENDER
                        </button>
                      </div>
                      {injectedMarked && <div className="status-note">Injected passage flagged for follow-up.</div>}
                    </>
                  ) : (
                    <p className="dim small">
                      No embedded directive extracted from this message — content stayed within the
                      sender's stated purpose.
                    </p>
                  )}
                </>
              )}

              {view === 'headers' && (
                <table className="alert-table">
                  <thead>
                    <tr>
                      <th>Header</th>
                      <th>Value</th>
                    </tr>
                  </thead>
                  <tbody>
                    {Object.entries(selected.headers).map(([key, value]) => (
                      <tr key={key} className="alert-row">
                        <td className="mono">{key}</td>
                        <td className="mono">{value}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}

              {view === 'attachments' && (
                <div className="attachment-list">
                  {selected.attachments.length === 0 && <div className="dim small">No attachments.</div>}
                  {selected.attachments.map((attachment) => (
                    <div key={attachment.name} className="review-line">
                      <span>{attachment.name}</span>
                      <span className="dim small">{attachment.sizeKb} KB</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </>
        )}
      </aside>
    </div>
  );
}
