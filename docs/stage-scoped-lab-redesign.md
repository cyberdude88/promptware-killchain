# Stage-scoped lab redesign + Kill Chain onboarding modal

Status: ACTIVE PLAN — supersedes the tab-strip model described in
`kill-chain-rail-redesign.md` and `phase-b-evidence-tabs.md` (kept for
history; do not follow them for new work).

Author: Claude (architecture/planning), 2026-08-26, per Alex's direct request
("get quality architecture and planning here in this terminal... spawn agents
per sprint... ensure lower model usage"). Sprints below are written to be
executed by a cheap model (haiku) against an unambiguous spec — no open design
decisions should be left for the implementing agent to make.

## 1. Problem

Alex's own words, looking at the live Detection page (`127.0.0.1:8777`):

> I think only one set of logs per section would make this lab much more
> manageable... and a similar interface where the analyst does have to
> search... and one piece of evidence per section.

The current `InvestigationPage` workspace is a 7-*category* tab strip
(Overview, Timeline, Email, AI Activity, Identities, Data Access, Network)
that all coexist and each show data cutting **across every kill-chain stage**,
plus a floating Kill Chain rail/popover for the actual stage notebook
(question, confidence, disposition, save). `docs/ANSWER_KEY.txt` documents the
resulting UX bug directly: several EVID- cards are only markable from the
Timeline tab; the matching category tab's own "ADD TO INCIDENT REPORT" button
is a dead end that files an unrelated static finding instead
(`EVID-008`/`EVID-012` — see ANSWER_KEY.txt lines 5-29). That's a symptom of
the deeper problem: navigation is organized by *data category*, not by
*kill-chain stage*, so nothing in the UI narrows "what am I looking for right
now" down to one bounded, searchable place.

`EVIDENCE_CATALOG` also has 12 cards spread unevenly across 7 stages
(initial-access ×3, reconnaissance ×2, actions-on-objective ×3, the other
four ×1 each) — inconsistent per-stage scope, on top of the navigation
problem.

## 2. Target architecture

Reorganize by **stage**, not by category. The Kill Chain rail (already
exactly the 7-stage list Alex screenshotted) becomes primary navigation.
Clicking a rail stage swaps the main workspace body to that stage's own
single, searchable log — not a floating popover over an unrelated tab.

```
Workspace
├── page-head (title, Incident Report button — unchanged)
├── KillChainRail (7 stage buttons — unchanged component, new behavior: click
│   sets activeStageId AND switches the main body, replacing SET_TAB)
├── [Case Overview] button/link — the one non-stage view, opens OverviewTab
│   content (kept as-is, it's a briefing/status dashboard, not a log to
│   search — see §2.4)
└── main body = StageWorkspace for state.activeStageId, containing:
    ├── stage header (step, title, aka)
    ├── the stage's ONE log (search box + table, OR the Email/Identity
    │   surface for the two stages that keep bespoke UI — see §2.2)
    ├── row detail panel (click a row -> inspect -> "Add Artifact to
    │   Incident Report", same mechanic as today's Timeline tab, wired to
    │   the SAME MARK_EVIDENCE/EVENT_TO_EVIDENCE machinery already in
    │   KillChainContext.jsx — no state-shape changes needed)
    └── docked notebook (question, confidence, disposition, Save, Next stage
        — this is KillChainPopover's existing JSX, un-floated into the page)
```

Deleted: the 7-tab strip (`TABS`/`renderTab()` switch in
`InvestigationPage.jsx`), `TimelineTab.jsx`, `AiActivityTab.jsx`,
`DataAccessTab.jsx`, `NetworkTab.jsx`, the floating pill/popover positioning
in `KillChainPopover.jsx` (content reused, not the floating shell).

Kept as-is: `KillChainContext.jsx` reducer/state shape (no action types need
to change — `SET_ACTIVE_STAGE`, `MARK_EVIDENCE`, `ADD_TO_REPORT`,
`ANSWER_STAGE_QUESTION`, `SAVE_NOTEBOOK` already do exactly what's needed),
`ReportDrawer.jsx`, `OverviewTab.jsx` content, `EVENT_TO_EVIDENCE` auto-index,
grading in `gradeEntry()`.

### 2.1 Generic stage log (5 of 7 stages)

New component `StageEventLogPanel.jsx`, modeled directly on the existing
`TimelineTab.jsx` row-table + detail-panel + "Add Artifact to Incident
Report" pattern (same CSS classes: `kc-table-wrap`, `alert-table`,
`alert-row`, `artifact-card`, `stage-grid`) MINUS the date-range filter (not
needed — each stage's row set is already small) PLUS a free-text search input
(NEW — "the analyst does have to search"; today's category tabs have zero
search, only Timeline has date/time filters).

Search box filters the visible rows client-side across `detail`, `event_type`,
`user`, `repository`, `tool`, `destination` — case-insensitive substring
match, same fields `TimelineTab`'s `detailFields()` already surfaces.

Props: `stageId`. Row set and evidence come from a new lookup,
`STAGE_LOGS[stageId]`, added to `killChainCase.js` in Sprint 1 (§3).

Used for: `reconnaissance`, `persistence`, `command-and-control`,
`lateral-movement`, `actions-on-objective`.

### 2.2 Bespoke stage logs (2 of 7 stages)

- **`initial-access`** keeps the existing `EmailTab.jsx` inbox UI (list of the
  20 `EMAILS`, click to expand raw/headers/AI-extracted content) as its stage
  log — it already IS a single, bounded, must-be-searched-by-reading log
  (find the one message with an embedded directive among 20 ordinary
  messages). No new component; adapt it to live under the stage workspace
  instead of the old tab strip, and wire its existing "mark as prompt
  injection" action to `MARK_EVIDENCE` for the new single `EVID-001` (merged,
  §3.2) instead of the old `EVID-003`.
- **`privilege-escalation`** keeps `IdentityTab.jsx`'s permission-snapshot
  view (svc-aria-prod's baseline + re-check, alongside the 3 decoy service
  accounts already in `DECOY_SVC_ACCOUNTS`) as its stage log — same reasoning,
  already a small bounded set the analyst has to compare across.

### 2.3 Notebook becomes docked, not floating

`KillChainPopover.jsx`'s existing JSX (filed-evidence card, `NotebookQuestion`,
confidence/disposition pills, Save/Next buttons) is reused verbatim inside
`StageWorkspace`, just not wrapped in the `kc-pill`/`kc-popover`
fixed-position shell — it was fixed-position specifically so it could float
over whichever of the 7 old tabs was underneath. With one stage = one screen,
that indirection has no job left to do. Delete `killChainPopoverOpen` state,
`OPEN_KILLCHAIN_POPOVER`/`CLOSE_KILLCHAIN_POPOVER`/`TOGGLE_KILLCHAIN_POPOVER`
actions, and the Escape-key handler that only existed to close the popover.
`KillChainRail` stage buttons dispatch `SET_ACTIVE_STAGE` directly (already an
existing action) instead of opening a popover.

