import { Circle, Group, Text } from 'react-konva';
import type { StagePoint } from '../../domain/field/fieldViewport';
import type { Player } from '../../domain/types';
import { FIELD_RENDER_CONFIG } from './fieldRenderConfig';
import { PLAYER_MARKER_CONFIG, type PlayerMarkerMetrics } from './playerRenderModel';

interface PlayerMarkerProps {
  player: Player;
  position: StagePoint;
  metrics: PlayerMarkerMetrics;
  isBallCarrier: boolean;
}

export function PlayerMarker({
  player,
  position,
  metrics,
  isBallCarrier,
}: PlayerMarkerProps) {
  const teamStyle = FIELD_RENDER_CONFIG.players[player.teamId];
  const textWidth = metrics.radius * 2;

  return (
    <Group x={position.x} y={position.y} listening={false}>
      {isBallCarrier ? (
        <Circle
          radius={metrics.radius + PLAYER_MARKER_CONFIG.carrierHaloWidthPx}
          stroke={FIELD_RENDER_CONFIG.ball.carrierHalo}
          strokeWidth={PLAYER_MARKER_CONFIG.carrierHaloWidthPx}
        />
      ) : null}
      <Circle
        radius={metrics.radius}
        fill={teamStyle.fill}
        stroke={teamStyle.stroke}
        strokeWidth={teamStyle.strokeWidthPx}
        dash={teamStyle.dash}
        shadowColor={FIELD_RENDER_CONFIG.players.shadowColor}
        shadowBlur={FIELD_RENDER_CONFIG.players.shadowBlurPx}
        shadowOpacity={FIELD_RENDER_CONFIG.players.shadowOpacity}
      />
      <Text
        x={-metrics.radius}
        y={-metrics.radius * 0.72}
        width={textWidth}
        text={player.number}
        align="center"
        fill={teamStyle.text}
        fontSize={metrics.numberFontSize}
        fontStyle="bold"
      />
      <Text
        x={-metrics.radius}
        y={metrics.radius * 0.18}
        width={textWidth}
        text={player.positionLabel}
        align="center"
        fill={teamStyle.text}
        fontSize={metrics.positionFontSize}
        fontStyle="bold"
      />
    </Group>
  );
}
