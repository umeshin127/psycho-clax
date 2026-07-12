# Delivery Roadmap

## Phase 0 — Foundation (this milestone)

- Product requirements, assumptions, MVP boundary, architecture, and data model.
- Strict React/TypeScript/Vite project with ESLint and Vitest.
- Versioned domain types and deterministic initial team composition.
- Safe localStorage result boundary.
- Responsive app shell with Konva field preview and step/navigation regions.
- Unit tests for initial play creation, coordinates, and storage failure handling.

## Phase 1 — Board interaction

1. Add normalized coordinate/viewport conversion with tests.
2. Render all players and ball from the active step.
3. Implement pointer and keyboard player selection.
4. Commit touch-compatible player dragging as pure document transforms.
5. Add the player metadata editor and ball-carrier action.
6. Add full/offense-half/defense-half view selection.
7. Add bounded zoom, pan, and reset-view controls.
8. Add `past/present/future` history with undo/redo shortcuts.

Exit: a user can arrange and edit a 20-player setup reliably.

## Phase 2 — Steps and playback

1. Create, duplicate, rename, describe, reorder, and delete steps.
2. Edit transition duration with validation.
3. Add previous/next navigation.
4. Build pure interpolation for player and free-ball positions.
5. Add play, pause, speed, and end-state behavior.
6. Define behavior for players or objects missing across adjacent steps.

Exit: a multi-step play can be explained with smooth positional transitions.

## Phase 3 — Drawing tools

1. Define and validate each drawing variant.
2. Add movement, pass, dodge, and shot arrows.
3. Add pick line, circle, rectangle, free line, and text tools.
4. Add drawing selection, movement, deletion, and keyboard access.
5. Add clear selection visuals and touch-sized handles.

Exit: all requested tactical annotations can be created and edited per step.

## Phase 4 — Persistence and exchange

1. Complete structural and semantic runtime validation.
2. Add schema migration dispatch and fixtures.
3. Add debounced autosave and recovery notices.
4. Add a multiple-play library without a backend.
5. Add JSON export and safe JSON import with error details.
6. Add PNG export with predictable dimensions and background.

Exit: plays survive reloads and can be transferred safely between devices.

## Phase 5 — Presentation and hardening

1. Add presentation mode and fullscreen fallback.
2. Optimize layout for projector, tablet, and mobile viewing.
3. Complete keyboard shortcuts, focus management, and canvas alternatives.
4. Test touch gestures and prevent pan/drag conflicts.
5. Add integration coverage for primary workflows.
6. Measure rendering performance with representative complex plays.

Exit: the MVP acceptance criteria in `product-requirements.md` are met.

## Deferred backlog

The explicitly excluded features remain outside the roadmap. They require separate product approval and must not be introduced opportunistically.
