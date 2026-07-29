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
  shared HTTP transport and generated API types when they are introduced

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
- Authentication and authorization are intentionally outside MAT-54.

The app is not a Java-style hexagonal architecture. Ports are added only where a real
replacement boundary exists; feature-first ownership remains the primary organizing rule.
