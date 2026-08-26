# Kill Chain Rail Redesign: Floating Widget Model

## Problem Statement

The 7-stage kill chain progression is currently split across two UI pieces:
- **KillChainRail** (a row of buttons showing stage title + computed status from `deriveStageStatus()`) lives embedded in `InvestigationPage`, visible at the top of the page.
- **KillChainTab** (the full notebook where an analyst sets confidence/disposition/answer, then clicks "Add to Incident Report" to mark a stage COMPLETE) lives as its own page tab — disconnected from the artifact tabs (Email, Identity, Timeline, etc.) where the evidence actually originates.

This splits the analyst's workflow: they search artifact tabs to find and file evidence, then navigate away to a separate tab to judge and complete the stage. The rail stays visible but offers no interaction beyond "go to Kill Chain tab." The Evidence tab provides a read-only board snapshot, adding wayfinding friction without closing the loop.

## Proposed Interaction Model

**Floating widget with two states:**

1. **Collapsed state:** A sticky pill/badge (e.g., "3 Reconnaissance INVESTIGATING") floating on-screen, visible from any tab in the Investigation view. Shows current active stage ID and `deriveStageStatus()` output.

2. **Expanded state:** Clicking the pill opens a small popover/window (modal or sidebar drawer) that renders the full notebook experience currently in `KillChainTab.jsx`:
   - Stage title + AKA + current status
   - Filed evidence list (auto-filled from `state.boardAssignments[stageId]`)
   - Stage question + option selection (bound to `state.stageAnswers[stageId]`)
   - Confidence/Disposition selector (LOCAL state, not persisted until "Add to Incident Report")
   - "Add to Incident Report" button (triggers `SAVE_NOTEBOOK`, marks stage COMPLETE if evidence + answer both present)
   - Notebook summary sidebar (saved timestamp, last disposition, stored evidence IDs)

Clicking the pill again, or a close button in the popover, collapses it. Clicking a different stage button (or navigating tabs) does not auto-close the popover — the analyst can jump between stages without losing focus.

## What Moves / Gets Removed

### Definite removal:
- **Kill Chain tab** from `TABS[]` in `InvestigationPage.jsx` (remove `KillChainTab` import and case in `renderTab()`)
- KillChainRail positioning changes: reparent from top-of-page layout to a fixed/sticky positioning system (e.g., bottom-right corner, or a persistent sidebar widget)

### Possible removal (requires design judgment, not a snap decision):
- **Evidence tab** — Currently shows two panels: (a) the full curated evidence catalog with MARKED/UNMARKED status, and (b) a per-stage board snapshot. The board snapshot duplicates what the popover notebook shows. The catalog is read-only scaffolding; in a cleaner design, evidence filing could happen inline in the per-artifact tabs themselves (e.g., an "Add to stage N" dropdown on each Email/Identity/Timeline card, or a stage-assignment detail panel). **Deferring this decision to design follow-up — see Open Questions below.**

## Open Questions & Risks

1. **Keyboard navigation & accessibility:** A floating popover introduces new focus traps and nav patterns. Must test:
   - Tab order when popover is open (does tab cycle stay in popover, or return to page?)
   - Escape key closes popover?
   - Screen reader announces popover presence and stage context?
   - VoiceOver/NVDA users can reach "Add to Incident Report" button without seeing the screen?

2. **Small-screen behavior:** Does the popover shrink, stack, or become modal-only on narrow widths (< 600px)? Does the floating pill reflow?

3. **Wayfinding loss:** Removing the Kill Chain tab means no dedicated "go here to complete a stage" page. The pill mitigates this but must be discoverable. Consider: persistent visual indicator (e.g., a pulsing "Action Required" badge on the pill if a stage has evidence + answer but no notebook saved)?

4. **"Add to Incident Report" button on other tabs:** Currently, Email, Timeline, and other tabs have their own "Add Artifact to Incident Report" buttons (e.g., `TimelineTab.jsx:addToIncidentReport()`). These dispatch `ADD_TO_REPORT` directly, not `SAVE_NOTEBOOK`. Should these buttons also trigger the floating popover to appear + pre-fill the active stage, to keep the analyst in the notebook context?

5. **Evidence auto-linking:** `TimelineTab.jsx` now checks `EVENT_TO_EVIDENCE` and auto-marks backing evidence cards when an analyst adds a timeline event to the report. Does the floating widget need to sync this behavior, or does it emerge from `deriveStageStatus()` naturally? (Likely the latter, but verify.)

## Suggested Next Step

**Prototype Phase (low-risk follow-up session):**
- Implement the floating widget for a **single stage only** (e.g., Initial Access).
- Leave KillChainTab and the full rail in place initially; add the widget as a new `<FloatingWidget />` component rendered by `InvestigationPage`.
- Verify keyboard nav, small-screen collapse, and "Add to Incident Report" flow works end-to-end for one stage.
- Gather UX feedback before removing KillChainTab or deciding on Evidence tab.

**Once prototype validates:**
- Remove the kill-chain tab from TABS list (and the render case).
- Decide Evidence tab fate based on whether inline evidence-filing (in per-artifact tabs) is cleaner or too fragmented.
- Finalize positioning (floating, sticky sidebar, modal on mobile) based on prototype learnings.

---

**Implementation files to touch:**
- `src/components/killchain/FloatingWidget.jsx` (new component)
- `src/pages/InvestigationPage.jsx` (add `<FloatingWidget />`, update TABS, update renderTab)
- `src/components/killchain/tabs/KillChainTab.jsx` (extract logic into FloatingWidget, or refactor as popover internals)
- `src/state/KillChainContext.jsx` (no changes to reducer logic, but consider selector for "active stage status + evidence")
- Possibly `src/components/killchain/tabs/EvidenceTab.jsx` (TBD on removal/redesign)
