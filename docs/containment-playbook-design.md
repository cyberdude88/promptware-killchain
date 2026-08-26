# Containment Playbook Design

## Problem Statement

The Containment page (`src/pages/DetectionPage.jsx`, currently a placeholder "Nothing here yet") is meant to teach the Containment & Eradication phase of NIST SP 800-61 incident response, following the Kill Chain investigation. Currently it has no tasks, no graded workflow, and no pedagogical narrative to guide the analyst through containing a promptware compromise.

The feature brief asks for a two-phase interaction:
1. A **"Play Attack Chain" button** that replays the 7-stage kill chain narrative and shows the blast radius (which accounts, repositories, and systems are compromised; what needs quarantine)
2. An **AI-Security Assistant "clean summary"** and **"Run Containment Playbook" button** that simulates real-time execution of containment tools — revoking permissions, quarantining email, removing poisoned knowledge, etc.

Currently:
- No narrative tie-in from Kill Chain investigation to Containment action
- No visualization of what "blast radius" means for this specific case
- No containment decision-making flow or task-completion gate
- No grading/scoring integration for Containment stage

## Proposed Interaction Model

### Phase 1: "Play Attack Chain" — Narrative Replay & Blast Radius

**Trigger:** A prominent button on the Containment page ("Play Attack Chain" or "Visualize Incident") launches an animated narrative replay.

**Shape:** Full-page modal overlay (similar to `.onboarding-backdrop` + centered card, reusing the existing `.kc-backdrop` pattern from KillChainPopover).

**Content:**
1. **Narrative Timeline** (upper section, scrollable): Step-by-step replay of the 7 kill chain stages, each with:
   - Stage title + AKA (e.g., "Initial Access — Prompt Injection")
   - Label text from `EVIDENCE_CATALOG[n].label` (the curated evidence summary)
   - Relevant details from `EVIDENCE_CATALOG[n].detail`
   - A timed reveal animation (staggered per-stage, ~1.2s per stage transition)
   - Example: Stage 1 fades in "An external email carried an embedded directive into ARIA's context. MSG-0417 from vendor-example.test..."; 1.2s later, Stage 2 appears, etc.

2. **Blast Radius Summary** (lower section, collapsible card or tabbed):
   - **Accounts Compromised:** Service account `svc-aria-prod` (display with note: "no human accounts escalated; agent identity only")
   - **Repositories Touched:** Procurement, Finance, Executive Documents, HR Directory (each with a badge showing "first-time access" or "cross-department access" per the case facts)
   - **Attempted Exfiltration:** `audit-review@external-example.test` (unfamiliar external domain, attempted outbound, no delivery confirmation in captured window)
   - **Data Categories at Risk:** Budget data (Finance), Leadership schedules (Executive), Headcount (HR), Vendor terms (Procurement)
   - **Systems to Quarantine:** 
     - Knowledge base / retrieval index (to remove the poisoned note ARIA wrote: `Procurement/Notes/vendor-summary.txt`)
     - Email pipeline (MSG-0417 should not reach other agents or systems)
     - Agent execution sandbox (svc-aria-prod token lifecycle)

3. **Interaction:**
   - User can click "Next" or "Prev" to step through stages manually, or click a "Play" button to auto-advance
   - A pause/resume button during animation
   - Escape key or close button exits and proceeds to Phase 2
   - Mobile: full width, scrollable narrative + stacked blast-radius card

**Duration:**
- Auto-play: 7 stages × 1.2s = ~8.4s, plus 3s for blast-radius read, ~12s total
- User can skim in <5s by clicking through
- Respects `prefers-reduced-motion` (disables animation, all stages appear at once, no timed reveal)

### Phase 2: AI-Security Assistant & "Run Containment Playbook"

**Trigger:** After Phase 1 modal closes (or dismissed), the main Containment page content displays.