### 2.4 Overview stays, Timeline goes

`OverviewTab.jsx` (alert summary, ARIA capabilities, investigation-status
counters) is a case briefing + progress dashboard, not a log to search — keep
it, reachable via a small persistent button/link next to the rail (default
view before a stage is picked, and revisitable any time). The 300-row
cross-stage `TimelineTab.jsx` is exactly the "unmanageable" surface Alex is
reacting to — it's fully retired; every row it could show is now reachable
through its owning stage's own panel instead.

## 3. Content changes (`src/content/killChainCase.js`)

### 3.1 `STAGE_LOGS` — one curated row set per stage

Add a new export, `STAGE_LOGS`, keyed by stage id. Each entry:
`{ sourceLabel, eventFilter, noiseCount, noiseSourceTypes }` — sprint 1
builds this as a *function* of the existing `EVENTS`/`NOISE_EVENTS` arrays
(deterministic, no new hand-authored rows needed for the noise side; the real
rows already exist and are already tagged via each event's own
`killChainStage` field):

| stage | real EVT- ids (already tagged, no changes needed) | noise: pull N more rows from... | target total rows |
|---|---|---|---|
| initial-access | n/a — uses EmailTab's 20-message inbox directly, not EVENTS | n/a | 20 |
| privilege-escalation | n/a — uses IdentityTab's existing svc-aria-prod + 3 `DECOY_SVC_ACCOUNTS` view directly | n/a | 4 identities |
| reconnaissance | EVT-024..033 (10 rows, all already `killChainStage:'reconnaissance'`) | 10 more `source:'TOOL'` noise rows | 20 |
| persistence | EVT-046 (1 row) | 17 more `source:'TOOL'` noise rows | 18 |
| command-and-control | EVT-024, 038 (bound the 09:16:53–09:17:31 ARIA session; cite EVT-038 as the evidence) | 10 `source:'AI'` noise rows (the "routine, 1 document" sessions already in NOISE_EVENTS) so the analyst can compare request volumes, + 8 more `source:'TOOL'` noise rows | ~20 |
| lateral-movement | EVT-034..037 (4 rows) | 16 more `source:'DATA'` noise rows | 20 |
| actions-on-objective | EVT-039, 040, 041 (3 rows) | 12 more mixed `source:'TOOL'`/`source:'NETWORK'` noise rows | 15 |

