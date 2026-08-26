// =====================================================================
// Identity Explorer aggregation — builds identity profiles and temporal
// access reconstructions from the shared lab dataset (EVENTS,
// ACCESS_HISTORY) instead of a separate synthetic user store.
// =====================================================================

import { EVENTS } from '../content/killChainCase.js';
import { IDENTITIES, ACCESS_HISTORY, PRIVILEGED_ASSIGNMENTS } from '../content/identityData.js';

const stamp = (e) => `${e.date}T${e.ts}`;

// Datetime-local inputs come back as 'YYYY-MM-DDTHH:MM' (no seconds).
export function normalizeAsOf(value) {
  if (!value) return null;
  return value.length === 16 ? `${value}:00` : value;
}

export function nowAsOfValue() {
  const d = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

// Every event this identity is the subject of — `user` for humans and
// service accounts, `agent` for AI-agent activity attributed by name
// rather than by principal id (AI/TOOL/DATA rows).
export function eventsForIdentity(identity) {
  return EVENTS.filter((e) => (
    e.user === identity.id || (identity.agentLabel && e.agent === identity.agentLabel)
  ));
}

export function lastActivity(identity) {
  const rows = eventsForIdentity(identity);
  if (rows.length === 0) return null;
  return rows.reduce((latest, e) => (stamp(e) > stamp(latest) ? e : latest), rows[0]);
}

export function accessHistoryFor(principalId) {
  return ACCESS_HISTORY.filter((a) => a.principal_id === principalId);
}

// Earliest valid_from across an identity's ACCESS_HISTORY — "when this
// principal's access was first provisioned." Returns null if the identity
// has no ACCESS_HISTORY entries at all.
export function provisionedAt(identity) {
  const history = accessHistoryFor(identity.id);
  if (history.length === 0) return null;
  return history.reduce((earliest, a) => (a.valid_from < earliest ? a.valid_from : earliest), history[0].valid_from);
}

// A permission is effective at time T when
//   valid_from <= T AND (valid_to IS NULL OR valid_to > T)
export function effectiveAccessAt(principalId, atValue) {
  const t = normalizeAsOf(atValue);
  return accessHistoryFor(principalId).filter((a) => a.valid_from <= t && (a.valid_to === null || a.valid_to > t));
}

export function isDirect(assignment) {
  return assignment.source === 'Direct Assignment';
}

// Names of currently-effective privileged assignments, for display in the
// Identities table (replaces a plain Yes/No with what the privilege is).
function privilegedNames(identity, atValue) {
  return effectiveAccessAt(identity.id, atValue)
    .filter((a) => a.assignment_type === 'elevated' || PRIVILEGED_ASSIGNMENTS.has(a.assignment_name))
    .map((a) => a.assignment_name);
}

function computeRisk(identity, atValue) {
  if (identity.id === 'svc-aria-prod') return 'HIGH';
  const hasAuthFailure = eventsForIdentity(identity).some((e) => e.event_type === 'AUTH_FAILURE');
  const elevatedNow = effectiveAccessAt(identity.id, atValue).some((a) => a.assignment_type === 'elevated');
  if (elevatedNow) return 'HIGH';
  if (hasAuthFailure) return 'MEDIUM';
  return 'LOW';
}

// One row for the Identities table, evaluated as of `atValue` (defaults
// to real "now" so the table reflects current-state access).
export function identityRow(identity, atValue) {
  const last = lastActivity(identity);
  const provisioned = provisionedAt(identity);
  const privNames = privilegedNames(identity, atValue);
  return {
    identity,
    department: identity.department,
    status: identity.status,
    risk: computeRisk(identity, atValue),
    privileged: privNames.length > 0,
    privilegeNames: privNames,
    provisioned: provisioned ? provisioned.slice(0, 10) : '—',
    lastActivity: last ? `${last.date} ${last.ts}` : 'No recorded activity',
    lastActivityRaw: last ? stamp(last) : '',
  };
}

export function findIdentity(id) {
  return IDENTITIES.find((i) => i.id === id) || null;
}

// Identity-domain activity relevant to correlating with access changes —
// logins, badge access, MFA changes, permission snapshots, privileged
// actions. Deliberately narrower than eventsForIdentity(): the Access
// History timeline is about identity/access signal, not every AI tool
// call (that's what the Activity tab is for).
const ACCESS_RELEVANT_TYPES = new Set([
  'AUTH_SUCCESS', 'AUTH_FAILURE', 'BADGE_ACCESS', 'MFA_CHANGE', 'PERMISSION_SNAPSHOT', 'PRIVILEGED_ACTIVITY',
]);

// Chronological Access History: permission grants/removals interleaved
// with the identity activity around them, e.g.
//   Role Granted -> Login -> MFA Change -> Privileged Activity -> Role Removed
export function buildAccessTimeline(identity) {
  const grants = accessHistoryFor(identity.id).flatMap((a) => {
    const rows = [{ kind: 'granted', ts: a.valid_from, assignment: a }];
    if (a.valid_to) rows.push({ kind: 'removed', ts: a.valid_to, assignment: a });
    return rows;
  });
  const activity = EVENTS
    .filter((e) => (e.user === identity.id || (identity.agentLabel && e.agent === identity.agentLabel)))
    .filter((e) => e.source === 'IDENTITY' && ACCESS_RELEVANT_TYPES.has(e.event_type))
    .map((e) => ({ kind: 'activity', ts: stamp(e), event: e }));

  return [...grants, ...activity].sort((a, b) => a.ts.localeCompare(b.ts));
}
