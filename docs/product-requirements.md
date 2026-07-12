# Psycho Clax Product Requirements

## 1. Product definition

Psycho Clax is a free, browser-based tactical board exclusively for men's 10-player field lacrosse. University coaches and players use it to create, explain, save, and share plays in meetings. It is a working tool, not instructional content.

The display name is provisional and must be configured in one place so it can be changed without editing multiple screens.

## 2. Primary users and context

- Coaches creating and presenting plays on desktop computers.
- Players reviewing plays on tablets or phones.
- Teams presenting the board through a projector in a meeting room.

Desktop and tablet editing are the priority. Mobile initially prioritizes clear viewing over dense editing controls.

## 3. Core concepts

- A play contains editable player metadata and an ordered sequence of steps.
- Each team starts with 10 players: 1 goalkeeper, 3 defense, 3 midfield, and 3 attack.
- A step is a tactical state, not a video frame. It contains player positions, ball state, drawings, a name, notes, and transition duration.
- Playback interpolates player and ball positions between adjacent steps.
- All field positions use normalized coordinates from 0 to 1 and do not depend on viewport pixels.

## 4. MVP scope

The first usable MVP will provide:

1. Full-field, offense-half, and defense-half views.
2. Selection and drag movement for players.
3. Editing of player name, number, and position label.
4. Ball-carrier assignment.
5. Board pan and zoom.
6. Step creation, duplication, reordering, editing, previous/next navigation, and interpolated playback.
7. Undo and redo for tactical document edits.
8. Tactical drawing tools: movement, pass, dodge, and shot arrows; pick line; circle; rectangle; free line; and text.
9. Selection, movement, and deletion of drawing objects.
10. Automatic local storage, multiple saved plays, JSON import/export, and PNG export.
11. Presentation mode with hidden editing UI, fullscreen support, playback controls, and speed selection.
12. Keyboard-accessible controls and touch-compatible dragging.

## 5. Current foundation milestone

This repository setup is intentionally smaller than the MVP. It includes requirements and architecture documentation, the versioned domain model, creation of a valid default 20-player play, safe storage boundaries, a responsive application shell, and automated tooling. Tactical editing is not included in this milestone.

## 6. Explicitly out of scope

User accounts, databases, hosted backends, Supabase, Firebase, team administration, real-time collaboration, comments, video upload, GIF/MP4/PDF output, QR codes, public playbooks, AI features, learning content, women's lacrosse, Sixes, and box lacrosse are excluded unless separately approved.

## 7. Product and quality requirements

- A light-enough dark interface with strong projector contrast.
- The field receives the largest share of the viewport.
- Selection and editing states are unmistakable.
- Invalid stored or imported JSON never crashes the application and is never silently accepted.
- Every persisted document contains a schema version.
- Saved play compatibility is maintained through explicit validation and migrations.
- Domain transformations are testable as pure functions.
- The application remains usable when localStorage is unavailable or corrupt.

## 8. Assumptions for unresolved details

- A play contains both teams because tactical explanations commonly require opposition positioning.
- Team roles are editable display labels; the initial role distribution is a template, not a permanent rules engine.
- A single player can be the ball carrier at a time. A free ball is represented by a normalized position with no carrier.
- Transition duration is stored in milliseconds and defaults to 800 ms.
- The initial field orientation places one team attacking left-to-right and the other right-to-left; changing orientation is deferred.
- Offense-half and defense-half refer to a configurable viewing side in a later phase; the initial model stores only the view mode.
- Browser storage is device-local. “Share” in the MVP means exporting and transferring a JSON document.
- Undo/redo history is session state and is not part of exported play JSON.
- Imported documents with unsupported schema versions produce an explicit error rather than being guessed or partially loaded.

## 9. MVP acceptance summary

The MVP is complete when a user can create a play, edit both teams and drawings across named steps, undo and redo edits, reload safely from local storage, import/export the play, export the board as PNG, and present animated step transitions without a backend.
