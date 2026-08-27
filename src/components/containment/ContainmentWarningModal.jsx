import { useEffect } from 'react';
import { CONTAINMENT_OPTIONS } from '../../content/killChainCase.js';

export default function ContainmentWarningModal({ open, optionIds, onClose }) {
  useEffect(() => {
    if (!open) return undefined;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const handleBackdropClick = (e) => {
    if (e.target === e.currentTarget) onClose();
  };

  const flagged = CONTAINMENT_OPTIONS.filter((option) => optionIds.includes(option.id));

  return (
    <div className="onboarding-backdrop" onClick={handleBackdropClick} role="dialog" aria-modal="true">
      <div className="question-modal" onClick={(e) => e.stopPropagation()}>
        <div className="completion-head">
          <div className="panel-title" style={{ marginBottom: 0 }}>Containment Action Flagged</div>
          <button className="btn-link" onClick={onClose}>close ✕</button>
        </div>
        <div className="question-modal-body">
          <div className="dim small">
            The playbook did not run. One or more selected actions are broader than this incident calls for:
          </div>
          {flagged.map((option) => (
            <div key={option.id} className="containment-warn-block">
              <div className="containment-warn-label">{option.label}</div>
              <div className="containment-warn-note">{option.note}</div>
            </div>
          ))}
          <button className="btn btn-primary" onClick={onClose}>Try Again</button>
        </div>
      </div>
    </div>
  );
}
