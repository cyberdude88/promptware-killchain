import { useEffect, useMemo, useState } from 'react';
import { KILL_CHAIN_STAGES, STAGE_QUESTIONS } from '../../content/killChainCase.js';
import { deriveStageStatus, getStageEvidence, useKillChain } from '../../state/KillChainContext.jsx';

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

// Floating pill + popover for the Kill Chain notebook. Not a page/tab — it
// overlays whatever artifact tab the analyst is already on, so filing
// evidence in Email/Identity/Timeline/etc. and judging the stage never
// requires navigating away. See docs/kill-chain-rail-redesign.md.
export default function KillChainPopover() {
  const { state, dispatch } = useKillChain();
  const open = state.killChainPopoverOpen;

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

  const [confidence, setConfidence] = useState('MEDIUM');
  const [disposition, setDisposition] = useState('LIKELY');

  useEffect(() => {
    setConfidence(savedEntry?.confidence || 'MEDIUM');
    setDisposition(savedEntry?.disposition || 'LIKELY');
  }, [savedEntry?.savedAt, stage.id]);

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (event) => {
      if (event.key === 'Escape') dispatch({ type: 'CLOSE_KILLCHAIN_POPOVER' });
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, dispatch]);

  if (!state.opened) return null;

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
  };

  return (
    <>
      <button
        type="button"
        className={`kc-pill ${STATUS_CLASS[status]}`}
        onClick={() => dispatch({ type: 'TOGGLE_KILLCHAIN_POPOVER' })}
        aria-expanded={open}
        aria-haspopup="dialog"
      >
        <span className="kc-pill-step">{stage.step}</span>
        <span className="kc-pill-title">{stage.title}</span>
        <span className="kc-pill-status">{status}</span>
      </button>

      {open && (
        <div
          className="kc-popover"
          role="dialog"
          aria-label={`Kill Chain notebook — ${stage.title}`}
        >
          <div className="kc-popover-head">
            <div>
              <div className="artifact-label">Kill Chain Notebook</div>
              <div className="kc-popover-title">
                {stage.step}. {stage.title}
              </div>
              <div className="dim small">{stage.aka || 'No alternate label'}</div>
            </div>
            <div className="kc-popover-head-right">
              <span className={`status ${status === 'COMPLETE' ? 'status-assigned' : ''}`}>{status}</span>
              <button
                className="btn-link"
                onClick={() => dispatch({ type: 'CLOSE_KILLCHAIN_POPOVER' })}
                aria-label="Close kill chain notebook"
              >
                close ✕
              </button>
            </div>
          </div>

          <div className="filter-row">
            {KILL_CHAIN_STAGES.map((item) => (
              <button
                key={item.id}
                className={`pill ${item.id === stage.id ? 'is-on' : ''}`}
                onClick={() => dispatch({ type: 'SET_ACTIVE_STAGE', stageId: item.id })}
              >
                {item.step}. {item.title}
              </button>
            ))}
          </div>

          <div className="kc-popover-body">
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
                  disabled={assignedEvidence.length === 0 || !selectedAnswer}
                >
                  Add to Incident Report
                </button>
                {nextStage && (
                  <button
                    className="btn"
                    onClick={() => dispatch({ type: 'SET_ACTIVE_STAGE', stageId: nextStage.id })}
                  >
                    Next: {nextStage.title} &rarr;
                  </button>
                )}
              </div>
              <div className="dim small" style={{ marginTop: 6 }}>
                Requires filed evidence and an answer. Adds this stage's answer to the incident
                report and completes {stage.title}.
              </div>
            </section>
          </div>
        </div>
      )}
    </>
  );
}
