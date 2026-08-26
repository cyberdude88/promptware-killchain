import { useEffect, useMemo, useState } from 'react';
import { STAGE_LOGS, EVENT_TO_EVIDENCE } from '../../content/killChainCase.js';
import { useKillChain } from '../../state/KillChainContext.jsx';

function detailFields(event) {
  const fields = [];
  if (event.user) fields.push(['User', event.user]);
  if (event.agent) fields.push(['Agent', event.agent]);
  if (event.repository) fields.push(['Repository', event.repository]);
  if (event.tool) fields.push(['Tool', event.tool]);
  if (event.action) fields.push(['Action', event.action]);
  if (event.destination) fields.push(['Destination', event.destination]);
  if (event.trust_level) fields.push(['Trust level', event.trust_level]);
  if (event.message_id) fields.push(['Message ID', event.message_id]);
  if (event.file) fields.push(['File', event.file]);
  if (event.hashBefore) fields.push(['Hash (before)', event.hashBefore]);
  if (event.hashAfter) fields.push(['Hash (after)', event.hashAfter]);
  if (typeof event.alertTriggered === 'boolean') fields.push(['Alert triggered', event.alertTriggered ? 'Yes' : 'No']);
  return fields;
}

// Generic stage log panel — search + row table + detail panel.
// Props: stageId (e.g., 'reconnaissance', 'persistence', 'command-and-control', 'lateral-movement', 'actions-on-objective')
export default function StageEventLogPanel({ stageId }) {
  const { state, dispatch } = useKillChain();
  const [searchText, setSearchText] = useState('');

  const stageLog = STAGE_LOGS[stageId];
  if (!stageLog) return <div className="empty">No log data for stage "{stageId}".</div>;

  // Filter rows by case-insensitive substring match across detail, event_type, user, repository, tool, destination.
  const filteredRows = useMemo(() => {
    if (!searchText.trim()) return stageLog.rows;
    const lowerSearch = searchText.toLowerCase();
    return stageLog.rows.filter((e) => {
      const searchableText = [
        e.detail,
        e.event_type,
        e.user,
        e.repository,
        e.tool,
        e.destination,
      ].filter(Boolean).join(' ').toLowerCase();
      return searchableText.includes(lowerSearch);
    });
  }, [searchText, stageLog]);

  const [selectedId, setSelectedId] = useState(filteredRows[0]?.id || null);

  useEffect(() => {
    const nextId = filteredRows.some((row) => row.id === selectedId) ? selectedId : filteredRows[0]?.id || null;
    if (nextId !== selectedId) setSelectedId(nextId);
  }, [filteredRows, selectedId]);

  const selectedEvent = filteredRows.find((row) => row.id === selectedId) || filteredRows[0] || null;
  const reportExists = selectedEvent
    ? state.report.entries.some((entry) => entry.kind === 'evidence' && entry.refId === selectedEvent.id)
    : false;
  const linkedEvidenceIds = selectedEvent ? (EVENT_TO_EVIDENCE[selectedEvent.id] || []) : [];

  const addArtifact = () => {
    if (!selectedEvent) return;
    dispatch({
      type: 'ADD_TO_REPORT',
      kind: 'evidence',
      refId: selectedEvent.id,
      label: `${selectedEvent.source} log: ${selectedEvent.event_type} at ${selectedEvent.date} ${selectedEvent.ts}`,
    });
    // If this row is itself the source citation for a curated evidence
    // card, filing it also marks (and auto-stages) that card — no need to
    // separately re-find it in a per-category tab.
    linkedEvidenceIds.forEach((evidenceId) => {
      if (!state.markedEvidence[evidenceId]) {
        dispatch({ type: 'MARK_EVIDENCE', evidenceId });
      }
    });
  };

  return (
    <div className="kc-tab-pane">
      <div className="filter-row" style={{ alignItems: 'center', marginTop: 8 }}>
        <span className="dim small">Search</span>
        <input
          type="text"
          className="search-bar"
          placeholder="Filter by detail, event type, user, repository, tool, or destination..."
          value={searchText}
          onChange={(ev) => setSearchText(ev.target.value)}
          aria-label="Search stage logs"
        />
        <span className="dim small">{filteredRows.length} of {stageLog.rows.length} logs shown</span>
      </div>

      <div className="stage-grid">
        <div className="kc-table-wrap">
          <table className="alert-table">
            <thead>
              <tr>
                <th style={{ width: 100 }}>Date</th>
                <th style={{ width: 90 }}>Time (UTC)</th>
                <th style={{ width: 90 }}>Source</th>
                <th style={{ width: 160 }}>Event</th>
                <th>Detail</th>
              </tr>
            </thead>
            <tbody>
              {filteredRows.map((e) => (
                <tr
                  key={e.id}
                  className={`alert-row timeline-row ${selectedId === e.id ? 'is-selected' : ''}`}
                  onClick={() => setSelectedId(e.id)}
                  onKeyDown={(ev) => {
                    if (ev.key === 'Enter' || ev.key === ' ') {
                      ev.preventDefault();
                      setSelectedId(e.id);
                    }
                  }}
                  role="button"
                  tabIndex={0}
                >
                  <td className="mono">{e.date}</td>
                  <td className="mono">{e.ts}</td>
                  <td><span className="status">{e.source}</span></td>
                  <td className="mono">{e.event_type}</td>
                  <td>{e.detail}</td>
                </tr>
              ))}
              {filteredRows.length === 0 && (
                <tr><td colSpan={5} className="empty">No logs matching search.</td></tr>
              )}
            </tbody>
          </table>
        </div>

        <aside className="stage-side">
          <section className="artifact-card">
            <div className="artifact-label">Log Details</div>
            {selectedEvent ? (
              <>
                <div className="review-line"><span>Date</span><span className="mono">{selectedEvent.date}</span></div>
                <div className="review-line"><span>Time (UTC)</span><span className="mono">{selectedEvent.ts}</span></div>
                <div className="review-line"><span>Source</span><span className="status">{selectedEvent.source} Logs</span></div>
                <div className="review-line"><span>Event</span><span className="mono">{selectedEvent.event_type}</span></div>
                <div className="review-line"><span>Detail</span><span>{selectedEvent.detail}</span></div>
                {detailFields(selectedEvent).map(([label, value]) => (
                  <div key={label} className="review-line">
                    <span>{label}</span>
                    <span className="mono">{value}</span>
                  </div>
                ))}
                {selectedEvent.fileContent && (
                  <>
                    <div className="subhead">File Content</div>
                    <pre className="email-pre">{selectedEvent.fileContent}</pre>
                  </>
                )}
                <div className="action-row" style={{ marginTop: 10 }}>
                  <button
                    className="btn btn-primary"
                    onClick={addArtifact}
                    disabled={reportExists}
                  >
                    Add Artifact to Incident Report
                  </button>
                </div>
              </>
            ) : (
              <div className="empty">Select a log row to inspect its full details.</div>
            )}
          </section>
        </aside>
      </div>
    </div>
  );
}
