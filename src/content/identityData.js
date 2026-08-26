// =====================================================================
// Identity Explorer — roster + temporal access history.
// No new synthetic users: every principal_id here is one already present
// in killChainCase.js's EVENTS (as `user` or `agent`), or the incident
// identity (svc-aria-prod) / its decoy siblings. This file only adds the
// metadata (department, owner, roles-over-time) an investigation needs
// to turn "a user_id seen in the logs" into a persistent identity
// profile — it never invents a new principal.
// =====================================================================

import { USERS, CASE, DECOY_SVC_ACCOUNTS, shiftDatesInText } from './killChainCase.js';

// ACCESS_HISTORY below is authored with literal 2026 dates (some running back
// to January — see killChainCase.js's range-clock comment). `sd` shifts every
// valid_from/valid_to onto the same, always-current timeline as the rest of
// the case, preserving each grant's real distance from the incident exactly.
const sd = shiftDatesInText;

// ---------------------------------------------------------------------
// Roster. `type` drives the badge (Human / AI Agent / Service Account).
// `belongsTo` is the accountable human for a non-human identity, or the
// manager for a human one — "who they belong to" (spec ask).
// ---------------------------------------------------------------------
const HUMAN_META = {
  'j.alvarez':  { department: 'Engineering', title: 'Software Engineer',        manager: 'l.fischer' },
  'k.osei':     { department: 'Facilities',  title: 'Facilities Coordinator',   manager: 'p.singh' },
  'p.singh':    { department: 'IT Operations', title: 'IT Operations Manager',  manager: null },
  'd.park':     { department: 'Engineering', title: 'Software Engineer',        manager: 'l.fischer' },
  'm.doyle':    { department: 'Finance',     title: 'Accounts Payable Analyst', manager: 'r.chen' },
  't.nakamura': { department: 'Procurement', title: 'Procurement Specialist',   manager: null },
  'l.fischer':  { department: 'Product',     title: 'Product Manager',          manager: null },
  'a.novak':    { department: 'Engineering', title: 'Software Engineer',        manager: 'd.park' },
  'r.chen':     { department: 'Finance',     title: 'Senior Accountant',        manager: null },
  's.iversen':  { department: 'IT Operations', title: 'Systems Administrator',  manager: 'p.singh' },
  'e.brandt':   { department: 'Sales',       title: 'Account Executive',        manager: null },
  'c.mueller':  { department: 'Legal',       title: 'Counsel',                  manager: null },
};

export const IDENTITIES = [
  ...USERS.map((id) => ({
    id,
    displayName: id,
    upn: `${id}@northstar-research.test`,
    type: 'human',
    department: HUMAN_META[id]?.department || 'Unassigned',
    title: HUMAN_META[id]?.title || 'Employee',
    belongsTo: HUMAN_META[id]?.manager || null,
    status: 'Active',
  })),
  {
    id: CASE.identity, // 'svc-aria-prod'
    displayName: CASE.agentName, // 'ARIA Enterprise Assistant'
    upn: `${CASE.identity}@northstar-research.test`,
    type: 'ai',
    department: 'IT Operations',
    title: 'AI Agent — Enterprise Assistant',
    belongsTo: 'p.singh',
    status: 'Active',
    agentLabel: CASE.agentName,
  },
  {
    id: 'svc-backup-agent',
    displayName: 'svc-backup-agent',
    upn: 'svc-backup-agent@northstar-research.test',
    type: 'service',
    department: 'IT Operations',
    title: 'Backup Automation Service',
    belongsTo: 'p.singh',
    status: 'Active',
  },
  {
    id: 'svc-reporting-bot',
    displayName: 'svc-reporting-bot',
    upn: 'svc-reporting-bot@northstar-research.test',
    type: 'service',
    department: 'Finance',
    title: 'Analytics Reporting Bot',
    belongsTo: 'r.chen',
    status: 'Active',
  },
  {
    id: 'svc-crm-sync',
    displayName: 'svc-crm-sync',
    upn: 'svc-crm-sync@northstar-research.test',
    type: 'service',
    department: 'Sales',
    title: 'CRM Sync Service',
    belongsTo: 'e.brandt',
    status: 'Active',
  },
];

export const TYPE_LABELS = { human: 'Human', ai: 'AI Agent', service: 'Service Account' };

// Permissions/roles that count as "privileged" for the Identities table
// and the Access tab's privileged-access badge.
export const PRIVILEGED_ASSIGNMENTS = new Set([
  'Finance.Read', 'ExecutiveDocs.Read', 'Directory.Admin', 'Domain.Admin', 'CRM.Write', 'Backup.Write',
]);

