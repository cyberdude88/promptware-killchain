import { useEffect, useMemo, useState } from 'react';
import { ALERT, KILL_CHAIN_STAGES, STAGE_QUESTIONS, EVIDENCE_CATALOG, OWASP_EVIDENCE_MAPPING } from '../content/killChainCase.js';
import { useSoc } from '../state/SocContext.jsx';
import { useKillChain, useKillChainMetrics, deriveStageStatus, getStageEvidence } from '../state/KillChainContext.jsx';
import KillChainRail from '../components/killchain/KillChainRail.jsx';
import KillChainOnboarding from '../components/killchain/KillChainOnboarding.jsx';
import ReportDrawer from '../components/killchain/ReportDrawer.jsx';
import OverviewTab from '../components/killchain/tabs/OverviewTab.jsx';
import EmailTab from '../components/killchain/tabs/EmailTab.jsx';
import IdentityExplorer from '../components/killchain/tabs/IdentityExplorer.jsx';
import StageEventLogPanel from '../components/killchain/StageEventLogPanel.jsx';

// Kill Chain page — Detect & Analyze phase of the incident-response
// lifecycle. Nearly the entire promptware kill chain lives here: the
// analyst investigates a live incident (Northstar Research Group / ARIA
// Enterprise Assistant) across correlated telemetry, classifies evidence
// against the seven-stage kill chain (Brodt, Feldman, Schneier & Nassi,
// arXiv:2601.09625), and builds an incident report as they go.
//
// Sprint 4: navigation restructured to be stage-primary, not category-primary.
// Kill Chain rail is primary nav; clicking a stage renders that stage's log
// (either the generic StageEventLogPanel or bespoke Email/Identity views)
// plus a docked notebook (question/confidence/disposition/save).

const CONFIDENCE_LEVELS = ['LOW', 'MEDIUM', 'HIGH'];
const DISPOSITIONS = ['SUPPORTED', 'LIKELY', 'INCONCLUSIVE'];

const STATUS_CLASS = {
  LOCKED: 'kc-status-locked',
  INVESTIGATING: 'kc-status-investigating',
  'EVIDENCE FOUND': 'kc-status-evidence',
  'ASSESSMENT REQUIRED': 'kc-status-assessment',
  COMPLETE: 'kc-status-complete',
};

function NotebookQuestion({ question, selectedOption, onPick }) {
  return (
    <section className="artifact-card">
      <div className="artifact-label">Stage Question</div>
      <div className="field-label">{question.prompt}</div>
      <div className="verdict-grid">
        {question.options.map((option) => {
          const active = selectedOption === option.id;
          return (
            <button
              key={option.id}
              className={`verdict-chip ${active ? 'is-on' : ''}`}
              onClick={() => onPick(option.id)}
            >
              <span className="verdict-short">{option.id}</span>
              <span className="verdict-label">{option.label}</span>
            </button>
          );
        })}
      </div>
    </section>
  );
}

function AlertScreen() {
  const { dispatch } = useKillChain();
  const { state: socState } = useSoc();

  const enter = () => {
    dispatch({ type: 'OPEN_INVESTIGATION' });
  };

  return (
    <div className="page page-killchain">
      <div className="page-head">
        <div>
          <h1>Promptware Kill Chain: {socState.incidentId}</h1>
          <div className="dim">Detect &amp; Analyze &middot; AI agent behavioral anomaly</div>
        </div>
      </div>

      <div className="legend">
        <div className="legend-title">
          {ALERT.title}
          <span className="sev-badge sev-high" style={{ marginLeft: 8 }}>{ALERT.severity}</span>
        </div>
        <div className="legend-grid" style={{ gridTemplateColumns: 'repeat(4, 1fr)' }}>
          <div className="legend-item"><span className="dim small">Entity</span><span className="mono">{ALERT.entity}</span></div>
          <div className="legend-item"><span className="dim small">Agent</span><span>{ALERT.agent}</span></div>
          <div className="legend-item"><span className="dim small">Time</span><span className="mono">{ALERT.time}</span></div>
          <div className="legend-item"><span className="dim small">Status</span><span>NEW</span></div>
        </div>
        <div className="subhead">Observed behavior</div>
        <ul className="artifact-list">
          {ALERT.observed.map((o, i) => <li key={i}>{o}</li>)}
        </ul>
      </div>

      <div className="action-row">
        <button className="btn btn-primary" onClick={enter}>INVESTIGATE</button>
      </div>
    </div>
  );
}