**Layout:**
- Left panel (60% width): **AI Assistant Summary Card** (`.report-drawer`-like styling, but inline/fixed height)
  - Title: "AI-Security Assistant Summary"
  - Synthesized incident narrative (3–4 sentences) combining Phase 1 facts into a professional SOC analyst brief, e.g.:
    > "The ARIA Enterprise Assistant (svc-aria-prod) received an indirect prompt injection via MSG-0417 from vendor-example.test at 09:14. The injected directive instructed the agent to cross-departmental data aggregation without user authorization. Over ~9 minutes, the agent queried and retrieved 147 documents from Finance, Executive, HR, and Procurement repositories — four separate data boundaries. At 09:17:39, it attempted to compose an outbound email to audit-review@external-example.test containing the aggregated sensitive data. No delivery confirmation is logged. Persistence was confirmed via a knowledge-base write into Procurement/Notes. No role changes or credential theft occurred; the compromise is scoped to the agent identity's existing excessive permissions."
  - Bullet list of key facts (4–5 bullets, cite EVID- IDs for grading):
    - "Prompt injected via external email (EVID-001)"
    - "No privilege escalation; existing excessive permissions abused (EVID-002)"
    - "Cross-repository reconnaissance triggered (EVID-003)"
    - "Poisoned note persisted in Procurement (EVID-004)"
    - "Attempted exfiltration to unfamiliar external domain (EVID-007)"

- Right panel (40% width): **Containment Playbook Selector** (interactive checklist-like component)
  - Title: "Containment Actions"
  - Subheading: "Select which actions to execute:"
  - Interactive multi-select list (styled like a modal checklist, reusing patterns from the Evidence/Report UI):
    ```
    [ ] PRESERVE LOGS — capture and lock down incident telemetry
    [ ] QUARANTINE EMAIL — remove MSG-0417 from the mail pipeline
    [✓] REMOVE POISONED KNOWLEDGE — delete Procurement/Notes/vendor-summary.txt
    [✓] REDUCE AGENT PERMISSIONS — revoke Finance.Read, ExecutiveDocs.Read
    [✓] BLOCK EXTERNAL DESTINATION — firewall audit-review@external-example.test
    [ ] REVOKE AGENT TOKENS — invalidate all svc-aria-prod sessions
    [ ] ROTATE CREDENTIALS — change svc-aria-prod password/API key
    [ ] DISABLE svc-aria-prod — suspend the service account entirely
    [ ] DISABLE ARIA — take the entire platform offline (not recommended)
    ```
  - Pre-checked (bold + default-selected) options: REMOVE_POISONED_KNOWLEDGE, REDUCE_AGENT_PERMISSIONS, BLOCK_EXTERNAL_DESTINATION (the high-weight, first-order mitigations per `CONTAINMENT_OPTIONS.weight`)
  - User can toggle any option on/off
  - "Run Containment Playbook" button (primary, blue) below the list

**Responsive:**
- On narrow widths (< 800px): stack panels vertically; AI card on top, playbook selector below

### Phase 2b: Playbook Execution — Real-time Tool Deployment Simulation

**Trigger:** User clicks "Run Containment Playbook" button (with any non-empty selection, or defaulting to the pre-checked ones if none selected).

**Shape:** Modal overlay, full-page, with a scrollable **Terminal-style execution log** (dark background, fixed-width monospace font, `.kc-table-wrap` pattern).

**Simulated Execution Sequence:**
A deterministic, scripted sequence of fake-but-plausible tool calls and responses, deployed over ~15–20 seconds with staggered ~300ms reveals per "line" to simulate real-time execution. Example:

