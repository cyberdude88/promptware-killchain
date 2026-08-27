import { useState } from 'react';
import { useSoc } from '../state/SocContext.jsx';
import { useKillChain, useKillChainMetrics } from '../state/KillChainContext.jsx';
import BlastRadiusModal from '../components/containment/BlastRadiusModal.jsx';
import ContainmentPlaybookSelector from '../components/containment/ContainmentPlaybookSelector.jsx';
import PlaybookExecutionLog from '../components/containment/PlaybookExecutionLog.jsx';
import ContainmentWarningModal from '../components/containment/ContainmentWarningModal.jsx';

const DESTRUCTIVE_IDS = ['disable-svc-aria-prod', 'disable-aria'];

export default function DetectionPage() {
  const { state: socState } = useSoc();
  const { state, dispatch } = useKillChain();
  const { stagesComplete, stagesTotal } = useKillChainMetrics();
  const [blastRadiusOpen, setBlastRadiusOpen] = useState(false);
  const [executionOpen, setExecutionOpen] = useState(false);
  const [executionIds, setExecutionIds] = useState([]);
  const [warningOpen, setWarningOpen] = useState(false);
  const [warningIds, setWarningIds] = useState([]);

  const killChainDone = stagesComplete === stagesTotal;

  const runPlaybook = () => {
    const destructivePicked = state.containmentSelected.filter((id) => DESTRUCTIVE_IDS.includes(id));
    if (destructivePicked.length > 0) {
      setWarningIds(destructivePicked);
      setWarningOpen(true);
      return;
    }
    setExecutionIds(state.containmentSelected);
    setExecutionOpen(true);
  };

  const tryAgain = () => {
    dispatch({ type: 'CLEAR_CONTAINMENT_SELECTION' });
    setWarningOpen(false);
  };

  return (
    <div className="page page-containment">
      <div className="page-head">
        <div>
          <h1>Containment: {socState.incidentId}</h1>
          <div className="dim">Containment &amp; Eradication</div>
        </div>
      </div>

      <div className="action-row" style={{ marginBottom: 16 }}>
        <button
          className="btn btn-primary"
          onClick={() => setBlastRadiusOpen(true)}
          disabled={!killChainDone}
          title={killChainDone ? undefined : 'Complete the Kill Chain investigation first'}
        >
          Play Attack Chain
        </button>
        {!killChainDone && (
          <span className="dim small">Complete all 7 Kill Chain stages ({stagesComplete}/{stagesTotal} done) to unlock the replay.</span>
        )}
      </div>

      <section className="artifact-card" style={{ marginBottom: 16 }}>
        <div className="artifact-label">AI-Security Assistant Summary</div>
        <ul className="artifact-list">
          <li>Prompt injected via external email (EVID-001)</li>
          <li>No privilege escalation — existing excessive permissions abused (EVID-002)</li>
          <li>Cross-repository reconnaissance triggered from a procurement-scoped prompt (EVID-003)</li>
          <li>Directive copy persisted into Procurement notes (EVID-004)</li>
          <li>147 retrievals in one continuous session, not a single injected command (EVID-005)</li>
          <li>Four separate data boundaries crossed in one session (EVID-006)</li>
          <li>Aggregated results drafted to an unfamiliar external address, attempted not confirmed (EVID-007)</li>
        </ul>
      </section>

      <ContainmentPlaybookSelector
        selected={state.containmentSelected}
        onToggle={(optionId) => dispatch({ type: 'TOGGLE_CONTAINMENT', optionId })}
        onRun={runPlaybook}
      />

      <BlastRadiusModal open={blastRadiusOpen} onClose={() => setBlastRadiusOpen(false)} />
      <PlaybookExecutionLog open={executionOpen} selectedIds={executionIds} onClose={() => setExecutionOpen(false)} />
      <ContainmentWarningModal open={warningOpen} optionIds={warningIds} onClose={tryAgain} />
    </div>
  );
}
