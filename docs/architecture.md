# Architecture

## Goals

The architecture keeps tactical rules independent from React and Konva, preserves JSON portability, and gives undo/redo a stable document boundary. The initial implementation is a small vertical foundation rather than the complete board.

## Module boundaries

```text
src/
  config/           Product-level constants such as the display name
  domain/           Serializable types, defaults, validation, pure transforms
  infrastructure/   localStorage, import/export, and image export adapters
  store/            Small Zustand stores that coordinate document and UI state
  components/       React UI and Konva rendering
```

Dependencies point inward: components and stores may use domain modules; domain modules never import React, Zustand, Konva, or browser APIs. Infrastructure converts unreliable external input into typed results rather than throwing into the UI.

## Runtime responsibilities

### Domain document

`Play` is the versioned persistence and history boundary. It owns player metadata and ordered steps. Step snapshots own positions, ball state, and drawings. Pure domain functions create defaults and will later apply commands such as moving a player or adding a drawing.

### UI state

Selection, active tool, viewport size, open panels, and presentation state are transient. They do not belong in exported JSON. Zustand stores should remain feature-sized; a single application-wide store should not accumulate every concern.

### Undo and redo

Document edits will be represented by pure transformations. The history store will hold `past`, `present`, and `future` `Play` values. Transient interactions such as pointer hover and in-progress drag positions are excluded. A drag becomes one history entry when committed, rather than one entry per pointer event.

### Rendering and coordinates

Konva renders the field, players, ball, drawings, and selection affordances in layers. Domain coordinates remain normalized. A viewport adapter maps normalized field coordinates to stage coordinates and back, accounting for the selected field view, padding, zoom, and pan. Domain objects never store pixels.

Suggested layer order:

1. Field markings
2. Drawings behind players
3. Players and ball
4. Selection and interaction overlays

### Playback

Playback derives an ephemeral visual state by interpolating compatible objects between the current and next step. It does not mutate saved steps. Non-interpolated drawings switch according to a documented policy; player and free-ball positions interpolate using transition duration and playback speed.

### Persistence

An autosave service serializes a validated `Play` after debouncing document changes. Storage failures are reported without blocking continued editing. JSON import follows parse, structural validation, schema-version dispatch, and migration before replacing current state. The original invalid input is not silently discarded.

## Error handling

- Storage reads return a discriminated result: success, missing data, or an actionable error.
- Unknown schema versions are rejected explicitly.
- Import validates the whole document and reports field-level issues before state replacement.
- PNG and fullscreen browser capability failures surface in the UI.

## Accessibility and input

Toolbar actions use semantic buttons, visible focus states, labels, and shortcuts. Pointer interactions support mouse, pen, and touch. Board objects will have a parallel selection/editing path outside the canvas so keyboard users are not dependent on pixel targeting.

## Testing strategy

- Unit tests: defaults, coordinate conversion, commands, history, validation, migrations, and storage adapters.
- Component tests: tool state, dialogs, keyboard behavior, and error messages.
- Integration tests: edit a play, navigate steps, undo/redo, import/export, and autosave recovery.
- Manual browser checks: touch dragging, projector contrast, fullscreen, PNG output, and responsive layouts.

## Dependency policy

React, TypeScript, Vite, Konva/react-konva, Zustand, Vitest, and ESLint are the planned core. No UI framework is needed. New packages require a concrete maintenance or correctness benefit that cannot be met reasonably with the platform or existing stack.