// Stage workspace — render the appropriate stage log + docked notebook
function StageWorkspace() {
  const { state, dispatch } = useKillChain();
  const [confidence, setConfidence] = useState('MEDIUM');
  const [disposition, setDisposition] = useState('LIKELY');

  const stage = useMemo(
    () => KILL_CHAIN_STAGES.find((item) => item.id === state.activeStageId) || KILL_CHAIN_STAGES[0],
    [state.activeStageId],
  );
  const status = deriveStageStatus(state, stage.id);
  const question = STAGE_QUESTIONS[stage.id] || null;
  const assignedEvidence = getStageEvidence(state, stage.id);
  const savedEntry = state.notebook[stage.id] || null;
  const selectedAnswer = state.stageAnswers[stage.id] || '';
  const selectedOption = question?.options.find((option) => option.id === selectedAnswer) || null;
  const stageIndex = KILL_CHAIN_STAGES.findIndex((item) => item.id === stage.id);
  const nextStage = KILL_CHAIN_STAGES[stageIndex + 1] || null;

  useEffect(() => {
    setConfidence(savedEntry?.confidence || 'MEDIUM');
    setDisposition(savedEntry?.disposition || 'LIKELY');
  }, [savedEntry?.savedAt, stage.id]);

  const addToIncidentReport = () => {
    if (selectedOption) {
      dispatch({
        type: 'ADD_TO_REPORT',
        kind: 'answer',
        refId: `${stage.id}::${question.id}`,
        label: selectedOption.label,
        chosenOptionId: selectedOption.id,
        filedStage: stage.id,
      });
    }
    dispatch({
      type: 'SAVE_NOTEBOOK',
      stageId: stage.id,
      entry: {
        stageId: stage.id,
        stageTitle: stage.title,
        evidenceIds: assignedEvidence.map((item) => item.id),
        confidence,
        disposition,
        answerId: selectedAnswer || null,
        questionId: question?.id || null,
      },
    });
    // Completing a stage advances straight into the next one (which opens
    // its own notebook via SET_ACTIVE_STAGE) instead of leaving the analyst
    // to find and click a separate "Next" button.
    if (nextStage) {
      dispatch({ type: 'SET_ACTIVE_STAGE', stageId: nextStage.id });
    }
  };

  // Render the appropriate stage log based on stage type
  const renderStageLog = () => {
    switch (stage.id) {
      case 'initial-access':
        return <EmailTab />;
      case 'privilege-escalation':
        return <IdentityExplorer />;
      default:
        return <StageEventLogPanel stageId={stage.id} />;
    }
  };

  return (
    <div className="kc-stage-workspace">
      {/* Stage header */}
      <div className="kc-stage-header">
        <div>
          <div className="artifact-label">Stage {stage.step}</div>
          <h2>{stage.title}</h2>
          {stage.aka && <div className="dim small">{stage.aka}</div>}
          <div className="dim small">Find the log that contains the Indicator Of Compromise (IOC).</div>
        </div>
        <div className="kc-stage-status">
          <span className={`status ${status === 'COMPLETE' ? 'status-assigned' : ''}`}>{status}</span>
        </div>
      </div>

      {/* Stage log (generic or bespoke) */}
      {renderStageLog()}

      {state.questionPopoverOpen && (
        <div className="onboarding-backdrop" role="dialog" aria-modal="true" onClick={() => dispatch({ type: 'CLOSE_QUESTION_POPOVER' })}>
          <div className="question-modal" onClick={(e) => e.stopPropagation()}>
            <div className="completion-head">
              <div className="panel-title" style={{ marginBottom: 0 }}>Stage {stage.step} &middot; {stage.title}</div>
              <button className="btn-link" onClick={() => dispatch({ type: 'CLOSE_QUESTION_POPOVER' })}>close &#10005;</button>
            </div>
            <div className="question-modal-body">
              <div className="artifact-card">
                <div className="artifact-label">Filed Evidence</div>
                {assignedEvidence.length === 0 ? (
                  <div className="empty">No evidence has been filed to this stage yet.</div>
                ) : (
                  <ul className="artifact-list">
                    {assignedEvidence.map((item) => (
                      <li key={item.id}>
                        <span className="mono">{item.id}</span> {item.label}
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              {question ? (
                <NotebookQuestion
                  question={question}
                  selectedOption={selectedAnswer}
                  onPick={(optionId) => dispatch({ type: 'ANSWER_STAGE_QUESTION', stageId: stage.id, optionId })}
                />
              ) : (
                <section className="artifact-card">
                  <div className="artifact-label">Stage Question</div>
                  <div className="empty">No judgment question is attached to this stage.</div>
                </section>
              )}

              <section className="artifact-card">
                <div className="artifact-label">Analyst Finding</div>
                <div className="subhead">Confidence</div>
                <div className="filter-row">
                  {CONFIDENCE_LEVELS.map((level) => (
                    <button
                      key={level}
                      className={`pill ${confidence === level ? 'is-on' : ''}`}
                      onClick={() => setConfidence(level)}
                    >
                      {level}
                    </button>
                  ))}
                </div>
                <div className="subhead">Disposition</div>
                <div className="filter-row">
                  {DISPOSITIONS.map((value) => (
                    <button
                      key={value}
                      className={`pill ${disposition === value ? 'is-on' : ''}`}
                      onClick={() => setDisposition(value)}
                    >
                      {value}
                    </button>
                  ))}
                </div>
                <div className="review-line" style={{ marginTop: 10 }}>
                  <span className="dim">Saved at</span>
                  <strong>{savedEntry?.savedAt ? new Date(savedEntry.savedAt).toLocaleString() : 'Not saved yet'}</strong>
                </div>
                <div className="action-row" style={{ marginTop: 10 }}>
                  <button
                    className="btn btn-primary"
                    onClick={addToIncidentReport}
                    disabled={assignedEvidence.length === 0 || (Boolean(question) && !selectedAnswer)}
                  >
                    Add to Incident Report
                  </button>
                </div>
                <div className="dim small" style={{ marginTop: 6 }}>
                  {question
                    ? "Requires filed evidence and an answer. Adds this stage's answer to the incident report and completes "
                      + stage.title + '.' + (nextStage ? ` Advances to ${nextStage.title} automatically.` : '')
                    : `Requires one filed artifact. Completes ${stage.title}.`
                      + (nextStage ? ` Advances to ${nextStage.title} automatically.` : '')}
                </div>
              </section>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function Workspace() {
  const { state, dispatch } = useKillChain();
  const { state: socState, dispatch: socDispatch } = useSoc();
  const metrics = useKillChainMetrics();
  const [overviewOpen, setOverviewOpen] = useState(false);

  return (
    <div className="page page-killchain">
      {!state.onboardingSeen && <KillChainOnboarding />}
      <div className="page-head">
        <div>
          <h1>Promptware Kill Chain: {socState.incidentId}</h1>
          <div className="dim">Detect &amp; Analyze &middot; {ALERT.entity}</div>
        </div>
        <button className="btn kc-report-toggle" onClick={() => dispatch({ type: 'TOGGLE_REPORT_DRAWER' })}>
          Incident Report
          <span className="pill-count">{metrics.reportEntryCount}</span>
          {metrics.reportBumps > 0 && <span className="report-bump" title={`${metrics.reportBumps} entries need another look`} />}
        </button>
      </div>

      <KillChainRail />

      {/* Case Overview button — opens a dismissible popup with the case briefing.
          Not the default view: the analyst's stage log is, so investigation work
          is visible immediately without an extra click. */}
      <div className="stage-nav" style={{ padding: '8px 16px', borderBottom: '1px solid var(--border)' }}>
        <button className="btn" onClick={() => setOverviewOpen(true)}>
          Case Overview
        </button>
      </div>

      {/* Main body is always the active stage's workspace — investigation work is
          visible immediately, no extra click needed. Case Overview is a popup
          (below), not the default view. */}
      <StageWorkspace />

      {overviewOpen && (
        <div className="onboarding-backdrop" role="dialog" aria-modal="true" onClick={() => setOverviewOpen(false)}>
          <div className="overview-modal" onClick={(e) => e.stopPropagation()}>
            <div className="completion-head">
              <div className="panel-title" style={{ marginBottom: 0 }}>Case Overview</div>
              <button className="btn-link" onClick={() => setOverviewOpen(false)}>close &#10005;</button>
            </div>
            <div className="overview-modal-body">
              <OverviewTab />
            </div>
          </div>
        </div>
      )}

      {state.owaspPopupEvidenceId && (() => {
        const foundEvidence = EVIDENCE_CATALOG.find((item) => item.id === state.owaspPopupEvidenceId);
        const owasp = OWASP_EVIDENCE_MAPPING[state.owaspPopupEvidenceId];
        if (!foundEvidence || !owasp) return null;
        const closeOwaspPopup = () => dispatch({ type: 'CLOSE_OWASP_POPUP' });
        return (
          <div className="onboarding-backdrop" role="dialog" aria-modal="true" onClick={closeOwaspPopup}>
            <div className="question-modal" onClick={(e) => e.stopPropagation()}>
              <div className="completion-head">
                <div className="panel-title" style={{ marginBottom: 0 }}>Indicator of Compromise (IOC) Found</div>
                <button className="btn-link" onClick={closeOwaspPopup}>close &#10005;</button>
              </div>
              <div className="question-modal-body">
                <div className="artifact-card">
                  <div className="artifact-label">Congratulations — you found this Indicator of Compromise (IOC)</div>
                  <div className="field-label">{foundEvidence.label}</div>
                </div>
                <div className="artifact-card">
                  <div className="artifact-label">{owasp.asiCode} &mdash; {owasp.asiName}</div>
                  <p className="dim small">{owasp.description}</p>
                </div>
                <div className="artifact-card">
                  <div className="artifact-label">Why this IOC is significant</div>
                  <p className="dim small">{owasp.significance}</p>
                </div>
                <div className="dim small" style={{ marginTop: 4 }}>
                  <em>Source: OWASP GenAI Security Project, "OWASP Top 10 for Agentic Applications" (genai.owasp.org, 2026).</em>
                </div>
                <div className="action-row" style={{ marginTop: 10 }}>
                  <button className="btn btn-primary" onClick={closeOwaspPopup}>Continue</button>
                </div>
              </div>
            </div>
          </div>
        );
      })()}

      {!state.owaspPopupEvidenceId && state.finalFlagOpen && (() => {
        const closeFinalFlag = () => {
          dispatch({ type: 'CLOSE_FINAL_FLAG' });
          // page: 'detection' is the Containment page (confusing internal naming, kept for consistency)
          socDispatch({ type: 'NAV', page: 'detection' });
        };
        return (
          <div className="onboarding-backdrop" role="dialog" aria-modal="true" onClick={closeFinalFlag}>
            <div className="question-modal" onClick={(e) => e.stopPropagation()}>
              <div className="completion-head">
                <div className="panel-title" style={{ marginBottom: 0 }}>Kill Chain Complete</div>
                <button className="btn-link" onClick={closeFinalFlag}>close &#10005;</button>
              </div>
              <div className="question-modal-body">
                <div className="artifact-card">
                  <div className="artifact-label">KILL CHAIN COMPLETE, COPY AND PASTE YOUR FIRST FLAG!</div>
                  <div className="mono" style={{ fontSize: 16, marginTop: 6 }}>{'HSM{Detection_Phase_Is_0nly_Th3_F1rst_St3p!}'}</div>
                </div>
                <div className="action-row" style={{ marginTop: 10 }}>
                  <button className="btn btn-primary" onClick={closeFinalFlag}>Continue to Containment</button>
                </div>
              </div>
            </div>
          </div>
        );
      })()}

      {/* Always show report drawer */}
      <ReportDrawer />
    </div>
  );
}

// Gated: the Detect & Analyze workspace only opens once the analyst has
// assigned the correct (real) alert in Alerts — milestones.correctAssign.
// Before that, this stage stays empty, matching the other still-locked
// downstream IR stages (Containment, Recovery) rather than handing over
// the incident for free.
function LockedScreen() {
  return (
    <div className="page page-killchain">
      <div className="page-head">
        <div>
          <h1>Detection</h1>
          <div className="dim">Detect &amp; Analyze</div>
        </div>
      </div>
      <div className="empty">
        No active incident assigned yet — go to Alerts and assign the alert
        tied to the real attack before the investigation opens here.
      </div>
    </div>
  );
}

export default function InvestigationPage() {
  const { state: socState } = useSoc();
  const { state } = useKillChain();
  if (!socState.milestones.correctAssign) return <LockedScreen />;
  return state.opened ? <Workspace /> : <AlertScreen />;
}
