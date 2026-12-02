# Skill tracking and execution audit

This is an agent-operated audit protocol, not an OS hook or a platform-native call recorder. Before each task, capture the current host-visible Skills catalog (name, actual SKILL.md path, source and declared installed version). Supply it to the scanner; separately scan relevant installed skill roots. File discovery alone never proves Codex recognition. Undeclared versions stay unknown, with a content hash for identity; do not substitute an upstream version. The host snapshot is agent-captured unless a real native catalog export is provided. Keep that distinction in the manifest.

## Commands and history

From the candidate repository root:

```powershell
..\NSYSU_apple_design\.venv\Scripts\python.exe tools/skill_audit.py init --task "Task description" --catalog path/to/current-host-catalog.json --root C:/Users/User/.agents/skills
```

Catalog format: `{"provenance":"agent-captured current host catalog; not native export","skills":[{"name":"actual host name","path":"absolute/SKILL.md","source":"verified source or unknown","version":"declared installed version or unknown"}]}`. Never include credentials, full capability links, private records or irrelevant conversation text. Capture the complete current host list when available; a partial list must explicitly say partial. The scanner additionally inventories files below supplied roots and marks their recognition unverified. It does not install or load skills.

Each invocation creates `artifacts/skill-usage/runs/<UTC timestamp>-<random ID>/run.json` and a run-local `skill_execution.jsonl`. No run directory is reused. Use `event --run <path> --stage "01 Inventory" --phase start --skill <name> --status RUNNING --work "..."`, then an `end` event after the work. Arguments `--tool`, `--artifact`, `--evidence` may repeat. Duplicate Skill names require `--skill-path <absolute SKILL.md path>`; load records and report rows are keyed by that exact path, so two installations cannot inherit one another's evidence. A stage must be closed before retrying it; duplicate starts/ends are rejected. Record LOADED explicitly after an actual read; do not backdate reads performed during bootstrap. Report these bootstrap reads as agent assertions at the time recorded, with linked file hashes. Stage times represent ledger recording times, not reconstructed native tool timestamps.

Run `report --run <path>` to create the run-local report and refresh `artifacts/skill-usage/SKILL_USAGE_REPORT.md`. It appends newly published events to `artifacts/skill-usage/skill_execution.jsonl` using stable event IDs; repeated report generation does not duplicate events. Run-local ledgers and reports remain historical records; the root report and latest.json describe the latest published run. Single writer per run/base; this utility does not support concurrent writers or cryptographically tamper-proof logging.

`validate --run <path>` checks evidence hashes and unfinished stages. VERIFIED requires a prior LOADED record, nonempty actual products and nonempty fingerprinted evidence. It does **not** establish the evidence's semantic correctness or attest that a platform called the named tool. Independent review must inspect the outputs, commands, dates, scope and failures. Native call exports, if genuinely available, must remain separately identified; never manufacture one from this JSONL.

## Selection and stage messages

At task start, list necessary, optional and skipped related Skills with roles and expected artifacts; unrelated catalog entries remain inventory-only. At every relevant stage start, announce stage ID/name, chosen Skill, actual SKILL.md path and intended action. At stage end, announce completed work, actual tool/command, changed files, artifact/test output and status. Do not force a visual Skill into backend/tooling work.

States describe **skill execution**, separate from test or human-acceptance status:

| State | Meaning |
| --- | --- |
| NOT_INSTALLED | Expected SKILL.md absent; not runnable |
| AVAILABLE | Host-recognized catalog entry and file exists; not applied |
| LOADED | Agent explicitly records an actual file read; not application success |
| RUNNING | Current stage executing |
| APPLIED | Actual work products exist; not yet independently established successful |
| VERIFIED | Linked evidence is inspectable and unchanged; semantic scope and limitations still apply |
| SKIPPED | Unused with a reason; filesystem-only discovery is not host recognition |
| FAILED | Actual load/application/check failed; preserve failure and any later retry |

## Evidence by type

- EGM: actual fresh-conversation reviewer identity, selected persona/standard reads, returned findings and resolution trace. A saved agent response is not a native platform transcript. Missing isolation means not verified.
- UI UX Pro Max: actual search output, applicable design/IA decisions and implementation. Reject unrelated generated patterns explicitly.
- Frontend Design: inspectable frontend change and rendered evidence.
- Impeccable / Hallmark / Web Design Guidelines: actual audit findings, applicability judgments and changes. Raw failures and waivers remain visible; installation is not application.
- Playwright, axe, Lighthouse and AppTest are tools unless the host actually exposes corresponding Skills. Record tools under the Skill's stage, not invented SKILL.md entries. Link real commands, exit results, reports, screenshots and incomplete states. No fake browser/device evidence.

Final Goldfish audits skill claims, evidence, omitted/failed tests, desktop/mobile/tablet scopes and research/privacy protection. Use fresh context and real native subagent tooling. Independently inspect products; a report written by the implementation agent alone is not independent review. Missing native call history is a disclosed limit, not proof of success.

## Required final response

Always provide: (1) actual Skills used; (2) each responsibility; (3) installed but unused related Skills and reasons; (4) failed/unverifiable Skills; (5) actual tests; (6) changed source/products; (7) usage report path; (8) remaining manual gates. For non-UI changes mark browser/device checks SKIPPED with scope reasons, rather than reusing past UI test counts. Keep existing research and publication protections unchanged.
