import { Circle } from 'react-konva';
import type { StagePoint } from '../../domain/field/fieldViewport';
import { FIELD_RENDER_CONFIG } from './fieldRenderConfig';

interface BallMarkerProps {
  position: StagePoint;
  radius: number;
}

export function BallMarker({ position, radius }: BallMarkerProps) {
  return (
    <Circle
      x={position.x}
      y={position.y}
      radius={radius}
      fill={FIELD_RENDER_CONFIG.ball.fill}
      stroke={FIELD_RENDER_CONFIG.ball.stroke}
      strokeWidth={FIELD_RENDER_CONFIG.ball.strokeWidthPx}
      shadowColor={FIELD_RENDER_CONFIG.ball.shadowColor}
      shadowBlur={FIELD_RENDER_CONFIG.ball.shadowBlurPx}
      shadowOpacity={FIELD_RENDER_CONFIG.ball.shadowOpacity}
      listening={false}
    />
  );
}
