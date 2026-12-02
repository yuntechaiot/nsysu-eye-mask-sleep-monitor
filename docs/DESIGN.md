# NSYSU Web Design System

Status: local implementation specification, 2026-12-01. Human visual approval and real-device acceptance remain pending. This document governs interface presentation; it grants no permission to change research methods or publish.

## Users and task hierarchy

Researchers open the public home, authenticate with the existing DocterCloud flow, select an authorized participant and period, inspect source-labelled observations, and export data. Participants open a personal LINE diary link, complete the existing four-step diary and receive a submission receipt. Their path never passes through researcher authentication or a public participant directory.

Priorities: intuitive operation, clear information, device support, consistency, visual restraint. Each screen has one primary task. Keep the home research-only; put protected management functions in the signed-in sidebar. The management directory remains searchable, refreshable and guarded on the server. Destructive actions require an explicit target and confirmation.

## Visual tokens and layout

Use system Traditional Chinese sans fonts: -apple-system, BlinkMacSystemFont, Segoe UI, Microsoft JhengHei, PingFang TC, sans-serif. No remote font dependency. Text #202b33; secondary text #52616c; primary #24546b with white foreground; surface white; background #f7f8f9; borders #dce2e6. Normal text contrast must reach 4.5:1. Critical errors use #9b3030 and explanatory text, not colour alone.

Body text 16px/1.65; metadata at least 14px; H1 24–28px, H2 20–22px. Numeric values use tabular figures. Spacing scale 4,8,12,16,24,32px; radius 6px; no decorative shadows, gradients, glass, emoji decoration or marketing hero. A border separates editable forms from surrounding context; a borderless compact measurement strip replaces individually framed metric cards. Keep source/unit/date adjacent to values. Unknown measurements remain a dash with a reason, never a fabricated zero.

Participants: mobile first, one readable column, approximately 44rem maximum form width. Date/time input pairs stack at narrow widths. All primary controls target at least 44×44 CSS pixels. Use native fields, visible focus, clear errors and a non-destructive pending state. Preserve browser zoom and normal scrolling; do not clip overflow to hide defects. Long table scroll regions must have visible boundaries.

Researchers: desktop first, up to 82rem content width, compact sidebar and filter row. On mobile, sidebar collapses; filters, controls and summary values reflow into a readable column or two-column layout. Tables may scroll locally; the entire document must not. Charts use container width, labelled units and existing source semantics. Test portrait and landscape. Real keyboard obstruction requires hardware testing.

## Data and authorization invariants

No new API keys in client code. No credentials in URLs, screenshots or reports. Existing server authorization, RLS, invitation checks, binding uniqueness and session revocation remain mandatory. LINE tests use mock providers only. Do not call production push endpoints, apply migrations, deploy or push GitHub in this task.

Do not edit sleep.py, algorithm thresholds, effective-day denominators or research formulas. Do not relabel HRV/PRV, objective watch data or subjective diaries as interchangeable. Preserve CSV/JSON exports and all original columns. Existing fixtures are labelled synthetic and cannot establish successful third-party authentication or real-device compatibility.

## Feature preservation register

| Capability | Observed implementation / current acceptance boundary |
| --- | --- |
| Admin login, participant management, diary links and QR | Existing native/embedded workflow; retain authorization and test isolated operations |
| LINE binding / force unbinding | Local candidate UI and gateway exist; private migration not deployed; use isolated UI/PostgreSQL tests |
| Morning sleep quality | Existing diary sleep_quality question; preserve scale and meaning |
| Evening daytime alertness | No implemented or approved instrument found in current candidate; pending research specification; do not invent a questionnaire |
| Automated LINE reminders | Existing cloud gateway rules; preserve; mock tests only |
| Monthly message quota | Read-only operational API check exists; no integrated admin quota component found; pending separately scoped secure implementation |
| DocterCloud objective data | Existing connector, units/source and empty/error states retained; real upstream credentials unavailable for this local audit |
| Six sleep health indicators / weekly valid days | Existing sleep analysis is preserved; no confirmed six-indicator or denominator specification found; do not claim missing study metrics implemented |
| Export / historical records | Existing protected exports retained; historical production data untouched |

