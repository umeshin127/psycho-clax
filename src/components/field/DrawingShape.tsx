import { Arrow, Ellipse, Group, Line, Rect, Text } from 'react-konva';
import {
  normalizedToStage,
  type FieldViewport,
  type StagePoint,
} from '../../domain/field/fieldViewport';
import type { DrawingObject } from '../../domain/types';
import {
  arrowPointerSize,
  drawingDash,
  drawingFontSizePx,
  drawingPoints,
  drawingStrokeWidthPx,
  ellipseRadii,
  flattenStagePoints,
  rectangleSize,
  withAlpha,
} from './drawingRenderModel';

interface DrawingShapeProps {
  drawing: DrawingObject;
  viewport: FieldViewport;
  interactive?: boolean;
  draggable?: boolean;
  selectionOverlay?: boolean;
  opacity?: number;
  onSelect?: () => void;
  onMove?: (delta: StagePoint) => void;
}

export function DrawingShape({
  drawing,
  viewport,
  interactive = false,
  draggable = false,
  selectionOverlay = false,
  opacity = 1,
  onSelect,
  onMove,
}: DrawingShapeProps) {
  const strokeWidth = drawingStrokeWidthPx(drawing, viewport);
  const stroke = selectionOverlay ? '#ffffff' : drawing.color;
  const common = {
    stroke,
    strokeWidth: selectionOverlay ? strokeWidth + 5 : strokeWidth,
    opacity: selectionOverlay ? 0.9 : opacity,
    listening: interactive,
    shadowColor: '#07110c',
    shadowBlur: selectionOverlay ? 7 : 0,
    shadowOpacity: selectionOverlay ? 0.7 : 0,
  };

  let shape: React.ReactNode;
  if (drawing.type === 'arrow') {
    const points = flattenStagePoints(drawingPoints(drawing), viewport);
    const pointerSize = arrowPointerSize(strokeWidth, drawing.arrowKind === 'shot');
    shape = (
      <Arrow
        {...common}
        points={points}
        fill={stroke}
        dash={selectionOverlay ? [6, 5] : drawingDash(drawing, strokeWidth)}
        pointerLength={pointerSize}
        pointerWidth={pointerSize}
        lineCap="round"
        lineJoin="round"
      />
    );
  } else if (drawing.type === 'line') {
    const points = flattenStagePoints(drawing.points, viewport);
    const [startX = 0, startY = 0, endX = 0, endY = 0] = points;
    const dx = endX - startX;
    const dy = endY - startY;
    const length = Math.max(1, Math.hypot(dx, dy));
    const capSize = Math.max(12, strokeWidth * 4);
    const capX = (-dy / length) * capSize;
    const capY = (dx / length) * capSize;
    shape = (
      <>
        <Line {...common} points={points} lineCap="round" />
        <Line
          {...common}
          points={[endX - capX, endY - capY, endX + capX, endY + capY]}
          lineCap="round"
        />
      </>
    );
  } else if (drawing.type === 'freehand') {
    shape = (
      <Line
        {...common}
        points={flattenStagePoints(drawing.points, viewport)}
        lineCap="round"
        lineJoin="round"
      />
    );
  } else if (drawing.type === 'ellipse') {
    const center = normalizedToStage(drawing.center, viewport);
    const radii = ellipseRadii(drawing, viewport);
    shape = (
      <Ellipse
        {...common}
        x={center.x}
        y={center.y}
        radiusX={radii.x}
        radiusY={radii.y}
        fill={withAlpha(drawing.color, drawing.fillOpacity ?? 0.18)}
        fillEnabled={!selectionOverlay}
      />
    );
  } else if (drawing.type === 'rectangle') {
    const origin = normalizedToStage(drawing.origin, viewport);
    const size = rectangleSize(drawing, viewport);
    shape = (
      <Rect
        {...common}
        x={origin.x}
        y={origin.y}
        width={size.x}
        height={size.y}
        fill={withAlpha(drawing.color, drawing.fillOpacity ?? 0.18)}
        fillEnabled={!selectionOverlay}
      />
    );
  } else {
    const position = normalizedToStage(drawing.position, viewport);
    shape = (
      <Text
        x={position.x}
        y={position.y}
        text={drawing.text}
        fill={stroke}
        fontSize={drawingFontSizePx(drawing, viewport)}
        fontStyle="bold"
        lineHeight={1.25}
        padding={4}
        opacity={opacity}
        listening={interactive}
        stroke={selectionOverlay ? '#ffffff' : 'transparent'}
        strokeWidth={selectionOverlay ? 1.5 : 0}
        shadowColor="#07110c"
        shadowBlur={selectionOverlay ? 7 : 0}
      />
    );
  }

  return (
    <Group
      draggable={draggable}
      listening={interactive}
      onPointerDown={(event) => {
        if (!interactive) return;
        event.cancelBubble = true;
        onSelect?.();
      }}
      onDragStart={() => onSelect?.()}
      onDragEnd={(event) => {
        const delta = event.target.position();
        event.target.position({ x: 0, y: 0 });
        onMove?.(delta);
      }}
    >
      {shape}
    </Group>
  );
}
