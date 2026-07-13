export const CURRENT_SCHEMA_VERSION = 1 as const;

export type SchemaVersion = typeof CURRENT_SCHEMA_VERSION;
export type TeamId = 'home' | 'away';
export type FieldView = 'full' | 'offense-half' | 'defense-half';
export type InitialPosition = 'goalkeeper' | 'defense' | 'midfield' | 'attack';

export interface NormalizedPoint {
  x: number;
  y: number;
}

export interface Player {
  id: string;
  teamId: TeamId;
  name: string;
  number: string;
  positionLabel: string;
}

export interface PlayerState {
  playerId: string;
  position: NormalizedPoint;
  visible: boolean;
}

export type BallState =
  | { kind: 'possessed'; playerId: string }
  | { kind: 'free'; position: NormalizedPoint };

interface DrawingBase {
  id: string;
  color: string;
  strokeWidth: number;
}

export type ArrowKind = 'movement' | 'pass' | 'dodge' | 'shot';

export interface ArrowDrawing extends DrawingBase {
  type: 'arrow';
  arrowKind: ArrowKind;
  points: NormalizedPoint[];
}

export interface LineDrawing extends DrawingBase {
  type: 'line';
  lineKind: 'pick';
  points: [NormalizedPoint, NormalizedPoint];
}

export interface EllipseDrawing extends DrawingBase {
  type: 'ellipse';
  center: NormalizedPoint;
  radiusX: number;
  radiusY: number;
  fillOpacity?: number;
}

export interface RectangleDrawing extends DrawingBase {
  type: 'rectangle';
  origin: NormalizedPoint;
  width: number;
  height: number;
  fillOpacity?: number;
}

export interface FreehandDrawing extends DrawingBase {
  type: 'freehand';
  points: NormalizedPoint[];
}

export interface TextDrawing extends Omit<DrawingBase, 'strokeWidth'> {
  type: 'text';
  position: NormalizedPoint;
  text: string;
  fontSize: number;
}

export type DrawingObject =
  | ArrowDrawing
  | LineDrawing
  | EllipseDrawing
  | RectangleDrawing
  | FreehandDrawing
  | TextDrawing;

export interface PlayStep {
  id: string;
  name: string;
  description: string;
  transitionDurationMs: number;
  playerStates: PlayerState[];
  ball: BallState;
  drawings: DrawingObject[];
}

export interface PlaybackSettings {
  speed: number;
  loop: boolean;
}

export interface Play {
  schemaVersion: SchemaVersion;
  id: string;
  title: string;
  createdAt: string;
  updatedAt: string;
  fieldView: FieldView;
  playback: PlaybackSettings;
  players: Player[];
  steps: PlayStep[];
}
