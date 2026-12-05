# Architecture

## Application Shape

Mate Admin is a SvelteKit application built as a static SPA. SvelteKit owns routing and
layouts, while the browser calls the Spring Backend through a public API base path. The
default production contract is a relative `/api` path so the web server can proxy requests
without introducing a separate browser origin.

## Boundaries

```text
src/routes
  URL, page composition, and layout

src/lib/app
  application bootstrap, public configuration, and cross-feature coordination

src/lib/api
  shared HTTP transport and normalized application errors

src/lib/design
  framework-independent tokens and global visual foundations

src/lib/ui
  reusable Svelte UI primitives

src/lib/features
  administrator capabilities grouped by business feature
```

Only boundaries that contain real code should exist. A route may compose a feature, but API
calls and non-trivial business state should move into that feature instead of accumulating in
`+page.svelte`. Shared code moves to `app`, `api`, or `ui` only after more than one feature
needs it.

## State Ownership

- Backend data belongs to the server-state layer introduced with the first API-backed feature.
- Shareable filters, sorting, and pagination belong in URL search parameters.
- Temporary interaction state such as an open dialog or selected row stays in the closest
  Svelte component using runes.
- Authentication is optional in local development and required in production. The root layout
  loads the administrator session when `PUBLIC_ADMIN_AUTH_MODE=required`; the Backend remains
  the final authorization boundary.

The app is not a Java-style hexagonal architecture. Ports are added only where a real
replacement boundary exists; feature-first ownership remains the primary organizing rule.

## Collection Run Feature

The first API-backed feature establishes the concrete dependency direction:

```text
route load
  -> collection-run feature API
  -> shared HTTP transport
  -> /api/v1/admin/nara/*

Backend DTO
  -> feature mapper
  -> Admin domain model
  -> Svelte UI
```

Routes own URL parsing and page composition. Feature API modules own endpoint paths, and
mappers prevent Backend field names and identifier representation from leaking into UI
components. The list and processing Jobs are separate paginated resources.

The app shell belongs to the root layout. Global CSS contains only reset and visual
foundations; feature tables and panels keep their styles scoped to their Svelte components.
See `collection-run-admin-api.md` for the read contract expected from Backend.

## Administrator Features

Each operational capability owns its API, domain, and UI under `src/lib/features`:

```text
collection-runs     collection execution reads
job-reprocessing    failed Job detail, retry, and audit reads
a-value-reviews     governed component approval
region-mappings     search-expansion evidence review
license-mappings    industry and license evidence review
manual-collections  governed collection commands and history
data-quality        notice validation rules and issue triage
bid-companies       analyst-company review and service operations
client-companies    construction-company accounts, notice behavior, and recommendations
bid-notices         public notice query
auth                session and permission state
admin-accounts      administrator accounts, roles, and deactivation
```

Reusable headers, pagination, page states, and status badges live under `src/lib/ui`.
State-changing feature APIs use the shared JSON transport and same-origin credentials; Backend
checks the request `Origin` instead of a CSRF token. Routes keep shareable filters and
pagination in the URL; pending form state remains in the closest page component.

The complete public administrator boundary is documented in `admin-api.md`. Existing
Backend `/internal/**` endpoints are never reused from browser code.
