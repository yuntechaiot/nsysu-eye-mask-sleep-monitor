---
name: nsysu-web-design-flow
description: Improve the NSYSU research web interface through a reusable EGM-informed design, implementation, review, and local acceptance workflow. Use for scoped UI fixes or a complete redesign while preserving research behavior and privacy. Does not authorize deployment, production data access, or LINE delivery.
---

# NSYSU web design flow

Before work, follow [Skill tracking](../../../docs/SKILL_TRACKING.md): capture current host-recognized catalog separately from filesystem discovery, choose necessary/optional/skipped Skills with responsibilities, and initialize a unique audit run with `tools/skill_audit.py`. Announce every stage start/end with actual Skill path, intended/completed work, tools, changed files and evidence. Use NOT_INSTALLED/AVAILABLE/LOADED/RUNNING/APPLIED/VERIFIED/SKIPPED/FAILED for Skill execution, distinct from test/acceptance outcomes. Record genuine failures; no proof of use from installation or prompt presence. Publish `artifacts/skill-usage/SKILL_USAGE_REPORT.md` and append-only `skill_execution.jsonl`, preserving run-local history. Final fresh-context Goldfish checks claims and actual artifacts. Native records and agent-authored ledgers must remain labelled separately. End every task with the tracking document's eight required fields.

Produce a reviewable local change with evidence. Preserve existing user authorization and constraints. Discover installed skills and tools before installing anything; read [tool choices](../../../docs/WEB_DESIGN_TOOLS.md) only when selecting or rebuilding tooling.

## Modes

- **Small:** a bounded copy, styling, component, or layout fix with unchanged navigation, data contract, and calculations. Use an abbreviated change brief and the relevant `egm-lite` steps; run focused behavior checks and inspect affected widths/states. Keep all eight checkpoints, marking irrelevant work `not applicable` with a reason.
- **Full:** multiple routes, navigation or design-system changes, new interaction patterns, or a complete research interface redesign. Write a brief/RFC and design draft; use the installed EGM brainstorm/draft/review skills when their required inputs and gates are available. Run EGM review stages 5–9 in order for a complete design with an implementation plan.

These eight checkpoints orchestrate repository work; they are not EGM's internal stage numbering. User authorization for uninterrupted local work allows a candidate to be implemented, but does not create human visual approval or retroactively satisfy native brainstorm/draft gates. Label such a run **adapted EGM** and list omitted/pending gates. During native `egm-draft`, stay in document-only mode; leave that skill before production implementation.

## Eight checkpoints

| # | Work and evidence | Gate |
|---|---|---|
| 1 | Inspect `git status`, entry routes, existing UI, tests, and current instructions. Record scope, baseline revision plus uncommitted changes, synthetic fixtures, screen inventory, and forbidden external actions. Capture baseline only from runnable observed code. | Never overwrite unrelated changes or invent a before screenshot. |
| 2 | Identify users, tasks, known problems, preserved behavior, and measurable acceptance cases. Produce a short change brief or full concepts brief/RFC. Infer routine choices from the repo; ask only for information that blocks correctness. | Separate observed facts from assumptions; no invented research claims. |
| 3 | Draft information architecture, state transitions, tokens, typography, responsive behavior, motion, and implementation plan. Use existing UI/UX Pro Max for focused guidance and frontend-design/Impeccable for one coherent direction. Treat research screens as Operate/Read. Record proposed design in `DESIGN.md` or the run draft. | Human direction status stays proposed until actually approved. |
| 4 | Run fresh-context critique/comprehension/readiness for the chosen mode. Full native review uses the installed `egm-review` with `TargetFile`, explicit `GoldfishContext`, and `Step: uninterrupted` when authorized. Retain each raw report and findings-to-action mapping. | Missing isolation, unread standards, failures, and timeouts are incomplete reviews. |
| 5 | Implement the agreed scope or an explicitly authorized local candidate. Reuse existing rendering/data modules and state boundaries. Fix findings with traceable file changes. | Preserve formulas, diary semantics, account strings, units, privacy, and authorization. |
| 6 | Inspect and refine the rendered result across widths, input methods, loading/empty/error/success states, zoom, and reduced motion. Use [responsive requirements](../../../docs/RESPONSIVE_DESIGN.md). | Do not hide content or remove behavior to clear a visual detector. |
| 7 | Run existing regression suites and relevant browser/axe/Lighthouse checks against the synthetic local preview. Capture before/after evidence with exact route, state, size, browser, and runtime. Apply [local acceptance](../../../docs/WEB_ACCEPTANCE.md). | A command running is not a passed check; retain failures and untested scopes. |
| 8 | Hand off candidate, results, unresolved findings, and restart instructions. Record separate human visual and [physical-device decisions](../../../docs/REAL_DEVICE_ACCEPTANCE.md). | Report local readiness honestly; production, human visual, and device signoff require their own evidence. |

## Goldfish dispatch

Read `docs/codex.md` and the active review skill from the discovered installed EGM bundle. Resolve the plugin root from that skill; never hard-code a cache version in this reusable workflow. Pass absolute persona/standard/document paths.

Inspect the current spawn schema. Use `fork_turns: "none"` or `fork_context: false` as supported. Give the reviewer the user task, persona, required standard, target, and minimum selected baseline artifacts. Do not pass parent history, implementation conclusions, suspected answers, or prior reviewer verdicts unless a specific EGM stage requires a named previous report. The comprehension stage receives the target alone, without baseline context or an implementation-detail standard.

Require the child to list reads, evidence, findings, and limitations. Wait for actual completion and inspect the child result. Native tool transcripts, when exposed, are stronger evidence than a parent-written claim. An unavailable subagent facility cannot be replaced by persona role-play. Fresh conversation context does not prove isolation from `AGENTS.md`, memory configuration, or shared files; record those limitations separately. Do not retrieve history to fill missing design context.

## Evidence and stopping conditions

Use `artifacts/web-design/` with `baseline/`, `after/`, and `reports/`; retain a run date and exact revision/change fingerprint. Keep synthetic secrets and capability URLs out of tracked reports/screenshots. Link evidence instead of copying large reports into chat.

Use only `passed`, `failed`, `pending`, `blocked`, or `not applicable` with evidence/reason. Distinguish `passed (synthetic/local)` from real integrations. Missing hardware or human approval blocks that signoff, not independent local improvements. Re-run only checks affected by a new change or unresolved failure. Stop dependent work for an actual permission boundary, inaccessible required artifact, or unresolved correctness issue; continue unrelated authorized work.

The run is locally reviewable when scoped implementation and required local checks are complete or explicitly blocked with evidence. It is not fully accepted while required human visual, physical-device, or integration gates remain pending.
