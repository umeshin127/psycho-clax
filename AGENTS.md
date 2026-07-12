
# Psycho Clax Development Instructions

## Product

Psycho Clax is a browser-based tactical board for men's 10-player field lacrosse.

It is intended for university team meetings, tactical planning, presentation, and playbook management.

It is not a lacrosse learning application.

## Scope

Only support men's 10-player field lacrosse.

Do not add women's lacrosse, Sixes, box lacrosse, user accounts, databases, AI features, or real-time collaboration unless explicitly requested.

## Development principles

* Read the relevant files before changing code.
* Make focused changes.
* Do not redesign unrelated parts of the application.
* Do not add dependencies without explaining why they are needed.
* Preserve backward compatibility with saved play data.
* Every persisted document must contain a schema version.
* Use normalized field coordinates from 0 to 1.
* Keep domain logic separate from React components.
* Avoid large components and large Zustand stores.
* Prefer pure functions for state transformations.
* Do not use `any` unless there is no reasonable alternative.
* Do not silently discard invalid imported data.
* Never commit secrets or local environment credentials.

## Architecture boundaries

* Keep serializable tactical data in `src/domain` and browser persistence in `src/infrastructure`.
* Keep transient UI state separate from persisted play documents.
* React components may call domain functions, but domain modules must not import React, Zustand, Konva, or browser APIs.
* Validate persisted and imported data at the application boundary and return actionable errors.
* Keep product naming in `src/config/product.ts` rather than duplicating it across components.

## Data contracts

* `Play` is the persisted document root and must include `schemaVersion`.
* Coordinates and sizes inside tactical documents use normalized field values from 0 to 1.
* Identifiers are opaque strings; UI labels must not be used as identifiers.
* Schema changes require a migration or a clear unsupported-version error.

## Required validation

After code changes, run:

1. `npm run lint`
2. `npm run typecheck`
3. `npm test`
4. `npm run build`

Fix failures caused by the change before reporting completion.

## UI priorities

* Desktop and tablet first
* Projector readability
* Large tactical field
* Clear selection and editing states
* Simple controls
* Keyboard accessibility
* Touch-compatible dragging
* Responsive viewing on mobile
* No excessive decorative animation

## Workflow

Before implementing a substantial feature:

1. Inspect the current architecture.
2. Identify the affected data types.
3. Describe the implementation approach.
4. Implement the smallest complete vertical slice.
5. Add or update tests.
6. Run validation.
7. Summarize changed files, behavior, limitations, and remaining work.

## Git safety

* Do not rewrite unrelated history.
* Do not delete user work.
* Do not use destructive Git commands unless explicitly requested.
* Keep commits focused when asked to commit.