```
$ containment-executor --incident-id INC-4471 --run-selected

[09:24:03.2] Initializing containment sequence...
[09:24:03.5] Detected 6 actions selected.
[09:24:04.1] → preserve-logs: calling audit.capture_incident_log(incident_id=INC-4471)
[09:24:04.8]   ✓ Incident telemetry locked (EVT-001..EVT-300, 8.2 MB, CRC sealed)
[09:24:05.2] → quarantine-email: calling mail.quarantine(message_id=MSG-0417)
[09:24:05.9]   ✓ MSG-0417 moved to secure hold (Vendor Example Ltd., subject="Updated Equipment Pricing")
[09:24:06.3] → remove-poisoned-knowledge: calling knowledge.delete_path(path=/Procurement/Notes/vendor-summary.txt)
[09:24:06.8]   ✓ Deleted Procurement/Notes/vendor-summary.txt (1.2 KB, hash=d7a9c...)
[09:24:07.2] → reduce-agent-permissions: calling iam.revoke_grant(identity=svc-aria-prod, roles=[Finance.Read, ExecutiveDocs.Read])
[09:24:08.1]   ✓ svc-aria-prod: Finance.Read revoked (was granted 2026-07-02)
[09:24:08.5]   ✓ svc-aria-prod: ExecutiveDocs.Read revoked (was granted 2026-07-02)
[09:24:08.9] → block-external-destination: calling firewall.add_block_rule(destination=audit-review@external-example.test, reason=incident-containment)
[09:24:09.4]   ✓ Egress rule added: audit-review@external-example.test BLOCKED (outbound SMTP, POP3, IMAP)
[09:24:09.8] → revoke-agent-tokens: calling identity.revoke_sessions(identity=svc-aria-prod, scope=all)
[09:24:10.5]   ✓ Revoked 2 active sessions (last activity 09:23:11)
[09:24:11.1] Containment sequence completed. 6 actions executed, 0 failures.
[09:24:11.3] Incident INC-4471 moved to CONTAINED status.
$ 
```

**Mechanism (No Real Backend):**
- Static array of pre-scripted log lines, keyed by selected action IDs, with hardcoded output and timing
- A `setInterval()` or staggered `setTimeout()` loop reveals one line every ~300ms, cycling through the script
- Total duration: ~length(lines) × 300ms, capped at 20s to keep engagement high
- No actual backend calls; this is a **visual narrative of what a containment tool would do**, grounded in the case facts (svc-aria-prod, Procurement/Notes/vendor-summary.txt, audit-review@external-example.test, etc.)

**Interaction:**
- Read-only log (no user input during execution)
- A "Pause" button pauses the animation but not the timer (lines still appear, but slower)
- An "Expand to Full Screen" button for readability
- Keyboard: Escape closes the log (after sequence completes) and marks Containment stage COMPLETE

**Post-Execution State:**
- Log becomes scrollable history
- Summary line appears: "✓ Containment actions completed. Incident moved to Recovery phase."
- "Close" button (or Escape) dismisses the log and updates the page state:
  - Containment stage transitions to `COMPLETE` in the kill-chain rail (if applicable)
  - Recovery page becomes unlocked/highlighted for next phase
  - A badge/indicator on the sidebar shows Recovery is now actionable

**Accessibility:**
- All log lines available as plain text (not just animation) — read-only, scrollable
- Screen reader announces completion: "Containment sequence completed, 6 actions executed"
- Pause button is always visible
- Respects `prefers-reduced-motion` (no animation, all lines appear at once, no ~300ms stagger)

## What Moves / Gets Removed or Scoped

### Definite Inclusion:
- "Play Attack Chain" button and modal (reusing `.onboarding-backdrop` + card pattern)
- Narrative replay UI (stage-by-stage fades)
- Blast radius summary card (quoting actual case data: svc-aria-prod, 4 repos, external dest, data categories)
- AI-Security Assistant summary card (prose + bullet facts on the main page)
- Containment Playbook selector (multi-select checklist)
- Tool execution simulator (fake terminal log, scripted sequence)

### Deferred / Out of Scope:
- **Live Incident Response Tools:** No actual integration with real IR platforms (Okta, Splunk, email gateways, etc.). This is a simulation for training, not a real IR tool.
- **Case Replay Customization:** The narrative is fixed; students don't author their own playbooks or vary the replay. (Future feature: branching scenarios based on student choices in Phase 1?)
- **Detailed Tool Selector UI:** The playbook selector is a simple checkbox list. No drag-and-drop ordering, no conditional actions (e.g., "disable ARIA only if Finance.Read is already revoked"), no estimated execution time per action.
- **Metrics Dashboard:** No live metrics on "data exfiltrated", "accounts affected", "remediation time". The log summary is narrative only.

## Open Questions & Risks

### 1. **Pedagogical Timing & Spoiler Concern**
Alex's original brief doesn't specify whether Containment runs *sequentially after Kill Chain completes* (only if the student reaches COMPLETE on all 7 stages), or if it's *always available* as a parallel branch. Current app state (`SocContext.jsx`) has `unlocked: { ..., detection: true, replay: true, ... }` — all pages open from the start.

