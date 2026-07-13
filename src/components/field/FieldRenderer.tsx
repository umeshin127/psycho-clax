import { Ellipse, Group, Layer, Line, Rect } from 'react-konva';
import { MEN_FIELD_MARKINGS } from '../../domain/field/fieldDimensions';
import {
  normalizedDistanceToStageX,
  normalizedDistanceToStageY,
  normalizedToStage,
  type FieldViewport,
  type StageRect,
} from '../../domain/field/fieldViewport';
import { FIELD_RENDER_CONFIG } from './fieldRenderConfig';

interface FieldRendererProps {
  viewport: FieldViewport;
  clipRect?: StageRect;
}

interface GoalProps {
  side: 'left' | 'right';
  viewport: FieldViewport;
  lineWidth: number;
}

function Goal({ side, viewport, lineWidth }: GoalProps) {
  const goalX = MEN_FIELD_MARKINGS.goalX[side];
  const frontTop = normalizedToStage(
    { x: goalX, y: 0.5 - MEN_FIELD_MARKINGS.goalHalfWidthY },
    viewport,
  );
  const frontBottom = normalizedToStage(
    { x: goalX, y: 0.5 + MEN_FIELD_MARKINGS.goalHalfWidthY },
    viewport,
  );
  const depthDirection = side === 'left' ? -1 : 1;
  const backX =
    frontTop.x +
    depthDirection * normalizedDistanceToStageX(MEN_FIELD_MARKINGS.goalDepthX, viewport);

  return (
    <>
      <Line
        points={[
          frontTop.x,
          frontTop.y,
          backX,
          frontTop.y,
          backX,
          frontBottom.y,
          frontBottom.x,
          frontBottom.y,
        ]}
        closed
        fill={FIELD_RENDER_CONFIG.colors.goalNet}
        stroke={FIELD_RENDER_CONFIG.colors.goal}
        strokeWidth={lineWidth}
      />
      <Line
        points={[frontTop.x, frontTop.y, frontBottom.x, frontBottom.y]}
        stroke={FIELD_RENDER_CONFIG.colors.goal}
        strokeWidth={lineWidth * FIELD_RENDER_CONFIG.lineWidth.goalMultiplier}
      />
    </>
  );
}

