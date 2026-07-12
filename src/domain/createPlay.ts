import {
  CURRENT_SCHEMA_VERSION,
  type InitialPosition,
  type NormalizedPoint,
  type Play,
  type Player,
  type PlayerState,
  type TeamId,
} from './types';
import { UI_TEXT } from '../config/uiText';

const FORMATION: readonly InitialPosition[] = [
  'goalkeeper',
  'defense',
  'defense',
  'defense',
  'midfield',
  'midfield',
  'midfield',
  'attack',
  'attack',
  'attack',
];

const ROLE_LABELS: Record<InitialPosition, string> = {
  goalkeeper: 'G',
  defense: 'D',
  midfield: 'M',
  attack: 'A',
};

const INITIAL_POSITIONS: Record<TeamId, readonly NormalizedPoint[]> = {
  home: [
    { x: 0.08, y: 0.5 },
    { x: 0.23, y: 0.25 },
    { x: 0.23, y: 0.5 },
    { x: 0.23, y: 0.75 },
    { x: 0.43, y: 0.2 },
    { x: 0.43, y: 0.47 },
    { x: 0.43, y: 0.74 },
    { x: 0.6, y: 0.29 },
    { x: 0.6, y: 0.56 },
    { x: 0.6, y: 0.83 },
  ],
  away: [
    { x: 0.92, y: 0.5 },
    { x: 0.77, y: 0.17 },
    { x: 0.77, y: 0.44 },
    { x: 0.77, y: 0.71 },
    { x: 0.57, y: 0.26 },
    { x: 0.57, y: 0.53 },
    { x: 0.57, y: 0.8 },
    { x: 0.4, y: 0.25 },
    { x: 0.4, y: 0.5 },
    { x: 0.4, y: 0.75 },
  ],
};

function createId(prefix: string): string {
  const randomPart = globalThis.crypto?.randomUUID?.() ?? Math.random().toString(36).slice(2);
  return `${prefix}-${randomPart}`;
}

function createTeam(teamId: TeamId): Player[] {
  return FORMATION.map((position, index) => ({
    id: createId(`player-${teamId}`),
    teamId,
    name:
      teamId === 'home'
        ? UI_TEXT.defaults.homePlayerName(index + 1)
        : UI_TEXT.defaults.awayPlayerName(index + 1),
    number: String(index + 1),
    positionLabel: ROLE_LABELS[position],
  }));
}

function initialPosition(player: Player, indexWithinTeam: number): NormalizedPoint {
  return INITIAL_POSITIONS[player.teamId][indexWithinTeam] ?? { x: 0.5, y: 0.5 };
}

export function createDefaultPlay(now = new Date()): Play {
  const homePlayers = createTeam('home');
  const awayPlayers = createTeam('away');
  const players = [...homePlayers, ...awayPlayers];
  const playerStates: PlayerState[] = players.map((player, index) => ({
    playerId: player.id,
    position: initialPosition(player, index % FORMATION.length),
    visible: true,
  }));
  const timestamp = now.toISOString();

  return {
    schemaVersion: CURRENT_SCHEMA_VERSION,
    id: createId('play'),
    title: UI_TEXT.defaults.playTitle,
    createdAt: timestamp,
    updatedAt: timestamp,
    fieldView: 'full',
    playback: { speed: 1, loop: false },
    players,
    steps: [
      {
        id: createId('step'),
        name: UI_TEXT.defaults.setupStepName,
        description: '',
        transitionDurationMs: 800,
        playerStates,
        ball: { kind: 'possessed', playerId: homePlayers[7]?.id ?? homePlayers[0]?.id ?? '' },
        drawings: [],
      },
    ],
  };
}
