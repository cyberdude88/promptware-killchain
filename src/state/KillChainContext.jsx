import { createContext, useContext, useEffect, useMemo, useReducer } from 'react';
import { KILL_CHAIN_STAGES, STAGE_QUESTIONS, EVIDENCE_CATALOG, OWASP_EVIDENCE_MAPPING } from '../content/killChainCase.js';

// =====================================================================
// Kill Chain investigation lab — dedicated state module.
// Separate from SocContext (a real-time alert/telemetry simulator with a
// different shape entirely) and from the unused RangeContext scaffold.
// Own localStorage key so a reset here never touches other pages' state.
// =====================================================================

const KillChainContext = createContext(null);
export const useKillChain = () => useContext(KillChainContext);

const STORAGE_KEY = 'killchain:session:v1';

const initial = {
  opened: false,
  activeStageId: KILL_CHAIN_STAGES[0].id,
  showTrustBoundaries: false,
  reportDrawerOpen: false,
  onboardingSeen: false,
  questionPopoverOpen: false,
  owaspPopupEvidenceId: null,
  owaspPopupShown: {},     // { evidenceId: true } — each IOC popup fires once, on stage save
  finalFlagOpen: false,

  // Investigation actions.
  markedEvidence: {},      // { evidenceId: true }
  claims: {},              // { claimId: 'benign' | 'injection' }

  // evidenceId -> stageId. Set automatically the moment evidence is marked
  // (from the card's own authored `stage`) — there's no separate manual
  // filing step; a real analyst doesn't sort evidence onto a board, it's
  // just where the fact belongs the moment they find it.
  boardAssignments: {},

  // Per-stage judgment-question answers: stageId -> optionId.
  stageAnswers: {},

  // Per-stage analyst notebook: stageId -> { evidenceIds, confidence, disposition, savedAt }
  notebook: {},

  // Containment + attribution + final assessment.
  containmentSelected: [],       // array of containment option ids
  attributionConfidence: null,   // 'NONE'|'LOW'|'MEDIUM'|'HIGH'
  assessment: {},                // final 12-field form, keyed by field id

  // Incident report — built incrementally as the student works.
  report: { entries: [] },       // [{ id, kind, refId, label, addedAt, graded, correct }]

  submitted: false,
  score: null,
};

function normalizeState(saved) {
  if (!saved || typeof saved !== 'object') return initial;
  return {
    ...initial,
    ...saved,
    markedEvidence: saved.markedEvidence && typeof saved.markedEvidence === 'object' ? saved.markedEvidence : {},
    owaspPopupShown: saved.owaspPopupShown && typeof saved.owaspPopupShown === 'object' ? saved.owaspPopupShown : {},
    claims: saved.claims && typeof saved.claims === 'object' ? saved.claims : {},
    boardAssignments: saved.boardAssignments && typeof saved.boardAssignments === 'object' ? saved.boardAssignments : {},
    stageAnswers: saved.stageAnswers && typeof saved.stageAnswers === 'object' ? saved.stageAnswers : {},
    notebook: saved.notebook && typeof saved.notebook === 'object' ? saved.notebook : {},
    containmentSelected: Array.isArray(saved.containmentSelected) ? saved.containmentSelected : [],
    assessment: saved.assessment && typeof saved.assessment === 'object' ? saved.assessment : {},
    report: saved.report && Array.isArray(saved.report.entries) ? saved.report : { entries: [] },
    onboardingSeen: Boolean(saved.onboardingSeen),
    questionPopoverOpen: false,
    owaspPopupEvidenceId: null,
    finalFlagOpen: false,
  };
}

function loadInitial() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return initial;
    return normalizeState(JSON.parse(raw));
  } catch {
    return initial;
  }
}

// A stage's evidence is "found" once at least one evidence card has been
// marked and auto-filed (see MARK_EVIDENCE) onto it.
function stageHasEvidence(state, stageId) {
  return Object.values(state.boardAssignments).some((s) => s === stageId);
}

export function getStageEvidence(state, stageId) {
  return EVIDENCE_CATALOG.filter((evidence) => state.boardAssignments[evidence.id] === stageId);
}

// Derive rail status for one stage. Not stored — always computed fresh so
// it can never drift out of sync with the underlying investigation state.
export function deriveStageStatus(state, stageId) {
  if (!state.opened) return 'LOCKED';
  const hasEvidence = stageHasEvidence(state, stageId);
  const hasAnswer = Boolean(state.stageAnswers[stageId]);
  const notebookEntry = state.notebook[stageId];
  if (notebookEntry?.savedAt) return 'COMPLETE';
  if (hasEvidence && hasAnswer) return 'ASSESSMENT REQUIRED';
  if (hasEvidence) return 'EVIDENCE FOUND';
  if (hasAnswer) return 'ASSESSMENT REQUIRED';
  return 'INVESTIGATING';
}

