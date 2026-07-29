# Mate Admin Agreements

## Workflow

- Use a separate visible task for each Linear issue and workflow stage when practical.
- Design and implementation require the user's approval at their defined gates.
- Test and review judge the code, contract, diff, and execution results independently.
- Inspect, commit, push, and pull request handling remain in the coordinating task.

## Repository Rules

- Keep changes limited to the active Linear issue.
- Never commit secrets, real environment values, access tokens, or private payloads.
- Do not add abstractions, dependencies, or empty folders before a real feature needs them.
- Preserve the feature-first boundaries documented in `docs/architecture.md`.

## Minimum Verification

```sh
pnpm check
pnpm lint
pnpm test:unit
pnpm build
git diff --check
```
