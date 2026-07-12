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

const ROLE_X: Record<InitialPosition, number> = {
  goalkeeper: 0.08,
  defense: 0.24,
  midfield: 0.42,
  attack: 0.6,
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
  const role = FORMATION[indexWithinTeam] ?? 'midfield';
  const rolePeersBefore = FORMATION.slice(0, indexWithinTeam).filter((item) => item === role).length;
  const roleCount = FORMATION.filter((item) => item === role).length;
  const y = (rolePeersBefore + 1) / (roleCount + 1);
  const homeX = ROLE_X[role];

  return {
    x: player.teamId === 'home' ? homeX : 1 - homeX,
    y,
  };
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