// Grade one report entry against the answer key it points back at.
function gradeEntry(entry) {
  if (entry.kind === 'evidence') {
    const evidence = EVIDENCE_CATALOG.find((e) => e.id === entry.refId);
    const filedStage = entry.filedStage; // captured at grading time from boardAssignments
    if (!evidence || !filedStage) return { graded: true, correct: false };
    return { graded: true, correct: filedStage === evidence.stage };
  }
  if (entry.kind === 'answer') {
    const [stageId] = String(entry.refId).split('::');
    const q = STAGE_QUESTIONS[stageId];
    if (!q) return { graded: true, correct: null };
    return { graded: true, correct: entry.chosenOptionId === q.answer };
  }
  // findings / free-text fields aren't auto-graded — leave ungraded (no bump).
  return { graded: false, correct: null };
}

function gradeEntriesForStage(state, stageId) {
  const entries = state.report.entries.map((entry) => {
    if (entry.kind === 'evidence') {
      const filedStage = entry.filedStage ?? state.boardAssignments[entry.refId] ?? null;
      if (!filedStage) return entry;
      if (filedStage !== stageId) return entry;
      return { ...entry, filedStage, ...gradeEntry({ ...entry, filedStage }) };
    }
    if (entry.kind === 'answer') {
      const [entryStageId] = String(entry.refId).split('::');
      if (entryStageId !== stageId) return entry;
      return { ...entry, ...gradeEntry(entry) };
    }
    return entry;
  });
  return { ...state.report, entries };
}

