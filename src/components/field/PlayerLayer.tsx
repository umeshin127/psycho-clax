import { Group, Layer } from 'react-konva';
import {
  normalizedToStage,
  stageToNormalized,
  type FieldViewport,
  type StagePoint,
  type StageRect,
} from '../../domain/field/fieldViewport';
import type { PlayStep, Player } from '../../domain/types';
import type { BoardTool } from '../../store/useBoardUiStore';
import { BallMarker } from './BallMarker';
import { PlayerMarker } from './PlayerMarker';
import {
  calculatePlayerMarkerMetrics,
  resolveBallRenderTarget,
  resolvePlayerRenderItems,
} from './playerRenderModel';

interface PlayerLayerProps {
  players: readonly Player[];
  step: PlayStep | undefined;
  viewport: FieldViewport;
  activeTool: BoardTool;
  selectedPlayerId: string | null;
  onSelectPlayer: (playerId: string) => void;
  onMovePlayer: (playerId: string, position: StagePoint) => void;
  clipRect: StageRect;
  interactionDisabled?: boolean;
}

export function PlayerLayer({
  players,
  step,
  viewport,
  activeTool,
  selectedPlayerId,
  onSelectPlayer,
  onMovePlayer,
  clipRect,
  interactionDisabled = false,
}: PlayerLayerProps) {
  if (!step) return null;

  const metrics = calculatePlayerMarkerMetrics(viewport);
  const renderItems = resolvePlayerRenderItems(players, step.playerStates, step.ball);
  const ballTarget = resolveBallRenderTarget(step.ball, step.playerStates);
  const ballPosition = ballTarget
    ? normalizedToStage(ballTarget.position, viewport)
    : null;
  const renderedBallPosition =
    ballPosition && ballTarget?.kind === 'possessed'
      ? {
          x: ballPosition.x + metrics.ballOffset.x,
          y: ballPosition.y + metrics.ballOffset.y,
        }
      : ballPosition;

  return (
    <Layer listening={!interactionDisabled}>
      <Group
        clipX={clipRect.x}
        clipY={clipRect.y}
        clipWidth={clipRect.width}
        clipHeight={clipRect.height}
      >
        {renderItems.map(({ player, state, isBallCarrier }) => (
          <PlayerMarker
            key={player.id}
            player={player}
            position={normalizedToStage(state.position, viewport)}
            metrics={metrics}
            isBallCarrier={isBallCarrier}
            isSelected={player.id === selectedPlayerId}
            draggable={activeTool === 'select' || activeTool === 'move'}
            dragBounds={clipRect}
            onSelect={() => onSelectPlayer(player.id)}
            onMove={(stagePosition) =>
              onMovePlayer(player.id, stageToNormalized(stagePosition, viewport))
            }
          />
        ))}
        {renderedBallPosition ? (
          <BallMarker position={renderedBallPosition} radius={metrics.ballRadius} />
        ) : null}
      </Group>
    </Layer>
  );
}