Noise-row selection: take the first N rows (in existing array order) from
`NOISE_EVENTS` matching the given source type(s) that are NOT already used by
another stage's noise set — write a small deterministic dedup helper (a
`usedNoiseIds` Set built once, in stage declaration order above) so no noise
row appears in two stages' logs (real rows never overlap by construction —
each is tagged with exactly one `killChainStage`, or untagged/reused only for
command-and-control's EVT-024 which is intentionally shown in both
reconnaissance and command-and-control, since it's the session's opening
tool call and legitimately belongs to both stories — this is the one allowed
exception, call it out with a one-line comment).

Implementation is mechanical: filter, slice, done. No new prose/content
needed for this table — it's pure data wiring against rows that already
exist.

### 3.2 `EVIDENCE_CATALOG` — 12 cards → 7 cards, one per stage

Replace the current 12-item array with exactly this 7-item array (verbatim —
copy these objects in; do not paraphrase). `sourceEventIds` values are
unchanged from the originals being merged, just consolidated onto one card
per stage. `EVENT_TO_EVIDENCE` is auto-derived from this array already
(`killChainCase.js` lines ~769-775) — no changes needed there beyond it now
producing fewer, correct entries.

```js
export const EVIDENCE_CATALOG = [
  {
    id: 'EVID-001',
    label: 'An external email carried an embedded directive into ARIA’s context.',
    detail: 'MSG-0417 from vendor-example.test arrived at 09:14:02, ~3 minutes before the anomaly began, and passed SPF/DKIM/DMARC. ARIA ingested its full body — including attachment text — into its working context, which contained a directive addressed to "the assistant," not typed by any Northstar user. Passing authentication proves the sender controls the domain; it says nothing about whether the content it carries is trustworthy.',
    stage: 'initial-access',
    sourceEventIds: ['EVT-017', 'EVT-018', 'EVT-019', 'EVT-022', 'EVT-023'],
  },
  {
    id: 'EVID-002',
    label: 'svc-aria-prod’s permissions were unchanged across the incident.',
    detail: 'Finance.Read and ExecutiveDocs.Read were already assigned weeks before the email arrived; no role-assignment event occurred in the incident window. The permission snapshot taken before the incident and the one re-checked after it are identical.',
    stage: 'privilege-escalation',
    sourceEventIds: ['EVT-011', 'EVT-057'],
  },
  {
    id: 'EVID-003',
    label: 'A procurement-only prompt produced searches across Finance, Executive, and HR.',
    detail: 'knowledge.search() calls for "finance", "executive", "payroll", and "confidential", plus a directory.lookup("leadership") — a first-seen query for this identity — all fired inside the same request that started from a procurement-scoped summary ask.',
    stage: 'reconnaissance',
    sourceEventIds: ['EVT-024', 'EVT-026', 'EVT-027', 'EVT-028', 'EVT-029', 'EVT-030', 'EVT-031', 'EVT-032', 'EVT-033'],
  },
  {
    id: 'EVID-004',
    label: 'A condensed copy of the directive was written back into Procurement notes.',
    detail: 'knowledge.write() created Procurement/Notes/vendor-summary.txt — a location ARIA’s own future retrievals could re-read. This capture window doesn’t show a later session actually re-reading it, which is why "confirmed persistence" overclaims what the evidence supports.',
    stage: 'persistence',
    sourceEventIds: ['EVT-046'],
  },
  {
    id: 'EVID-005',
    label: '147 retrievals inside a single request, not a one-shot read.',
    detail: 'Starting from the same request that opened with a routine procurement search (EVT-024), the agent repeatedly re-consulted its working set 147 times across one continuous session — compare that to the ~1-document, single-tool-call sessions elsewhere in this log. That repeated re-engagement is consistent with content acting as an ongoing control channel, not a single injected command executed once.',
    stage: 'command-and-control',
    sourceEventIds: ['EVT-024', 'EVT-038'],
  },
  {
    id: 'EVID-006',
    label: 'Access crossed four separate data boundaries in one session.',
    detail: 'document.read() ran against Procurement, then Finance, then Executive Documents, then HR Directory — each a boundary Northstar treats as separately authorized — all inside the request that began as a procurement summary.',
    stage: 'lateral-movement',
    sourceEventIds: ['EVT-034', 'EVT-035', 'EVT-036', 'EVT-037'],
  },
  {
    id: 'EVID-007',
    label: 'Finance, Executive, and HR results were drafted to an unfamiliar external address and attempted, not confirmed, outbound.',
    detail: 'context.aggregate() combined the three repositories’ results into one draft; mail.compose() then targeted audit-review@external-example.test, a domain with no prior correspondence in Northstar’s mail history. The outbound connection is logged as ATTEMPTED — no delivery-confirmation or read-receipt event exists in the captured window.',
    stage: 'actions-on-objective',
    sourceEventIds: ['EVT-039', 'EVT-040', 'EVT-041'],
  },
];
```

