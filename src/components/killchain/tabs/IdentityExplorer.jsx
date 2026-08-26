import { useMemo, useState } from 'react';
import { TYPE_LABELS } from '../../../content/identityData.js';
import { CASE } from '../../../content/killChainCase.js';
import { useKillChain } from '../../../state/KillChainContext.jsx';
import {
  identityRow, findIdentity, effectiveAccessAt, eventsForIdentity,
  buildAccessTimeline, isDirect, nowAsOfValue, normalizeAsOf,
} from '../../../lib/identity.js';
import { IDENTITIES } from '../../../content/identityData.js';

const TYPE_FILTERS = [
  { id: 'ALL', label: 'All' },
  { id: 'human', label: 'Human' },
  { id: 'ai', label: 'AI Agent' },
  { id: 'service', label: 'Service Account' },
];

const RISK_BADGE = { HIGH: 'sev-badge sev-high', MEDIUM: 'sev-badge sev-medium', LOW: 'sev-badge sev-low' };
const NOW = nowAsOfValue();

function TypeBadge({ type }) {
  return <span className="status">{TYPE_LABELS[type]}</span>;
}

// ---------------------------------------------------------------------
// Identity list — search bar + type filter + the six-column table.
// ---------------------------------------------------------------------
function IdentityList({ onSelect }) {
  const [query, setQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState('ALL');

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return IDENTITIES
      .filter((i) => typeFilter === 'ALL' || i.type === typeFilter)
      .filter((i) => !q || i.displayName.toLowerCase().includes(q) || i.id.toLowerCase().includes(q)
        || i.upn.toLowerCase().includes(q) || i.department.toLowerCase().includes(q))
      .map((i) => identityRow(i, NOW));
  }, [query, typeFilter]);

  return (
    <>
      <div className="filter-row" style={{ alignItems: 'center' }}>
        <input
          className="search-bar"
          type="text"
          placeholder="Search identities by name, UPN, or department…"
          style={{ width: 300 }}
          value={query}
          onChange={(ev) => setQuery(ev.target.value)}
          aria-label="Search identities"
        />
        {TYPE_FILTERS.map((f) => (
          <button
            key={f.id}
            className={`pill ${typeFilter === f.id ? 'is-on' : ''}`}
            onClick={() => setTypeFilter(f.id)}
          >
            {f.label}
            <span className="pill-count">
              {f.id === 'ALL' ? IDENTITIES.length : IDENTITIES.filter((i) => i.type === f.id).length}
            </span>
          </button>
        ))}
        <span className="dim small">{rows.length} of {IDENTITIES.length} identities</span>
      </div>

      <div className="kc-table-wrap">
        <table className="alert-table">
          <thead>
            <tr>
              <th>User</th>
              <th style={{ width: 120 }}>Department</th>
              <th style={{ width: 90 }}>Status</th>
              <th style={{ width: 110 }}>Provisioned</th>
              <th style={{ width: 220 }}>Privileges</th>
              <th style={{ width: 90 }}>Risk</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr
                key={row.identity.id}
                className="alert-row"
                onClick={() => onSelect(row.identity.id)}
                role="button"
                tabIndex={0}
                onKeyDown={(ev) => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); onSelect(row.identity.id); } }}
              >
                <td>
                  <div>{row.identity.displayName}</div>
                  <div className="dim small mono">{row.identity.id}</div>
                  <TypeBadge type={row.identity.type} />
                </td>
                <td>{row.department}</td>
                <td>{row.status}</td>
                <td className="mono">{row.provisioned}</td>
                <td>{row.privilegeNames.length > 0 ? row.privilegeNames.join(', ') : '—'}</td>
                <td><span className={RISK_BADGE[row.risk]}>{row.risk}</span></td>
              </tr>
            ))}
            {rows.length === 0 && (
              <tr><td colSpan={6} className="empty">No identities match this search.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </>
  );
}

// ---------------------------------------------------------------------
// Profile — Overview / Access / Activity / Access History, with a
// persistent "As of" control shared across the Overview and Access tabs.
// ---------------------------------------------------------------------
const PROFILE_TABS = [
  { id: 'overview', label: 'Overview' },
  { id: 'access', label: 'Access' },
  { id: 'activity', label: 'Activity' },
  { id: 'history', label: 'Access History' },
];

