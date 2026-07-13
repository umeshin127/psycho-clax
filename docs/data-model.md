# Data Model

## Principles

- `Play` is a self-contained, JSON-friendly aggregate.
- The model is only normalized where identity is shared: player metadata is stored once, while tactical state is captured per step.
- Every persisted root has `schemaVersion`.
- Coordinates and dimensions are normalized to the field range 0 through 1.
- Runtime-only values such as Konva nodes, DOM references, selection, pan, zoom, and undo history are excluded.

The authoritative TypeScript definitions live in `src/domain/types.ts`.

## Main relationships

```text
Play
 ├─ players: Player[]
 ├─ steps: PlayStep[]
 │   ├─ playerStates: PlayerState[] -> Player.id
 │   ├─ ball: BallState -> optional Player.id
 │   └─ drawings: DrawingObject[]
 ├─ fieldView: FieldView
 └─ playback: PlaybackSettings
```

## Key types

### Play

The persisted document root. It includes schema version, opaque ID, title, timestamps, two-team player metadata, ordered steps, selected field view, and playback defaults.

### Player

Stable identity and editable metadata: team, name, number, and position label. Tactical position is not stored here because it changes per step.

### PlayerState

A player's normalized position and visibility in one step. It references `Player.id`.

### BallState

A discriminated union. A possessed ball references one player. A free ball stores its own normalized position. This prevents contradictory “carrier plus loose position” combinations.

### DrawingObject

A discriminated union with shared ID, normalized geometry, color, and width. Variants are arrow, line, ellipse, rectangle, freehand path, and text. Arrow style distinguishes movement, pass, dodge, and shot semantics. Ellipse and rectangle drawings may include `fillOpacity`; the property is optional so schema-version-1 documents saved before fill controls existed remain valid.

### PlayStep

An ordered snapshot with name, description, transition duration, player states, ball state, and drawings.

### FieldView

One of `full`, `offense-half`, or `defense-half`. Camera zoom and pan are transient UI state and are intentionally separate.

### PlaybackSettings

Serializable play defaults for playback speed and looping. Live status such as playing/paused and elapsed time is transient.

## Identity and ordering

IDs are opaque strings created with `crypto.randomUUID()` when available, with a non-semantic fallback for constrained environments. Array order is meaningful for steps and drawing stacking. Player numbers and names are labels and are not required to be unique.

## Versioning

The initial schema version is `1`. Loaders must switch on `schemaVersion`. A future breaking change adds a migration from the prior schema; it must not reinterpret unknown versions. Exported files contain the complete `Play` object.

## Validation invariants

- Exactly one supported `schemaVersion` is accepted by the current loader.
- A play has at least one step.
- Initial plays have 20 players, 10 on each team, with the required role distribution.
- Every `PlayerState.playerId` references an existing player and occurs at most once per step.
- A possessed ball references an existing, visible player.
- All normalized coordinates and drawing geometry values are finite and within 0 to 1.
- Durations and stroke widths are finite and non-negative within documented limits.
- IDs required to be unique are unique in their owning collection.

Full runtime validation is an MVP task. The foundation loader currently performs a safe root/schema check and retains actionable errors; it does not claim complete semantic validation.