## Search evidence and choices

UI UX Pro Max was queried for `academic research data dashboard`, then once for `clinical dashboard`. Both returned marketing/portfolio page patterns that do not fit this product. Reject those patterns and remote Latin serif fonts; keep verified minimalist enterprise style recommendations as optional guidance. Tokens here come from the explicit NSYSU brief and contrast/accessibility constraints, not an invented database match. Raw second query: artifacts/web-design/reports/ui-ux-search.md.

## Verification contract

Use the actual Streamlit entry with loopback-only providers. Playwright must test the requested nine viewports and five browser configurations, writing pass/fail/blocked per case, browser versions, screenshots and axe violations. A missing browser is blocked, not passed. Device emulation is not physical hardware. Keep raw Lighthouse scores and violations; do not suppress framework failures or drop required content to gain a score. Human review of aesthetics and hardware remains necessary.

## Detailed Implementation Plan

1. Retain the active candidate worktree; inventory tools and official upstream sources. Add project orchestration in `.agents/skills/nsysu-web-design-flow/SKILL.md`, `AGENTS.md`, and docs.
2. Capture existing home/login/research/diary on desktop, tablet, mobile using `tools/web_design_acceptance.py` and the existing `tools/preview_research_ux.py` provider isolation.
3. Add scoped `frontend/web/academic-research.css` and `academic-dashboard.css`; include them through `backend/nsysu/cloud.py`, `apple_theme.py` and existing HTML. Keep native control semantics and backend routes.
4. Compact `backend/nsysu/dashboard_summary.py` presentation containers without changing values, query logic or tests' semantic output. Align native headers and management headings in `dashboard_flow.py` / `line_management.py`.
5. Add reusable Playwright state, cross-browser, overflow and accessibility checks; project-pin axe-core and Lighthouse. Reuse existing Python Playwright and browser binaries where compatible.
6. Run formula/auth/route/binding tests, browser matrix, axe and Lighthouse. Record failures, corrections and unavailable scenarios. Perform independent Goldfish reviews with supplied local paths and fresh conversation contexts; never represent authors' opinions as independent review.
7. Produce a traceable local report with files, before/after evidence, matrix, raw scores, limitations, run commands and manual acceptance steps. Keep services running. No publication before explicit user authorization.

## Acceptance and unresolved decisions

Use docs/WEB_ACCEPTANCE.md and docs/REAL_DEVICE_ACCEPTANCE.md. The original user request authorizes local implementation and independent review; it does not substitute for human visual approval, hardware evidence or approval of research methods. This is an EGM-informed project flow. Do not assert completion of interactive brainstorm/draft gates that did not actually occur.

## Executable contracts and review corrections

The canonical application entry is `streamlit_app.py` in the `NSYSU_line_acceptance` worktree. Start the actual entry with isolated providers via `..\NSYSU_apple_design\.venv\Scripts\python.exe tools/preview_research_ux.py`; this launches Streamlit on 127.0.0.1:64711 and its loopback-only provider on 64710. Private, random synthetic credentials are at 64710/review, not in this document. `tools/research_ux_streamlit.py` substitutes only provider clients and rejects external requests. `tools/web_design_acceptance.py --phase after --axe` is the repeated browser command.

Exact viewport matrix: 320×568, 360×800, 390×844, 430×932, 768×1024, 1024×768, 1280×720, 1440×900, 1920×1080. Browser configurations: bundled Chromium (reuse installed executable), installed Google Chrome channel, installed Microsoft Edge channel, Playwright Firefox, Playwright WebKit. Every browser/viewport traverses home, login, research selection, date change, diary view, LINE directory, personal diary and invalid invitation; dedicated state tests exercise actual synthetic submit/failure/retry/receipt, participant change, CSV download and logout/refresh. Preserve failed rounds separately from the final run. axe violations and incomplete results are distinct from functional status; incomplete requires manual interpretation, not automatic pass.

Performance targets, defined before inspecting the first Lighthouse scores: desktop performance ≥80, mobile ≥70, accessibility and best practices ≥95, no functional removal to meet them. Use default simulated throttling, explicit desktop preset/mobile form factor, local home URL, and raw JSON/HTML; these scores cover the public home, not authenticated charts or a physical device. No pre-redesign Lighthouse baseline was captured, so do not claim a measured speed improvement.