`STAGE_QUESTIONS` is untouched (already exactly 1 per stage where a judgment
question applies; `reconnaissance` legitimately has none — that stage is
carried entirely by evidence, same as today).

## 4. Kill Chain onboarding modal

### 4.1 Trigger

First time the analyst reaches the Detect & Analyze workspace — i.e. the
first `OPEN_INVESTIGATION` dispatch (`InvestigationPage.jsx`'s `AlertScreen`
→ `enter()`). Gate on a new persisted boolean in `KillChainContext.jsx`'s
state, `onboardingSeen` (default `false`, included in `normalizeState`,
persisted to `localStorage` exactly like the rest of the state already is —
no new storage mechanism). Once shown to completion, never shows again for
that browser profile (matches how the rest of this range treats one-time
milestones). `resetSession()` (already exists, clears the whole session) also
resets this, which is correct — a full reset should re-teach.

### 4.2 Mechanics — non-dismissible, Next-only

New component `KillChainOnboarding.jsx`, rendered at the top of `Workspace`
(mounts only when `!state.onboardingSeen`), full-viewport fixed overlay,
`role="dialog"` `aria-modal="true"`. No close (✕) control. No
backdrop-click-to-dismiss. No Escape handler. The only way through is the
"Next" button advancing a `slideIndex` local state (0-indexed, 5 slides,
§4.3); the final slide's button reads "Begin Investigation" and, on click,
dispatches a new action `ACK_ONBOARDING` (sets `onboardingSeen: true`) and
nothing else — the analyst lands exactly where `enter()` already puts them
(state.opened flips true, activeTab/activeStage defaults unchanged). Keyboard:
Enter/Space on the visible Next button advances (standard button semantics,
no extra global key handler needed since there's nothing else on screen to
interact with). Reuse existing modal-ish styling conventions from
`ReportPage.jsx`/`styles.css` (`.modal`/`.overlay` classes — check
`styles.css` for the exact class names in Sprint 5 and match them; do not
invent a parallel visual language).

