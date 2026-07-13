import { Circle, Group, Layer } from 'react-konva';
import {
  resizeAreaDrawing,
  setDrawingEndpoint,
} from '../../domain/drawingGeometry';
import {
  normalizedToStage,
  stageToNormalized,
  type FieldViewport,
  type StagePoint,
  type StageRect,
} from '../../domain/field/fieldViewport';
import type { DrawingObject } from '../../domain/types';
import { DrawingShape } from './DrawingShape';

interface InteractionLayerProps {
  selectedDrawing: DrawingObject | null;
  preview: DrawingObject | null;
  viewport: FieldViewport;
  clipRect: StageRect;
  onChange: (drawingId: string, update: (drawing: DrawingObject) => DrawingObject) => void;
}

const HANDLE_RADIUS_PX = 8;

function clampStagePoint(point: StagePoint, bounds: StageRect): StagePoint {
  return {
    x: Math.min(bounds.x + bounds.width, Math.max(bounds.x, point.x)),
    y: Math.min(bounds.y + bounds.height, Math.max(bounds.y, point.y)),
  };
}

interface HandleProps {
  position: StagePoint;
  bounds: StageRect;
  onCommit: (position: StagePoint) => void;
}

function Handle({ position, bounds, onCommit }: HandleProps) {
  return (
    <Circle
      x={position.x}
      y={position.y}
      radius={HANDLE_RADIUS_PX}
      fill="#ffffff"
      stroke="#13231a"
      strokeWidth={3}
      shadowColor="#07110c"
      shadowBlur={5}
      draggable
      dragBoundFunc={(nextPosition) => clampStagePoint(nextPosition, bounds)}
      onPointerDown={(event) => {
        event.cancelBubble = true;
      }}
      onDragEnd={(event) => onCommit(event.target.position())}
    />
  );
}

export function InteractionLayer({
  selectedDrawing,
  preview,
  viewport,
  clipRect,
  onChange,
}: InteractionLayerProps) {
  const handles: React.ReactNode[] = [];

  if (selectedDrawing?.type === 'arrow' || selectedDrawing?.type === 'line') {
    const start = selectedDrawing.points[0];
    const end = selectedDrawing.points.at(-1);
    if (start && end) {
      handles.push(
        <Handle
          key="start"
          position={normalizedToStage(start, viewport)}
          bounds={clipRect}
          onCommit={(position) =>
            onChange(selectedDrawing.id, (drawing) =>
              drawing.type === 'arrow' || drawing.type === 'line'
                ? setDrawingEndpoint(drawing, 'start', stageToNormalized(position, viewport))
                : drawing,
            )
          }
        />,
        <Handle
          key="end"
          position={normalizedToStage(end, viewport)}
          bounds={clipRect}
          onCommit={(position) =>
            onChange(selectedDrawing.id, (drawing) =>
              drawing.type === 'arrow' || drawing.type === 'line'
                ? setDrawingEndpoint(drawing, 'end', stageToNormalized(position, viewport))
                : drawing,
            )
          }
        />,
      );
    }
  }

  if (selectedDrawing?.type === 'ellipse') {
    const handle = normalizedToStage(
      {
        x: selectedDrawing.center.x + selectedDrawing.radiusX,
        y: selectedDrawing.center.y + selectedDrawing.radiusY,
      },
      viewport,
    );
    handles.push(
      <Handle
        key="resize"
        position={handle}
        bounds={clipRect}
        onCommit={(position) =>
          onChange(selectedDrawing.id, (drawing) =>
            drawing.type === 'ellipse'
              ? resizeAreaDrawing(drawing, stageToNormalized(position, viewport))
              : drawing,
          )
        }
      />,
    );
  }

  if (selectedDrawing?.type === 'rectangle') {
    const handle = normalizedToStage(
      {
        x: selectedDrawing.origin.x + selectedDrawing.width,
        y: selectedDrawing.origin.y + selectedDrawing.height,
      },
      viewport,
    );
    handles.push(
      <Handle
        key="resize"
        position={handle}
        bounds={clipRect}
        onCommit={(position) =>
          onChange(selectedDrawing.id, (drawing) =>
            drawing.type === 'rectangle'
              ? resizeAreaDrawing(drawing, stageToNormalized(position, viewport))
              : drawing,
          )
        }
      />,
    );
  }

  return (
    <Layer name="temporary-ui">
      <Group
        clipX={clipRect.x}
        clipY={clipRect.y}
        clipWidth={clipRect.width}
        clipHeight={clipRect.height}
      >
        {preview ? <DrawingShape drawing={preview} viewport={viewport} opacity={0.72} /> : null}
        {selectedDrawing ? (
          <DrawingShape drawing={selectedDrawing} viewport={viewport} selectionOverlay />
        ) : null}
        {handles}
      </Group>
    </Layer>
  );
}
