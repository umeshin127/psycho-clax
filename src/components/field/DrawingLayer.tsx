import { Group, Layer } from 'react-konva';
import { stageDeltaToNormalized } from '../../domain/field/boardCamera';
import type { FieldViewport, StagePoint, StageRect } from '../../domain/field/fieldViewport';
import type { DrawingObject } from '../../domain/types';
import { moveDrawing } from '../../domain/drawingGeometry';
import { DrawingShape } from './DrawingShape';

interface DrawingLayerProps {
  drawings: readonly DrawingObject[];
  viewport: FieldViewport;
  clipRect: StageRect;
  selectable: boolean;
  onSelect: (drawingId: string) => void;
  onChange: (drawingId: string, update: (drawing: DrawingObject) => DrawingObject) => void;
}

export function DrawingLayer({
  drawings,
  viewport,
  clipRect,
  selectable,
  onSelect,
  onChange,
}: DrawingLayerProps) {
  const move = (drawingId: string, delta: StagePoint) => {
    const normalizedDelta = stageDeltaToNormalized(delta, viewport);
    onChange(drawingId, (drawing) => moveDrawing(drawing, normalizedDelta));
  };

  return (
    <Layer>
      <Group
        clipX={clipRect.x}
        clipY={clipRect.y}
        clipWidth={clipRect.width}
        clipHeight={clipRect.height}
      >
        {drawings.map((drawing) => (
          <DrawingShape
            key={drawing.id}
            drawing={drawing}
            viewport={viewport}
            interactive={selectable}
            draggable={selectable}
            onSelect={() => onSelect(drawing.id)}
            onMove={(delta) => move(drawing.id, delta)}
          />
        ))}
      </Group>
    </Layer>
  );
}