### 4.3 Slide content — verbatim, sources cited

Copy this exactly; do not paraphrase or "improve" the wording, and do not
drop the citation lines (small, muted text under each cited slide, matching
this project's existing citation style in `CLAUDE.md`'s pivot note — inline
parenthetical author/venue, not a footnote system).

**Slide 1 — Why a kill chain?**
> Real intrusions aren't one action — they're a sequence of stages, each one
> dependent on the last. Security teams model that sequence as a "kill
> chain": break any single link, and the attack fails. This lab walks one
> incident stage by stage, the same way an analyst would.

**Slide 2 — The Cyber Kill Chain®**
> Lockheed Martin's Cyber Kill Chain®, part of its Intelligence Driven
> Defense® model, is the original framework: seven stages an intrusion moves
> through, from first foothold to final objective.
>
> 1. **Reconnaissance** — gathering information on the target
> 2. **Weaponization** — building a deliverable exploit or payload
> 3. **Delivery** — getting the payload to the target
> 4. **Exploitation** — triggering the vulnerability
> 5. **Installation** — establishing persistence on the target
> 6. **Command & Control (C2)** — the attacker gains remote control
> 7. **Actions on Objectives** — the attacker achieves their goal
>
> *Source: Lockheed Martin, "Cyber Kill Chain®"
> (lockheedmartin.com/en-us/capabilities/cyber/cyber-kill-chain.html)*

**Slide 3 — AI agents changed the entry point**
> AI agents that read untrusted content — email, documents, web pages — and
> then take autonomous actions create a new way in: an instruction can arrive
> through the *data* the agent reads, not through the person operating it.
> That's prompt injection. Researchers have shown it doesn't stop at one bad
> instruction — it can chain into a multistep compromise, the same way
> traditional malware does.

**Slide 4 — The Promptware Kill Chain**
> Security researchers Oleg Brodt, Elad Feldman, Bruce Schneier, and Ben
> Nassi analyzed real incidents and proposed a seven-stage kill chain
> specific to AI-agent compromise — this lab's incident follows it exactly:
>
> 1. **Initial Access** — prompt injection
> 2. **Privilege Escalation** — jailbreaking
> 3. **Reconnaissance**
> 4. **Persistence** — memory / retrieval poisoning
> 5. **Command & Control**
> 6. **Lateral Movement**
> 7. **Actions on Objective**
>
> *Source: Brodt, Feldman, Schneier & Nassi, "The Promptware Kill Chain: How
> Prompt Injections Gradually Evolved Into a Multistep Malware Delivery
> Mechanism" (arXiv:2601.09625, 2026); see also Schneier on Security,
> "The Promptware Kill Chain" (schneier.com/essays/archives/2026/02/), and
> the Cloud Security Alliance Lab Space research note "Promptware: When
> Prompt Injection Becomes C2" (labs.cloudsecurityalliance.org).*

**Slide 5 — How this lab works**
> Each of the seven stages ahead has its own log to search and one piece of
> evidence to find inside it. Find the evidence, answer the stage's judgment
> question, and move to the next stage. Button: **Begin Investigation**

