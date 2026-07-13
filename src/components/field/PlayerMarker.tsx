import { Circle, Group, Text } from 'react-konva';
import type { StagePoint, StageRect } from '../../domain/field/fieldViewport';
import type { Player } from '../../domain/types';
import { FIELD_RENDER_CONFIG } from './fieldRenderConfig';
import { PLAYER_MARKER_CONFIG, type PlayerMarkerMetrics } from './playerRenderModel';

interface PlayerMarkerProps {
  player: Player;
  position: StagePoint;
  metrics: PlayerMarkerMetrics;
  isBallCarrier: boolean;
  isSelected: boolean;
  draggable: boolean;
  dragBounds: StageRect;
  onSelect: () => void;
  onMove: (position: StagePoint) => void;
}

export function PlayerMarker({
  player,
  position,
  metrics,
  isBallCarrier,
  isSelected,
  draggable,
  dragBounds,
  onSelect,
  onMove,
}: PlayerMarkerProps) {
  const teamStyle = FIELD_RENDER_CONFIG.players[player.teamId];
  const textWidth = metrics.radius * 2;

  return (
    <Group
      x={position.x}
      y={position.y}
      draggable={draggable}
      dragBoundFunc={(nextPosition) => ({
        x: Math.min(dragBounds.x + dragBounds.width, Math.max(dragBounds.x, nextPosition.x)),
        y: Math.min(dragBounds.y + dragBounds.height, Math.max(dragBounds.y, nextPosition.y)),
      })}
      onPointerDown={(event) => {
        event.cancelBubble = true;
        onSelect();
      }}
      onDragStart={onSelect}
      onDragEnd={(event) => onMove(event.target.position())}
    >
      {isSelected ? (
        <>
          <Circle
            name="temporary-ui"
            radius={metrics.radius + FIELD_RENDER_CONFIG.selection.outerOffsetPx}
            stroke={FIELD_RENDER_CONFIG.selection.stroke}
            strokeWidth={FIELD_RENDER_CONFIG.selection.strokeWidthPx}
            shadowColor={FIELD_RENDER_CONFIG.selection.shadowColor}
            shadowBlur={FIELD_RENDER_CONFIG.selection.shadowBlurPx}
            shadowOpacity={FIELD_RENDER_CONFIG.selection.shadowOpacity}
          />
          <Circle
            name="temporary-ui"
            radius={metrics.radius + FIELD_RENDER_CONFIG.selection.innerOffsetPx}
            stroke={FIELD_RENDER_CONFIG.selection.innerStroke}
            strokeWidth={FIELD_RENDER_CONFIG.selection.strokeWidthPx}
          />
        </>
      ) : null}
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
