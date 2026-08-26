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
  {
    id: 'svc-athena-legal',
    displayName: 'Athena Legal Assistant',
    upn: 'svc-athena-legal@northstar-research.test',
    type: 'ai',
    department: 'Legal',
    title: 'AI Agent — Legal Assistant',
    belongsTo: 'c.mueller',
    status: 'Active',
    agentLabel: 'Athena Legal Assistant',
  },
  {
    id: 'svc-scribe-hr',
    displayName: 'Scribe HR Assistant',
    upn: 'svc-scribe-hr@northstar-research.test',
    type: 'ai',
    department: 'HR',
    title: 'AI Agent — HR Assistant',
    belongsTo: null,
    status: 'Active',
    agentLabel: 'Scribe HR Assistant',
  },
  {
    id: 'v.torres',
    displayName: 'v.torres',
    upn: 'v.torres@northstar-research.test',
    type: 'human',
    department: 'Sales',
    title: 'Account Executive (Former)',
    belongsTo: null,
    status: 'Offboarded',
  },
  {
    id: 'svc-legacy-sync',
    displayName: 'svc-legacy-sync',
    upn: 'svc-legacy-sync@northstar-research.test',
    type: 'service',
    department: 'Sales',
    title: 'Legacy CRM Sync (Decommissioned)',
    belongsTo: 'e.brandt',
    status: 'Disabled',
  },
];

export const TYPE_LABELS = { human: 'Human', ai: 'AI Agent', service: 'Service Account' };