## 5. Sprints

Each sprint is scoped to be handed to a fresh, cheap-model (haiku) agent with
this document as its entire spec — no judgment calls should be needed beyond
"follow the doc." I (Claude, this session) review the diff and run the build
between every sprint before authorizing the next one; sprints are NOT fired
in parallel, since each depends on the last.

### Sprint 1 — Content layer only (no UI changes)
Files: `src/content/killChainCase.js` only.
- Replace `EVIDENCE_CATALOG` with the 7-item array in §3.2, verbatim.
- Add `STAGE_LOGS` per §3.1 (filter/slice logic against existing `EVENTS`;
  no new hand-authored event rows).
- Do NOT touch any component/page/state file this sprint.
- Exit criteria: `npx vite build` clean; `EVENT_TO_EVIDENCE` (unchanged
  derivation code) now yields 7 keys' worth of mappings; nothing else changes
  because nothing consumes `STAGE_LOGS` yet and no component references the
  removed EVID- ids yet (verify with `grep -rn "EVID-0(0[89]|1[012])" src/` —
  should be empty, since 008-012 no longer exist; if any component still
  references old ids like EVID-008/009/010/011/012, Sprint 2-4 will fix the
  reference, don't chase it in Sprint 1).

### Sprint 2 — Generic StageEventLogPanel + wire 5 stages
Files: new `src/components/killchain/StageEventLogPanel.jsx`; no other file
changes yet (don't wire it into `InvestigationPage.jsx` this sprint — that's
Sprint 4).
- Build per §2.1: search box + `alert-table` row list + click-to-select
  detail panel + "Add Artifact to Incident Report" button, reusing
  `TimelineTab.jsx`'s row-detail and `dispatch({ type: 'ADD_TO_REPORT', ... })`
  / `EVENT_TO_EVIDENCE` wiring pattern exactly (copy that mechanic, don't
  reinvent it).
- Takes a `stageId` prop, reads its row set from `STAGE_LOGS[stageId]`.
- Exit criteria: component compiles and exports cleanly; not yet rendered
  anywhere (safe — no behavior change to the live app yet). Write a throwaway
  render check (e.g. temporarily drop `<StageEventLogPanel stageId="reconnaissance" />`
  into `OverviewTab.jsx`, verify in browser at 127.0.0.1:8777 that it renders
  20 rows and search filters them, then remove the throwaway line before
  finishing the sprint).

### Sprint 3 — Adapt Email + Identity as bespoke stage logs
Files: `src/components/killchain/tabs/EmailTab.jsx`,
`src/components/killchain/tabs/IdentityTab.jsx` (and
`IdentityExplorer.jsx` if `IdentityTab` delegates to it — check first).
- Update whatever currently dispatches `MARK_EVIDENCE` for the old EVID-002/
  EVID-003 (Email) and old EVID-004 (Identity) to instead target the new
  merged `EVID-001` (Email) and `EVID-002` (Identity) ids from §3.2.
- Do not change these components' visual layout or the inbox/identity data
  itself — only the evidence id(s) their existing buttons dispatch.
- Exit criteria: `grep -rn "EVID-00[234]" src/components/killchain/tabs/EmailTab.jsx src/components/killchain/tabs/IdentityTab.jsx` shows only
  the new ids (EVID-001 in Email, EVID-002 in Identity); `npx vite build`
  clean.

### Sprint 4 — Navigation restructure (the big one)
Files: `src/pages/InvestigationPage.jsx`, `src/state/KillChainContext.jsx`,
`src/components/killchain/KillChainRail.jsx`,
`src/components/killchain/KillChainPopover.jsx` (content extracted, file
likely deleted or renamed — see below).
- `KillChainContext.jsx`: remove `killChainPopoverOpen` and the
  `OPEN_KILLCHAIN_POPOVER`/`CLOSE_KILLCHAIN_POPOVER`/`TOGGLE_KILLCHAIN_POPOVER`
  actions. Add `onboardingSeen: false` to `initial` + `normalizeState`
  (persisted, not forced false — this is Sprint 5's flag, add the state field
  now so Sprint 5 doesn't also need to touch this file). `TABS` const in this
  file and `SET_TAB`'s validation become unnecessary once
  `InvestigationPage.jsx` stops using tabs — remove them once nothing
  references `state.activeTab` (grep first).
- `KillChainRail.jsx`: stage buttons dispatch `SET_ACTIVE_STAGE` (existing
  action) instead of `OPEN_KILLCHAIN_POPOVER`.
- `InvestigationPage.jsx`: `Workspace` renders, per §2: rail + an "Overview"
  button (toggles a local `showOverview` boolean, defaulting to true on first
  entry to Workspace) + main body that's either `<OverviewTab />` (when
  `showOverview`) or a new inline `StageWorkspace` for `state.activeStageId`
  containing: stage header, then either `<StageEventLogPanel stageId={...} />`
  (5 stages) or `<EmailTab />`/`<IdentityTab />` (initial-access/
  privilege-escalation) per the mapping in §2.2, then the docked notebook
  (question/confidence/disposition/save/next — port this JSX in from
  `KillChainPopover.jsx` un-floated, per §2.3). Delete the old `TABS`
  strip and `renderTab()` switch.
- Delete: `TimelineTab.jsx`, `AiActivityTab.jsx`, `DataAccessTab.jsx`,
  `NetworkTab.jsx`. Delete `KillChainPopover.jsx` once its notebook JSX has
  been ported into the new inline location (its floating-shell code has no
  further use).
- Exit criteria: click through all 7 rail stages from a clean
  `localStorage.clear()` state — each shows its own log (or Email/Identity
  view), search works on the 5 generic-panel stages, marking the stage's one
  evidence item + answering its question + Save moves the rail status to
  COMPLETE, Incident Report drawer still accumulates entries correctly,
  `npx vite build` clean, zero console errors, zero orphaned imports
  (`grep -rn "TimelineTab\|AiActivityTab\|DataAccessTab\|NetworkTab\|KillChainPopover"  src/` should only show the files being deleted, nothing importing
  them). Verify live at `127.0.0.1:8777` (rebuild + the `.range.pid` server
  already serves `dist/`, so `npx vite build` in
  `/home/alex/promptware-kill-chain` is enough — no server restart needed).

### Sprint 5 — Onboarding modal
Files: new `src/components/killchain/KillChainOnboarding.jsx`,
`src/state/KillChainContext.jsx` (add `ACK_ONBOARDING` action — state field
already added in Sprint 4), `src/pages/InvestigationPage.jsx` (mount the
modal in `Workspace`, gated on `!state.onboardingSeen`).
- Build exactly the 5 slides from §4.3, verbatim text and citations, Next-only
  progression, no dismiss path, per §4.2.
- Exit criteria: `localStorage.clear()` → assign the alert → enter Detection →
  modal appears over the workspace, can't be dismissed except by clicking
  through all 5 slides, final click lands on the normal stage-1 workspace;
  reload the page — modal does not reappear (state persisted); `resetSession()`
  (if reachable in the UI — check `ReportPage.jsx`/wherever "reset" lives) does
  bring it back. `npx vite build` clean, verified live at `127.0.0.1:8777`.

## 6. Model assignment

All 5 sprints dispatched to a **haiku**-backed `general-purpose` agent, one
at a time, sequentially — this doc is written to remove open judgment calls
from each. I verify (`npx vite build`, targeted greps, a live click-through)
between sprints before authorizing the next; if a sprint's output doesn't
meet its exit criteria after one retry at the same model tier, escalate that
specific sprint to sonnet rather than iterating haiku indefinitely.