function reducer(state, action) {
  switch (action.type) {
    case 'RESET':
      return initial;

    case 'OPEN_INVESTIGATION':
      return { ...state, opened: true };

    case 'SET_ACTIVE_STAGE': {
      const known = KILL_CHAIN_STAGES.some((s) => s.id === action.stageId);
      return known ? { ...state, activeStageId: action.stageId, questionPopoverOpen: true } : state;
    }

    case 'TOGGLE_TRUST_BOUNDARIES':
      return { ...state, showTrustBoundaries: !state.showTrustBoundaries };

    case 'TOGGLE_REPORT_DRAWER':
      return { ...state, reportDrawerOpen: !state.reportDrawerOpen };

    case 'ACK_ONBOARDING':
      return { ...state, onboardingSeen: true };

    case 'CLOSE_QUESTION_POPOVER':
      return { ...state, questionPopoverOpen: false };

    case 'CLOSE_OWASP_POPUP':
      return { ...state, owaspPopupEvidenceId: null };

    case 'CLOSE_FINAL_FLAG':
      return { ...state, finalFlagOpen: false };

    case 'MARK_EVIDENCE': {
      const evidence = EVIDENCE_CATALOG.find((item) => item.id === action.evidenceId);
      const markedEvidence = { ...state.markedEvidence, [action.evidenceId]: true };
      if (!evidence) return { ...state, markedEvidence };

      const existingEntry = state.report.entries.some(
        (entry) => entry.kind === 'evidence' && entry.refId === action.evidenceId,
      );
      const baseEntry = {
        id: `RPT-${state.report.entries.length + 1}-evidence`,
        kind: 'evidence',
        refId: action.evidenceId,
        label: evidence.label,
        chosenOptionId: null,
        filedStage: evidence.stage ?? null,
        addedAt: Date.now(),
        graded: false,
        correct: null,
      };

      const entries = existingEntry
        ? state.report.entries.map((entry) => (
            entry.kind === 'evidence' && entry.refId === action.evidenceId
              ? {
                  ...entry,
                  filedStage: entry.filedStage ?? evidence.stage ?? null,
                  ...gradeEntry({
                    ...entry,
                    filedStage: entry.filedStage ?? evidence.stage ?? null,
                  }),
                }
              : entry
          ))
        : [...state.report.entries, baseEntry];

      const boardAssignments = evidence.stage
        ? { ...state.boardAssignments, [action.evidenceId]: evidence.stage }
        : state.boardAssignments;

      return {
        ...state,
        markedEvidence,
        boardAssignments,
        report: { ...state.report, entries },
      };
    }

    case 'SET_CLAIM':
      return { ...state, claims: { ...state.claims, [action.claimId]: action.verdict } };

    case 'ANSWER_STAGE_QUESTION':
      return { ...state, stageAnswers: { ...state.stageAnswers, [action.stageId]: action.optionId } };

    case 'SAVE_NOTEBOOK': {
      const notebook = {
        ...state.notebook,
        [action.stageId]: { ...action.entry, savedAt: Date.now() },
      };
      const report = gradeEntriesForStage({ ...state, notebook }, action.stageId);

      // Show the "IOC Found" congratulations popup once per stage, on the
      // stage's own "Add to Incident Report" save — not the moment evidence
      // gets marked, so it lands after the analyst has actually done the
      // stage's assessment work instead of interrupting mid-investigation.
      const stageEvidenceId = Object.entries(state.boardAssignments)
        .find(([evidenceId, stageId]) => stageId === action.stageId && OWASP_EVIDENCE_MAPPING[evidenceId] && !state.owaspPopupShown[evidenceId])
        ?.[0] || null;
      const owaspPopupShown = stageEvidenceId
        ? { ...state.owaspPopupShown, [stageEvidenceId]: true }
        : state.owaspPopupShown;

      // The flag popup fires every time the analyst saves stage 7
      // ("actions-on-objective") specifically, as long as all 7 stages are
      // complete at that point — re-triggerable on purpose, so a student who
      // goes back and re-saves stage 7 (e.g. because they missed copying the
      // flag) sees it again. It must NOT fire from re-saving an earlier stage.
      const allStagesComplete = KILL_CHAIN_STAGES.every((s) => notebook[s.id]?.savedAt);
      const reopenFinalFlag = action.stageId === 'actions-on-objective' && allStagesComplete;

      return {
        ...state,
        notebook,
        report,
        owaspPopupShown,
        owaspPopupEvidenceId: stageEvidenceId || state.owaspPopupEvidenceId,
        finalFlagOpen: state.finalFlagOpen || reopenFinalFlag,
      };
    }

    case 'ADD_TO_REPORT': {
      const id = `RPT-${state.report.entries.length + 1}-${action.kind}`;
      const entry = {
        id,
        kind: action.kind,
        refId: action.refId,
        label: action.label,
        chosenOptionId: action.chosenOptionId ?? null,
        filedStage: action.kind === 'evidence'
          ? (action.filedStage || state.boardAssignments[action.refId] || null)
          : (action.filedStage ?? null),
        addedAt: Date.now(),
        graded: false,
        correct: null,
      };
      const entries = state.report.entries.some((e) => e.kind === action.kind && e.refId === action.refId)
        ? state.report.entries.map((e) => (e.kind === action.kind && e.refId === action.refId ? { ...e, ...entry, id: e.id } : e))
        : [...state.report.entries, entry];

      // Filing a raw timeline log (refId is an EVT-### id, not an evidence
      // card's own id) also stands in for marking any curated evidence
      // card it backs — a student who has already committed the artifact
      // to the report shouldn't have to separately hunt down the matching
      // tab and click "mark as evidence" for the same fact.
      let markedEvidence = state.markedEvidence;
      let boardAssignments = state.boardAssignments;
      if (action.kind === 'evidence') {
        const matchingCards = EVIDENCE_CATALOG.filter(
          (card) => card.sourceEventIds.includes(action.refId) && !state.markedEvidence[card.id],
        );
        if (matchingCards.length > 0) {
          markedEvidence = { ...state.markedEvidence };
          boardAssignments = { ...state.boardAssignments };
          matchingCards.forEach((card) => {
            markedEvidence[card.id] = true;
            if (card.stage) boardAssignments[card.id] = card.stage;
          });
        }
      }

      return {
        ...state,
        report: { ...state.report, entries },
        markedEvidence,
        boardAssignments,
      };
    }
    case 'REMOVE_FROM_REPORT':
      return { ...state, report: { ...state.report, entries: state.report.entries.filter((e) => e.id !== action.id) } };

    case 'TOGGLE_CONTAINMENT': {
      const has = state.containmentSelected.includes(action.optionId);
      return {
        ...state,
        containmentSelected: has
          ? state.containmentSelected.filter((id) => id !== action.optionId)
          : [...state.containmentSelected, action.optionId],
      };
    }

    case 'CLEAR_CONTAINMENT_SELECTION':
      return { ...state, containmentSelected: [] };

    case 'SET_ATTRIBUTION_CONFIDENCE':
      return { ...state, attributionConfidence: action.value };

    case 'SAVE_ASSESSMENT_FIELD':
      return { ...state, assessment: { ...state.assessment, [action.fieldId]: action.value } };

    default:
      return state;
  }
}

export function KillChainProvider({ children }) {
  const [state, dispatch] = useReducer(reducer, undefined, loadInitial);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // ignore quota / private-mode failures — session continues in memory only
    }
  }, [state]);

  const resetSession = () => {
    try { localStorage.removeItem(STORAGE_KEY); } catch {}
    dispatch({ type: 'RESET' });
  };

  const value = useMemo(() => ({ state, dispatch, resetSession }), [state]);
  return <KillChainContext.Provider value={value}>{children}</KillChainContext.Provider>;
}

// ---------------------------------------------------------------------
// Selectors
// ---------------------------------------------------------------------
export function useKillChainMetrics() {
  const { state } = useKillChain();
  const evidenceCollected = Object.keys(state.markedEvidence).length;
  const reportBumps = state.report.entries.filter((e) => e.graded && !e.correct).length;
  const stagesComplete = KILL_CHAIN_STAGES.filter((s) => deriveStageStatus(state, s.id) === 'COMPLETE').length;
  return {
    evidenceCollected,
    reportEntryCount: state.report.entries.length,
    reportBumps,
    stagesComplete,
    stagesTotal: KILL_CHAIN_STAGES.length,
  };
}