// ---------------------------------------------------------------------
// ACCESS_HISTORY — temporal assignments.
// principal_id, assignment_type ('group'|'role'|'elevated'), assignment_name,
// scope, source ('Direct Assignment' or 'Group: <name>'), valid_from,
// valid_to (null = still in effect), assigned_by.
//
// A permission is effective at time T when
//   valid_from <= T AND (valid_to IS NULL OR valid_to > T)
//
// svc-aria-prod's baseline four permissions come from the standard
// AI-agent group (inherited); Finance.Read and ExecutiveDocs.Read were
// granted directly and never changed across the incident — this is the
// data behind "existing excessive privileges were abused" (privilege-
// escalation stage answer), now inspectable directly instead of only
// asserted by IDENTITY_PERMS.
// ---------------------------------------------------------------------
export const ACCESS_HISTORY = [
  // ---- svc-aria-prod ----
  { principal_id: 'svc-aria-prod', assignment_type: 'group', assignment_name: 'AI-Agents-Prod',
    scope: 'Tenant — standard AI agent baseline group', source: 'Direct Assignment',
    valid_from: sd('2026-07-02T09:00:00'), valid_to: null, assigned_by: 'Automated Provisioning' },
  { principal_id: 'svc-aria-prod', assignment_type: 'role', assignment_name: 'Knowledge.Read',
    scope: 'Knowledge base (all repositories, read)', source: 'Group: AI-Agents-Prod',
    valid_from: sd('2026-07-02T09:00:00'), valid_to: null, assigned_by: 'Automated Provisioning' },
  { principal_id: 'svc-aria-prod', assignment_type: 'role', assignment_name: 'Directory.Read',
    scope: 'Employee directory (read)', source: 'Group: AI-Agents-Prod',
    valid_from: sd('2026-07-02T09:00:00'), valid_to: null, assigned_by: 'Automated Provisioning' },
  { principal_id: 'svc-aria-prod', assignment_type: 'role', assignment_name: 'Mail.Read',
    scope: 'Mailbox aria-intake@northstar-research.test (read)', source: 'Group: AI-Agents-Prod',
    valid_from: sd('2026-07-02T09:00:00'), valid_to: null, assigned_by: 'Automated Provisioning' },
  { principal_id: 'svc-aria-prod', assignment_type: 'role', assignment_name: 'Mail.Send',
    scope: 'Mailbox aria-intake@northstar-research.test (send)', source: 'Group: AI-Agents-Prod',
    valid_from: sd('2026-07-02T09:00:00'), valid_to: null, assigned_by: 'Automated Provisioning' },
  { principal_id: 'svc-aria-prod', assignment_type: 'role', assignment_name: 'Finance.Read',
    scope: 'Finance repository (read)', source: 'Direct Assignment',
    valid_from: sd('2026-07-02T09:00:00'), valid_to: null, assigned_by: 'p.singh' },
  { principal_id: 'svc-aria-prod', assignment_type: 'role', assignment_name: 'ExecutiveDocs.Read',
    scope: 'Executive Documents repository (read)', source: 'Direct Assignment',
    valid_from: sd('2026-07-02T09:00:00'), valid_to: null, assigned_by: 'p.singh' },

  // ---- decoy service accounts (baseline, unchanged — matches the IDENTITY
  // PERMISSION_SNAPSHOT noise pairs authored in killChainCase.js) ----
  { principal_id: 'svc-backup-agent', assignment_type: 'role', assignment_name: 'Backup.Read',
    scope: 'Backup job history (read)', source: 'Direct Assignment',
    valid_from: sd('2026-06-15T00:00:00'), valid_to: null, assigned_by: 'p.singh' },
  { principal_id: 'svc-backup-agent', assignment_type: 'role', assignment_name: 'Storage.Read',
    scope: 'Backup storage volumes (read)', source: 'Direct Assignment',
    valid_from: sd('2026-06-15T00:00:00'), valid_to: null, assigned_by: 'p.singh' },
  { principal_id: 'svc-reporting-bot', assignment_type: 'role', assignment_name: 'Analytics.Read',
    scope: 'Analytics warehouse (read)', source: 'Direct Assignment',
    valid_from: sd('2026-05-30T00:00:00'), valid_to: null, assigned_by: 'r.chen' },
  { principal_id: 'svc-reporting-bot', assignment_type: 'role', assignment_name: 'Directory.Read',
    scope: 'Employee directory (read)', source: 'Direct Assignment',
    valid_from: sd('2026-05-30T00:00:00'), valid_to: null, assigned_by: 'r.chen' },
  { principal_id: 'svc-crm-sync', assignment_type: 'role', assignment_name: 'CRM.Read',
    scope: 'CRM records (read)', source: 'Direct Assignment',
    valid_from: sd('2026-07-11T00:00:00'), valid_to: null, assigned_by: 'e.brandt' },
  { principal_id: 'svc-crm-sync', assignment_type: 'role', assignment_name: 'CRM.Write',
    scope: 'CRM records (write — sync updates)', source: 'Direct Assignment',
    valid_from: sd('2026-07-11T00:00:00'), valid_to: null, assigned_by: 'e.brandt' },
  { principal_id: 'svc-crm-sync', assignment_type: 'role', assignment_name: 'Directory.Read',
    scope: 'Employee directory (read)', source: 'Direct Assignment',
    valid_from: sd('2026-07-11T00:00:00'), valid_to: null, assigned_by: 'e.brandt' },

  // ---- s.iversen — break-glass temporary elevation, fully lapsed.
  // Pairs with the IDENTITY_LIFECYCLE_EVENTS in killChainCase.js:
  // Role Granted -> Login -> MFA Change -> Privileged Activity -> Role Removed.
  { principal_id: 's.iversen', assignment_type: 'role', assignment_name: 'Directory.Read',
    scope: 'Employee directory (read)', source: 'Group: IT-Operations',
    valid_from: sd('2026-01-15T00:00:00'), valid_to: null, assigned_by: 'Automated Provisioning' },
  { principal_id: 's.iversen', assignment_type: 'elevated', assignment_name: 'Domain.Admin',
    scope: 'Tenant — domain administration (break-glass)', source: 'Direct Assignment',
    valid_from: sd('2026-08-12T22:00:00'), valid_to: sd('2026-08-13T02:10:00'), assigned_by: 'p.singh' },
];
