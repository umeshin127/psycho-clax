import { Group, Layer } from 'react-konva';
import { normalizedToStage, type FieldViewport } from '../../domain/field/fieldViewport';
import type { PlayStep, Player } from '../../domain/types';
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
}

export function PlayerLayer({ players, step, viewport }: PlayerLayerProps) {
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
    <Layer listening={false}>
      <Group
        clipX={viewport.fieldRect.x}
        clipY={viewport.fieldRect.y}
        clipWidth={viewport.fieldRect.width}
        clipHeight={viewport.fieldRect.height}
      >
        {renderItems.map(({ player, state, isBallCarrier }) => (
          <PlayerMarker
            key={player.id}
            player={player}
            position={normalizedToStage(state.position, viewport)}
            metrics={metrics}
            isBallCarrier={isBallCarrier}
          />
        ))}
        {renderedBallPosition ? (
          <BallMarker position={renderedBallPosition} radius={metrics.ballRadius} />
        ) : null}
      </Group>
    </Layer>
  );
}