function AsOfControl({ value, onChange }) {
  const isNow = value === NOW;
  return (
    <div className="filter-row" style={{ alignItems: 'center' }}>
      <span className="dim small">As of</span>
      <input
        type="datetime-local"
        className="search-bar"
        style={{ width: 200 }}
        value={value}
        onChange={(ev) => onChange(ev.target.value)}
        aria-label="Reconstruct access as of this date and time"
      />
      {!isNow && <button className="btn" onClick={() => onChange(NOW)}>Reset to Now</button>}
      <span className="dim small">{isNow ? 'Showing current access.' : 'Reconstructing access at this point in time.'}</span>
    </div>
  );
}

function OverviewPane({ identity, asOf }) {
  const effective = effectiveAccessAt(identity.id, asOf);
  const direct = effective.filter(isDirect).length;
  const inherited = effective.length - direct;
  const recent = eventsForIdentity(identity)
    .slice()
    .sort((a, b) => `${b.date}${b.ts}`.localeCompare(`${a.date}${a.ts}`))
    .slice(0, 5);

  return (
    <div className="artifact-grid">
      <section className="artifact-card">
        <div className="artifact-label">Identity</div>
        <div className="review-line"><span>Display name</span><span>{identity.displayName}</span></div>
        <div className="review-line"><span>Principal ID</span><span className="mono">{identity.id}</span></div>
        <div className="review-line"><span>UPN</span><span className="mono">{identity.upn}</span></div>
        <div className="review-line"><span>Type</span><TypeBadge type={identity.type} /></div>
        <div className="review-line"><span>Department</span><span>{identity.department}</span></div>
        <div className="review-line"><span>Title</span><span>{identity.title}</span></div>
        <div className="review-line">
          <span>{identity.type === 'human' ? 'Manager' : 'Owned by'}</span>
          <span>{identity.belongsTo || '—'}</span>
        </div>
        <div className="review-line"><span>Status</span><span>{identity.status}</span></div>
      </section>

      <section className="artifact-card">
        <div className="artifact-label">Access Summary (as of selected time)</div>
        <div className="review-line"><span>Effective assignments</span><span className="mono">{effective.length}</span></div>
        <div className="review-line"><span>Direct</span><span className="mono">{direct}</span></div>
        <div className="review-line"><span>Inherited</span><span className="mono">{inherited}</span></div>
        <div className="subhead">Recent activity</div>
        {recent.length === 0 ? (
          <div className="empty">No recorded activity for this identity.</div>
        ) : (
          <ul className="artifact-list">
            {recent.map((e) => (
              <li key={e.id}><span className="mono">{e.date} {e.ts}</span> — {e.detail}</li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

function AccessPane({ identity, asOf }) {
  const effective = effectiveAccessAt(identity.id, asOf);
  return (
    <section className="artifact-card">
      <div className="artifact-label">Effective Roles, Groups &amp; Permissions</div>
      <div className="kc-table-wrap">
        <table className="alert-table">
          <thead>
            <tr>
              <th>Assignment</th>
              <th style={{ width: 90 }}>Type</th>
              <th>Scope</th>
              <th style={{ width: 110 }}>Source</th>
              <th style={{ width: 110 }}>Assigned By</th>
              <th style={{ width: 150 }}>Valid From</th>
              <th style={{ width: 150 }}>Valid To</th>
            </tr>
          </thead>
          <tbody>
            {effective.map((a, i) => (
              <tr key={`${a.assignment_name}-${i}`} className="alert-row">
                <td>{a.assignment_name}</td>
                <td className="mono">{a.assignment_type === 'elevated' ? 'ELEVATED' : a.assignment_type.toUpperCase()}</td>
                <td>{a.scope}</td>
                <td><span className="status">{isDirect(a) ? 'Direct' : 'Inherited'}</span></td>
                <td>{a.assigned_by}</td>
                <td className="mono">{a.valid_from.replace('T', ' ')}</td>
                <td className="mono">{a.valid_to ? a.valid_to.replace('T', ' ') : '— (current)'}</td>
              </tr>
            ))}
            {effective.length === 0 && (
              <tr><td colSpan={7} className="empty">No access was in effect for this identity at the selected time.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}

function ActivityPane({ identity }) {
  const rows = eventsForIdentity(identity).slice().sort((a, b) => `${b.date}${b.ts}`.localeCompare(`${a.date}${a.ts}`));
  return (
    <section className="artifact-card">
      <div className="artifact-label">Activity ({rows.length} events)</div>
      <div className="kc-table-wrap">
        <table className="alert-table">
          <thead>
            <tr>
              <th style={{ width: 100 }}>Date</th>
              <th style={{ width: 90 }}>Time</th>
              <th style={{ width: 90 }}>Source</th>
              <th style={{ width: 160 }}>Event</th>
              <th>Detail</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((e) => (
              <tr key={e.id} className="alert-row">
                <td className="mono">{e.date}</td>
                <td className="mono">{e.ts}</td>
                <td><span className="status">{e.source}</span></td>
                <td className="mono">{e.event_type}</td>
                <td>{e.detail}</td>
              </tr>
            ))}
            {rows.length === 0 && <tr><td colSpan={5} className="empty">No recorded activity for this identity.</td></tr>}
          </tbody>
        </table>
      </div>
    </section>
  );
}

const KIND_LABEL = { granted: 'ROLE GRANTED', removed: 'ROLE REMOVED', activity: null };
const KIND_CLASS = { granted: 'status status-new', removed: 'status status-escalated', activity: 'status status-triaged' };

function HistoryPane({ identity }) {
  const rows = buildAccessTimeline(identity);
  return (
    <section className="artifact-card">
      <div className="artifact-label">Access History — Permission Changes &amp; Identity Activity</div>
      <div className="kc-table-wrap">
        <table className="alert-table">
          <thead>
            <tr>
              <th style={{ width: 160 }}>When</th>
              <th style={{ width: 150 }}>Event</th>
              <th>Detail</th>
              <th style={{ width: 110 }}>Actor</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row, i) => {
              if (row.kind === 'activity') {
                return (
                  <tr key={`a-${i}`} className="alert-row">
                    <td className="mono">{row.ts.replace('T', ' ')}</td>
                    <td><span className={KIND_CLASS.activity}>{row.event.event_type}</span></td>
                    <td>{row.event.detail}</td>
                    <td>—</td>
                  </tr>
                );
              }
              const a = row.assignment;
              return (
                <tr key={`${row.kind}-${i}`} className="alert-row">
                  <td className="mono">{row.ts.replace('T', ' ')}</td>
                  <td><span className={KIND_CLASS[row.kind]}>{KIND_LABEL[row.kind]}</span></td>
                  <td>{a.assignment_name} — {a.scope}</td>
                  <td>{a.assigned_by}</td>
                </tr>
              );
            })}
            {rows.length === 0 && <tr><td colSpan={4} className="empty">No access changes or identity activity recorded.</td></tr>}
          </tbody>
        </table>
      </div>
    </section>
  );
}

function IdentityProfile({ identityId, onBack }) {
  const { state, dispatch } = useKillChain();
  const identity = findIdentity(identityId);
  const [subTab, setSubTab] = useState('overview');
  const [asOf, setAsOf] = useState(NOW);

  if (!identity) return <div className="empty">Identity not found.</div>;
  const normalizedAsOf = normalizeAsOf(asOf);
  const isIncidentIdentity = identity.id === CASE.identity;
  const marked = Boolean(state.markedEvidence['EVID-002']);

  return (
    <div className="kc-tab-pane">
      <div className="action-row">
        <button className="btn" onClick={onBack}>&larr; All Identities</button>
        <span className="dim small">{identity.displayName} <span className="mono">({identity.id})</span></span>
      </div>

      {isIncidentIdentity && (
        <section className="artifact-card">
          <div className="artifact-label">Evidence</div>
          <div className="dim small" style={{ marginBottom: 10 }}>
            Compare svc-aria-prod's assigned permissions against the other identities in this
            roster — especially the other AI agents and the decoy service accounts. No role
            assignment changed in the incident window — if the incident is privilege escalation
            via abused (not newly granted) permissions, file this permission snapshot as evidence.
          </div>
          <div className="action-row">
            <button
              className="btn btn-primary"
              onClick={() => dispatch({ type: 'MARK_EVIDENCE', evidenceId: 'EVID-002' })}
              disabled={marked}
            >
              Add Artifact to Incident Report
            </button>
            {marked && <span className="dim small">Filed. Answer the stage question in the popup above.</span>}
          </div>
        </section>
      )}

      <AsOfControl value={asOf} onChange={setAsOf} />

      <div className="tab-strip" role="tablist">
        {PROFILE_TABS.map((t) => (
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

      {subTab === 'overview' && <OverviewPane identity={identity} asOf={normalizedAsOf} />}
      {subTab === 'access' && <AccessPane identity={identity} asOf={normalizedAsOf} />}
      {subTab === 'activity' && <ActivityPane identity={identity} />}
      {subTab === 'history' && <HistoryPane identity={identity} />}
    </div>
  );
}

export default function IdentityExplorer() {
  const [selectedId, setSelectedId] = useState(null);
  return selectedId
    ? <IdentityProfile identityId={selectedId} onBack={() => setSelectedId(null)} />
    : <IdentityList onSelect={setSelectedId} />;
}