export function FieldRenderer({ viewport, clipRect = viewport.fieldRect }: FieldRendererProps) {
  const { fieldRect } = viewport;
  const lineWidth = Math.max(
    FIELD_RENDER_CONFIG.lineWidth.minPx,
    Math.min(
      FIELD_RENDER_CONFIG.lineWidth.maxPx,
      fieldRect.width / FIELD_RENDER_CONFIG.lineWidth.referenceDivisor,
    ),
  );
  const fullTopLeft = normalizedToStage({ x: 0, y: 0 }, viewport);
  const fullBottomRight = normalizedToStage({ x: 1, y: 1 }, viewport);
  const centerTop = normalizedToStage({ x: 0.5, y: 0 }, viewport);
  const centerBottom = normalizedToStage({ x: 0.5, y: 1 }, viewport);
  const center = normalizedToStage({ x: 0.5, y: 0.5 }, viewport);
  const leftRestraintTop = normalizedToStage(
    { x: MEN_FIELD_MARKINGS.restrainingLineX.left, y: 0 },
    viewport,
  );
  const leftRestraintBottom = normalizedToStage(
    { x: MEN_FIELD_MARKINGS.restrainingLineX.left, y: 1 },
    viewport,
  );
  const rightRestraintTop = normalizedToStage(
    { x: MEN_FIELD_MARKINGS.restrainingLineX.right, y: 0 },
    viewport,
  );
  const rightRestraintBottom = normalizedToStage(
    { x: MEN_FIELD_MARKINGS.restrainingLineX.right, y: 1 },
    viewport,
  );
  const wingTopStart = normalizedToStage(
    { x: MEN_FIELD_MARKINGS.wingArea.startX, y: MEN_FIELD_MARKINGS.wingArea.topLineY },
    viewport,
  );
  const wingTopEnd = normalizedToStage(
    { x: MEN_FIELD_MARKINGS.wingArea.endX, y: MEN_FIELD_MARKINGS.wingArea.topLineY },
    viewport,
  );
  const wingBottomStart = normalizedToStage(
    { x: MEN_FIELD_MARKINGS.wingArea.startX, y: MEN_FIELD_MARKINGS.wingArea.bottomLineY },
    viewport,
  );
  const wingBottomEnd = normalizedToStage(
    { x: MEN_FIELD_MARKINGS.wingArea.endX, y: MEN_FIELD_MARKINGS.wingArea.bottomLineY },
    viewport,
  );
  const creaseRadiusX = normalizedDistanceToStageX(
    MEN_FIELD_MARKINGS.creaseRadius.x,
    viewport,
  );
  const creaseRadiusY = normalizedDistanceToStageY(
    MEN_FIELD_MARKINGS.creaseRadius.y,
    viewport,
  );
  const centerMarkRadiusX = normalizedDistanceToStageX(
    MEN_FIELD_MARKINGS.centerMarkRadius.x,
    viewport,
  );
  const centerMarkRadiusY = normalizedDistanceToStageY(
    MEN_FIELD_MARKINGS.centerMarkRadius.y,
    viewport,
  );
  const stripeWidth = (fullBottomRight.x - fullTopLeft.x) / 11;

  return (
    <Layer listening={false}>
      <Rect
        width={viewport.stageSize.width}
        height={viewport.stageSize.height}
        fill={FIELD_RENDER_CONFIG.colors.stageBackground}
      />
      <Group
        clipX={clipRect.x}
        clipY={clipRect.y}
        clipWidth={clipRect.width}
        clipHeight={clipRect.height}
      >
        <Rect
          x={fullTopLeft.x}
          y={fullTopLeft.y}
          width={fullBottomRight.x - fullTopLeft.x}
          height={fullBottomRight.y - fullTopLeft.y}
          fill={FIELD_RENDER_CONFIG.colors.fieldBackground}
        />
        {Array.from({ length: 11 }, (_, index) =>
          index % 2 === 0 ? (
            <Rect
              key={index}
              x={fullTopLeft.x + stripeWidth * index}
              y={fullTopLeft.y}
              width={stripeWidth}
              height={fullBottomRight.y - fullTopLeft.y}
              fill={FIELD_RENDER_CONFIG.colors.fieldStripe}
            />
          ) : null,
        )}
        <Rect
          x={wingTopStart.x}
          y={fullTopLeft.y}
          width={wingTopEnd.x - wingTopStart.x}
          height={wingTopStart.y - fullTopLeft.y}
          fill={FIELD_RENDER_CONFIG.colors.wingAreaFill}
        />
        <Rect
          x={wingBottomStart.x}
          y={wingBottomStart.y}
          width={wingBottomEnd.x - wingBottomStart.x}
          height={fullBottomRight.y - wingBottomStart.y}
          fill={FIELD_RENDER_CONFIG.colors.wingAreaFill}
        />
        <Line
          points={[centerTop.x, centerTop.y, centerBottom.x, centerBottom.y]}
          stroke={FIELD_RENDER_CONFIG.colors.marking}
          strokeWidth={lineWidth}
        />
        <Line
          points={[
            leftRestraintTop.x,
            leftRestraintTop.y,
            leftRestraintBottom.x,
            leftRestraintBottom.y,
          ]}
          stroke={FIELD_RENDER_CONFIG.colors.secondaryMarking}
          strokeWidth={lineWidth}
        />
        <Line
          points={[
            rightRestraintTop.x,
            rightRestraintTop.y,
            rightRestraintBottom.x,
            rightRestraintBottom.y,
          ]}
          stroke={FIELD_RENDER_CONFIG.colors.secondaryMarking}
          strokeWidth={lineWidth}
        />
        <Line
          points={[wingTopStart.x, wingTopStart.y, wingTopEnd.x, wingTopEnd.y]}
          stroke={FIELD_RENDER_CONFIG.colors.secondaryMarking}
          strokeWidth={lineWidth}
        />
        <Line
          points={[wingBottomStart.x, wingBottomStart.y, wingBottomEnd.x, wingBottomEnd.y]}
          stroke={FIELD_RENDER_CONFIG.colors.secondaryMarking}
          strokeWidth={lineWidth}
        />
        {(['left', 'right'] as const).map((side) => {
          const goalCenter = normalizedToStage(
            { x: MEN_FIELD_MARKINGS.goalX[side], y: 0.5 },
            viewport,
          );
          return (
            <Ellipse
              key={`${side}-crease`}
              x={goalCenter.x}
              y={goalCenter.y}
              radiusX={creaseRadiusX}
              radiusY={creaseRadiusY}
              stroke={FIELD_RENDER_CONFIG.colors.marking}
              strokeWidth={lineWidth}
            />
          );
        })}
        <Goal side="left" viewport={viewport} lineWidth={lineWidth} />
        <Goal side="right" viewport={viewport} lineWidth={lineWidth} />
        <Line
          points={[
            center.x - centerMarkRadiusX,
            center.y - centerMarkRadiusY,
            center.x + centerMarkRadiusX,
            center.y + centerMarkRadiusY,
          ]}
          stroke={FIELD_RENDER_CONFIG.colors.marking}
          strokeWidth={lineWidth}
          lineCap="round"
        />
        <Line
          points={[
            center.x - centerMarkRadiusX,
            center.y + centerMarkRadiusY,
            center.x + centerMarkRadiusX,
            center.y - centerMarkRadiusY,
          ]}
          stroke={FIELD_RENDER_CONFIG.colors.marking}
          strokeWidth={lineWidth}
          lineCap="round"
        />
        <Rect
          x={fullTopLeft.x}
          y={fullTopLeft.y}
          width={fullBottomRight.x - fullTopLeft.x}
          height={fullBottomRight.y - fullTopLeft.y}
          stroke={FIELD_RENDER_CONFIG.colors.boundary}
          strokeWidth={lineWidth * 1.25}
        />
      </Group>
    </Layer>
  );
}