// Permissions/roles that count as "privileged" for the Identities table
// and the Access tab's privileged-access badge.
export const PRIVILEGED_ASSIGNMENTS = new Set([
  'Finance.Read', 'ExecutiveDocs.Read', 'Directory.Admin', 'Domain.Admin', 'CRM.Write', 'Backup.Write',
  'IT.Admin', 'Finance.Admin', 'Legal.Admin',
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

  // ---- baseline role provisioning for every other human identity (fills
  // out the Identities table's Provisioned/Privileges columns and each
  // profile's Access tab, which were previously empty for most staff) ----
  { principal_id: 'j.alvarez', assignment_type: 'role', assignment_name: 'Repo.Write',
    scope: 'Engineering source repositories (read/write)', source: 'Direct Assignment',
    valid_from: sd('2025-09-15T09:00:00'), valid_to: null, assigned_by: 'p.singh' },
  { principal_id: 'k.osei', assignment_type: 'role', assignment_name: 'Facilities.Write',
    scope: 'Facilities management system (read/write)', source: 'Direct Assignment',
    valid_from: sd('2026-02-02T09:00:00'), valid_to: null, assigned_by: 'p.singh' },
  { principal_id: 'p.singh', assignment_type: 'role', assignment_name: 'IT.Admin',
    scope: 'Tenant — IT operations administration', source: 'Direct Assignment',
    valid_from: sd('2024-11-01T09:00:00'), valid_to: null, assigned_by: 'Automated Provisioning' },
  { principal_id: 'd.park', assignment_type: 'role', assignment_name: 'Repo.Write',
    scope: 'Engineering source repositories (read/write)', source: 'Direct Assignment',
    valid_from: sd('2026-01-12T09:00:00'), valid_to: null, assigned_by: 'p.singh' },
  { principal_id: 'm.doyle', assignment_type: 'role', assignment_name: 'Finance.Write',
    scope: 'Accounts payable module (read/write)', source: 'Direct Assignment',
    valid_from: sd('2025-06-20T09:00:00'), valid_to: null, assigned_by: 'p.singh' },
  { principal_id: 't.nakamura', assignment_type: 'role', assignment_name: 'Procurement.Write',
    scope: 'Procurement system (read/write)', source: 'Direct Assignment',
    valid_from: sd('2025-08-04T09:00:00'), valid_to: null, assigned_by: 'p.singh' },
  { principal_id: 'l.fischer', assignment_type: 'role', assignment_name: 'Product.Write',
    scope: 'Product roadmap & specs (read/write)', source: 'Direct Assignment',
    valid_from: sd('2024-05-19T09:00:00'), valid_to: null, assigned_by: 'p.singh' },
  { principal_id: 'a.novak', assignment_type: 'role', assignment_name: 'Repo.Write',
    scope: 'Engineering source repositories (read/write)', source: 'Direct Assignment',
    valid_from: sd('2026-06-08T09:00:00'), valid_to: null, assigned_by: 'p.singh' },
  { principal_id: 'r.chen', assignment_type: 'role', assignment_name: 'Finance.Admin',
    scope: 'Finance repository (read/write, admin)', source: 'Direct Assignment',
    valid_from: sd('2023-10-02T09:00:00'), valid_to: null, assigned_by: 'p.singh' },
  { principal_id: 'e.brandt', assignment_type: 'role', assignment_name: 'CRM.Write',
    scope: 'CRM records (read/write)', source: 'Direct Assignment',
    valid_from: sd('2025-03-11T09:00:00'), valid_to: null, assigned_by: 'p.singh' },
  { principal_id: 'c.mueller', assignment_type: 'role', assignment_name: 'Legal.Admin',
    scope: 'Legal repository (read/write, admin)', source: 'Direct Assignment',
    valid_from: sd('2024-08-27T09:00:00'), valid_to: null, assigned_by: 'p.singh' },

  // ---- new AI agents (siblings of ARIA — different products, different
  // scopes, routine and unprivileged, for contrast against ARIA's excess) ----
  { principal_id: 'svc-athena-legal', assignment_type: 'group', assignment_name: 'AI-Agents-Prod',
    scope: 'Tenant — standard AI agent baseline group', source: 'Direct Assignment',
    valid_from: sd('2026-06-01T09:00:00'), valid_to: null, assigned_by: 'Automated Provisioning' },
  { principal_id: 'svc-athena-legal', assignment_type: 'role', assignment_name: 'Knowledge.Read',
    scope: 'Legal repository (read)', source: 'Group: AI-Agents-Prod',
    valid_from: sd('2026-06-01T09:00:00'), valid_to: null, assigned_by: 'Automated Provisioning' },
  { principal_id: 'svc-athena-legal', assignment_type: 'role', assignment_name: 'Directory.Read',
    scope: 'Employee directory (read)', source: 'Group: AI-Agents-Prod',
    valid_from: sd('2026-06-01T09:00:00'), valid_to: null, assigned_by: 'Automated Provisioning' },
  { principal_id: 'svc-scribe-hr', assignment_type: 'group', assignment_name: 'AI-Agents-Prod',
    scope: 'Tenant — standard AI agent baseline group', source: 'Direct Assignment',
    valid_from: sd('2026-04-20T09:00:00'), valid_to: null, assigned_by: 'Automated Provisioning' },
  { principal_id: 'svc-scribe-hr', assignment_type: 'role', assignment_name: 'Knowledge.Read',
    scope: 'HR repository (read)', source: 'Group: AI-Agents-Prod',
    valid_from: sd('2026-04-20T09:00:00'), valid_to: null, assigned_by: 'Automated Provisioning' },
  { principal_id: 'svc-scribe-hr', assignment_type: 'role', assignment_name: 'Directory.Read',
    scope: 'Employee directory (read)', source: 'Group: AI-Agents-Prod',
    valid_from: sd('2026-04-20T09:00:00'), valid_to: null, assigned_by: 'Automated Provisioning' },

  // ---- offboarded/disabled identities — access cleanly and fully revoked
  // (valid_to set), contrasting with svc-aria-prod's still-open-ended access ----
  { principal_id: 'v.torres', assignment_type: 'group', assignment_name: 'Sales-Team',
    scope: 'CRM records (read) & Sales shared drive', source: 'Direct Assignment',
    valid_from: sd('2025-11-03T09:00:00'), valid_to: sd('2026-07-25T17:00:00'), assigned_by: 'e.brandt' },
  { principal_id: 'svc-legacy-sync', assignment_type: 'role', assignment_name: 'CRM.Read',
    scope: 'CRM records (read)', source: 'Direct Assignment',
    valid_from: sd('2025-09-10T00:00:00'), valid_to: sd('2026-07-11T00:00:00'), assigned_by: 'e.brandt' },
  { principal_id: 'svc-legacy-sync', assignment_type: 'role', assignment_name: 'Directory.Read',
    scope: 'Employee directory (read)', source: 'Direct Assignment',
    valid_from: sd('2025-09-10T00:00:00'), valid_to: sd('2026-07-11T00:00:00'), assigned_by: 'e.brandt' },
];
