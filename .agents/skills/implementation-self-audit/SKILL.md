---
name: implementation-self-audit
description: Use after an approved Admin implementation slice is complete and before handoff to test workflow. Verify the final Svelte production diff against the approved UX and API contract and report auditable PASS, FAIL, or N/A evidence without prescribing test scenarios.
---

# Admin Implementation Self-Audit

Run this after production implementation and focused validation. It verifies implementation quality and UI contract fidelity; it does not replace independent test or review.

## Inputs

- Linear child `done_when`, `non_goals`, `allowed_files`, `risk_checks`, and `validation_commands`
- Approved issue-specific plan and UI/API contract
- Final diff stat, name-only list, affected routes, and path-scoped production diff
- Focused validation output and unresolved failure evidence

## Required Audit

Report every row as `PASS`, `FAIL`, or `N/A` with concrete evidence. `N/A` requires a reason.

| Area                      | Required decision                                                                                                                                                                                                                |
| ------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Approved contract         | Every approved screen, section, field, filter, command, and navigation behavior is implemented and traceable to the final diff.                                                                                                  |
| Scope                     | No unapproved route, feature, dependency, styling system, API contract, or compatibility change was introduced.                                                                                                                  |
| Responsibilities          | Route loading, feature API, domain mapping, state policy, and UI rendering remain in their owning boundaries; components do not accumulate unrelated orchestration.                                                              |
| API contract              | Common response envelopes, request parameters, enum values, nullable fields, errors, pagination, sorting, and section endpoints match Backend behavior.                                                                          |
| State and value semantics | Loading, ready, empty, not applicable, not collected, failed, stale, and unavailable states are distinguished using Backend facts rather than UI guesses.                                                                        |
| Interaction safety        | Destructive or expensive commands require the approved confirmation, duplicate submission is controlled, and success/failure feedback reflects the real outcome.                                                                 |
| UX and accessibility      | Content hierarchy, labels, keyboard access, focus, dialogs/popovers, overflow, responsive layout, and text fitting remain usable at supported viewports.                                                                         |
| Security and privacy      | Credentials, internal payloads, source JSON, restricted URLs, and sensitive operational details are not exposed or persisted in browser storage without an approved contract.                                                    |
| Function documentation    | Every new or meaningfully changed production function was reviewed; route, API, state, event, and non-obvious helpers have current Korean JSDoc or reason comments, and omissions are limited to self-explanatory one-line code. |
| Maintainability           | Feature-first placement, names, component size, repeated formatting, comments, and abstractions match repository patterns and keep future changes local.                                                                         |
| Validation integrity      | Focused validation exercised the changed production boundary without weakening UI behavior, fixtures, or existing expectations merely to pass.                                                                                   |
| Residual risk             | Unverified browser behavior, Backend dependency, data-shape assumption, or deferred work is explicitly reported.                                                                                                                 |

## Gate

1. Build the audit from the approved plan, actual Backend contract, and final diff rather than from the implementation summary.
2. A `FAIL` returns the slice to the coding loop. Fix it, rerun affected focused validation, and repeat the full audit.
3. Do not report implementation complete or hand off to test workflow while any `FAIL` remains.
4. Do not prescribe test files, scenarios, or a test matrix. Record production behavior and evidence only.
5. Stop for a contract decision when Backend facts cannot distinguish the UI states required by the approved UX; do not invent a label in the frontend.
6. Include the changed production function list and documentation decision in the audit; a missing required comment is a `FAIL`.

## Completion Report

Include the completed audit table, changed route/feature boundaries, focused validation evidence, and residual UX/API risks.
