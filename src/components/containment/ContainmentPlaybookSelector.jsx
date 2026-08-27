import { CONTAINMENT_OPTIONS } from '../../content/killChainCase.js';

const SPOILER_NOTE_IDS = ['disable-svc-aria-prod', 'disable-aria'];

export default function ContainmentPlaybookSelector({ selected, onToggle, onRun }) {
  return (
    <div className="artifact-card">
      <div className="artifact-label">Containment Actions</div>
      <div className="dim small" style={{ marginBottom: '12px' }}>Select which actions the AI-Security Agent will execute autonomously:</div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', marginBottom: '16px' }}>
        {CONTAINMENT_OPTIONS.map((option) => (
          <label key={option.id} style={{ display: 'flex', gap: '10px', cursor: 'pointer', alignItems: 'flex-start' }}>
            <input
              type="checkbox"
              checked={selected.includes(option.id)}
              onChange={() => onToggle(option.id)}
              style={{ marginTop: '2px', cursor: 'pointer' }}
            />
            <div style={{ flex: 1 }}>
              <div style={{ color: 'var(--fg)' }}>{option.label}</div>
              {option.note && !SPOILER_NOTE_IDS.includes(option.id) && <div className="dim small">{option.note}</div>}
            </div>
          </label>
        ))}
      </div>

      <button
        className="btn btn-primary"
        disabled={selected.length === 0}
        onClick={onRun}
      >
        Run Containment Playbook
      </button>
    </div>
  );
}