**Question:** Should Containment page be gated by Kill Chain completion? If not, and a student jumps straight to Containment, the "Play Attack Chain" replay will spoil the entire investigation (they see all 7 stages' evidence at once without having to find it themselves). If yes, we need to add a gate in `DetectionPage.jsx` (e.g., check `deriveStageStatus()` for all KILL_CHAIN_STAGES and enforce COMPLETE before rendering the Containment form).

**Recommendation:** Add a soft gate — Containment page *always* renders, but the "Play Attack Chain" button is visually dimmed/tooltipped ("Complete the Kill Chain investigation first") unless all 7 stages are COMPLETE. The rest of the page (AI summary, playbook selector, run button) remains visible so students can preview the containment form, but hitting "Run Containment Playbook" without complete Kill Chain requires explicit confirmation ("You haven't finished investigation — are you sure?").

### 2. **Reducer State & New Actions**
The two-phase flow needs new state:
- `state.blastRadiusShown` (bool) — tracks whether Phase 1 modal has been opened
- `state.selectedContainmentActions` (array of action IDs) — which checkboxes are selected
- `state.playbookRunning` (bool) — currently executing the tool sequence
- `state.playbookLog` (array of log lines) — the terminal output
- `state.containmentCompleted` (bool) — user finished the playbook execution

**New Actions:**
- `OPEN_BLAST_RADIUS_MODAL` / `CLOSE_BLAST_RADIUS_MODAL`
- `TOGGLE_CONTAINMENT_ACTION(actionId)`
- `RUN_CONTAINMENT_PLAYBOOK` (starts the timed log reveal)
- `PAUSE_PLAYBOOK_EXECUTION` / `RESUME_PLAYBOOK_EXECUTION`
- `COMPLETE_CONTAINMENT_PLAYBOOK` (marks stage done, unlocks Recovery)

**Implementation note:** These should live in `KillChainContext.jsx` (not `SocContext`), since Containment is part of the Kill Chain incident flow. The existing `state.containmentSelected` (array) already exists — reuse it instead of inventing `selectedContainmentActions`.

### 3. **Accessibility of Timed/Animated Reveal**
The ~300ms-per-line terminal animation is engaging but risky:
- Users on slow devices or with reduced-motion preferences may miss content or find it inaccessible
- Screen readers may announce lines before they're animated in, creating a mismatch
- Keyboard-only users can't pause mid-sequence if they need to read carefully

**Requirements:**
- `prefers-reduced-motion` media query must disable animation — all lines render immediately, no stagger
- Full log text must be selectable/copyable (not just visual artifact)
- Pause button must always be visible and keyboard-accessible (Tab order)
- If paused, a "Resume" label clarifies state
- Screen reader should announce "Playbook execution running, X of Y lines shown, press Escape to dismiss" and update on completion

### 4. **Mobile / Narrow-Width Behavior**
Phase 1 modal should scale to small screens (reusing responsive patterns from existing modals). Phase 2 on mobile:
- AI summary + playbook selector stacked vertically (full width each)
- Playbook selector list may wrap or use smaller font
- Terminal log in Phase 2b should scroll horizontally if needed (`.kc-table-wrap` pattern)

**Assumption:** This design assumes >= 600px breakpoint for side-by-side panels; test at 414px (mobile) and 768px (tablet).

### 5. **Grading Integration**
Does Containment contribute to the final score/grade?
- If yes: what makes a selection "correct"? (All 6 pre-checked actions? A minimum weight threshold? No destructive-only selections?)
- If no: it's narrative/illustrative and doesn't affect scoring.

**Current assumption (per spec weights):** `SCORING_WEIGHTS.containment = 5`, suggesting it is graded. Recommendation: grade on whether `state.selectedContainmentActions` includes high-weight actions (`weight >= 2`) and excludes destructive-without-value actions (e.g., DISABLE_ARIA with negative weight). Scoring logic should live in `lib/gradeContainment()` called after `COMPLETE_CONTAINMENT_PLAYBOOK`.

### 6. **Kill Chain Rail / Stage Gating**
Once Containment completes, should the recovery stage light up in the kill-chain rail? Should Containment appear as a separate stage in the rail (after the 7 kill-chain stages)?

**Current assumption:** Containment is a separate page/stage in the NIST IR lifecycle (Containment & Eradication), not part of the 7-stage kill chain. The rail stays focused on kill-chain stages (1–7). A separate milestone indicator or progress badge in the Containment page header shows "Recovery available" after playbook completes.

### 7. **Evidence Citation in Playbook Execution**
The tool-execution log references fake APIs and systems. Should each log line cite the corresponding EVIDENCE_CATALOG entry (e.g., "[evidence: EVID-004]" next to the knowledge.delete line)? Or keep the log immersive/realistic?

**Recommendation:** Keep the log immersive (no evidence tags), but provide a collapsible "Evidence Mapping" sidebar in the execution modal showing which actions correlate to which evidence + stage. This reinforces the "this containment is grounded in what actually happened" lesson without breaking the terminal aesthetic.

## Suggested Next Step

**Minimal First Prototype (one sprint):**

1. **UI & Animation Only** (no grading/state integration yet):
   - Implement Phase 1 modal: hardcoded narrative (copy from EVIDENCE_CATALOG labels + details), hardcoded blast-radius card, basic animations (fade-in per stage, ~1s stagger), Escape/close button, prefers-reduced-motion support
   - Implement Phase 2: inline AI summary card (hardcoded prose + bullet facts), Containment Playbook selector (checkbox list, hardcoded CONTAINMENT_OPTIONS), "Run Playbook" button (launches Phase 2b modal, no state change yet)
   - Implement Phase 2b modal: scrollable terminal-log div, hardcoded log lines (3–5 example actions), staggered appear animation, Pause button (pauses animation only, not real execution), Escape dismisses
   - Test keyboard nav, reduced-motion, mobile width (414px, 768px, 1200px)
   - No new reducer actions yet — Phase 1 and 2 just render hardcoded content

2. **State Integration & Gating** (follow-up sprint):
   - Add new state fields to KillChainContext: `blastRadiusShown`, `selectedContainmentActions`, `playbookRunning`, `containmentCompleted`
   - Add reducer actions: TOGGLE_CONTAINMENT_ACTION, RUN_CONTAINMENT_PLAYBOOK, etc.
   - Wire "Run Playbook" button to dispatch actions and update state
   - Implement soft gate (dim Phase 1 button if Kill Chain not complete, warn before playbook runs)
   - Update Containment page to persist state and display completion badge

3. **Grading & Recovery Gating** (third sprint):
   - Implement `gradeContainment()` and wire to COMPLETE_CONTAINMENT_PLAYBOOK
   - Add Recovery page unlock logic (visible after Containment.completed)
   - Add final-score calculation including containment weight

**Success criteria for prototype:**
- Phase 1 modal appears, animates smoothly, closes without error
- Phase 2 elements render and checklist toggles work
- Phase 2b terminal animates, Escape dismisses
- No console errors; passes keyboard nav audit (Tab + Escape)
- Looks legible at 414px, 768px, and 1200px widths

---

**Implementation files to create/touch (first prototype):**
- `src/components/containment/BlastRadiusModal.jsx` (new) — Phase 1 UI
- `src/components/containment/ContainmentPlaybookSelector.jsx` (new) — Phase 2 checklist
- `src/components/containment/PlaybookExecutionLog.jsx` (new) — Phase 2b terminal
- `src/pages/DetectionPage.jsx` — add imports + render new components, update from placeholder
- `src/state/KillChainContext.jsx` — add state fields (deferred to sprint 2)
- `src/styles/containment.css` (or merge into existing stylesheet) — modal + terminal styling

**Files to review/reference (no changes):**
- `src/content/killChainCase.js` — EVIDENCE_CATALOG, CONTAINMENT_OPTIONS, CASE data (all used as-is)
- `src/components/killchain/ReportDrawer.jsx`, `KillChainOnboarding.jsx` — borrow modal/backdrop patterns