| Destination/control | Task | Context and availability |
| --- | --- | --- |
| Research views (default) | Participant/date observations from authorized diary and mapped watch sources | Preserve participant/date; diary/source labels remain explicit |
| Watch platform source mode | Inspect platform-only members and original data | Existing alternate source retained; unavailable upstream shows error, never fake measurements |
| Data management | Import/synchronize existing mapped participant records | Same authorized participant/date; explicit write controls remain protected |
| Diary / participants / QR / LINE | Focused management destinations in sidebar | Same native server session; full reload requires reauthentication; LINE list refreshes on request |

Styles load in order: app/Apple legacy → responsive → research-entry → academic-research for embedded pages; Apple dashboard → responsive-dashboard → academic-dashboard for native pages. Academic layers own final tokens and visual restraint; legacy layers retain layout and interaction compatibility. This incremental override is deliberate to avoid rewriting stable source forms; consolidating legacy rules remains maintenance work. No overflow clipping is used as a document-level layout fix.

For SDNN/RMSSD summaries, show PPG/PRV, ECG/HRV or unconfirmed signal wording and algorithm version. Series selection continues to use existing source/unit/device/version grouping. When a platform bundle has failed/partial sources, empty values must say acquisition is incomplete instead of asserting absence. Unknown values remain unknown. Do not infer physiological normal ranges.

Behavioral references: existing [LINE rules](LINE_SETUP.md), [request lifecycle](SITE_WIDE_REQUEST_FEEDBACK.md), [binding administration](LINE_ADMIN_MANAGEMENT.md), [local role/navigation baseline](RESEARCH_UX_LOCAL_ACCEPTANCE.md), and `backend/nsysu/sleep.py`, `sleep_parameters.py`, `platform_data.py` plus their tests. The diary retains its existing four steps and sleep_quality scale; no questionnaire semantics are changed. Missing six-indicator/denominator specifications remain unresolved.

The native-session component, route allowlist, route acknowledgements and retained query context existed before this redesign. Their contract is tested in `tests/web_platform/auth_return.test.cjs`, `test_research_navigation.py` and `session_continuity.test.cjs`: only allowlisted non-credential query keys cross the component boundary; stale event acknowledgements cannot replace a current submission receipt; credentials do not enter URLs. This round does not replace authentication or introduce that architecture.

Exact documentation/test additions: `docs/WEB_DESIGN_TOOLS.md`, `docs/RESPONSIVE_DESIGN.md`, `docs/WEB_ACCEPTANCE.md`, `docs/REAL_DEVICE_ACCEPTANCE.md`, `docs/WEB_DESIGN_DELIVERY.md`, `docs/WEB_DESIGN_SCREENSHOTS.md`, `.agents/skills/nsysu-web-design-flow/references/upstream-sources.json`, `tests/web_platform/test_academic_states.py`. Generated run artifacts belong only under `artifacts/web-design/`; earlier prototype evidence also remains under `artifacts/academic-ui/`. The separate GUI-root `AGENTS.md` and `.agents/skills/nsysu-web-design-flow/SKILL.md` contain routing only. No other source file or migration is newly authorized by this document's allowlist.

Create/modify boundary for this redesign: `AGENTS.md`, `.agents/skills/nsysu-web-design-flow/**`, `docs/DESIGN.md`, `docs/USER_FLOW.md`, `docs/designs/nsysu-web-design-flow.md`, workflow/acceptance/tool guides; `frontend/web/academic-research.css`, `academic-dashboard.css`, `frontend/source/睡眠日誌表單.html`; `backend/nsysu/apple_theme.py`, `cloud.py`, `dashboard_flow.py`, `dashboard_summary.py`, `request_feedback.py`; `tools/web_design_acceptance.py`, `web_design_scenarios.py`; `package.json`/`package-lock.json`; `artifacts/web-design/**`. No production source files are deleted. No migration, formula module or production reminder code is changed by this redesign. Root workspace routing files only point to the candidate and preserve unrelated work.
