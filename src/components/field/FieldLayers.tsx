import { isDrawingTool } from '../../domain/drawingGeometry';
import type { FieldViewport } from '../../domain/field/fieldViewport';
import type { DrawingObject, NormalizedPoint, PlayStep, Player } from '../../domain/types';
import type { BoardTool } from '../../store/useBoardUiStore';
import { DrawingLayer } from './DrawingLayer';
import { FieldRenderer } from './FieldRenderer';
import { InteractionLayer } from './InteractionLayer';
import { PlayerLayer } from './PlayerLayer';

interface FieldLayersProps {
  baseViewport: FieldViewport;
  viewport: FieldViewport;
  players: readonly Player[];
  step: PlayStep | undefined;
  activeTool: BoardTool;
  selectedPlayerId: string | null;
  selectedDrawing: DrawingObject | null;
  preview: DrawingObject | null;
  isSpacePanning: boolean;
  editingDisabled: boolean;
  onSelectPlayer: (playerId: string) => void;
  onSelectDrawing: (drawingId: string) => void;
  onMovePlayer: (playerId: string, position: NormalizedPoint) => void;
  onUpdateDrawing: (
    drawingId: string,
    update: (drawing: DrawingObject) => DrawingObject,
  ) => void;
}

export function FieldLayers({
  baseViewport,
  viewport,
  players,
  step,
  activeTool,
  selectedPlayerId,
  selectedDrawing,
  preview,
  isSpacePanning,
  editingDisabled,
  onSelectPlayer,
  onSelectDrawing,
  onMovePlayer,
  onUpdateDrawing,
}: FieldLayersProps) {
  const clipRect = baseViewport.fieldRect;
  return (
    <>
      <FieldRenderer viewport={viewport} clipRect={clipRect} />
      <DrawingLayer
        drawings={step?.drawings ?? []}
        viewport={viewport}
        clipRect={clipRect}
        selectable={activeTool === 'select' && !isSpacePanning && !editingDisabled}
        onSelect={onSelectDrawing}
        onChange={onUpdateDrawing}
      />
      <PlayerLayer
        players={players}
        step={step}
        viewport={viewport}
        clipRect={clipRect}
        activeTool={activeTool}
        selectedPlayerId={selectedPlayerId}
        interactionDisabled={editingDisabled || isSpacePanning || isDrawingTool(activeTool)}
        onSelectPlayer={onSelectPlayer}
        onMovePlayer={onMovePlayer}
      />
      <InteractionLayer
        selectedDrawing={activeTool === 'select' && !isSpacePanning && !editingDisabled ? selectedDrawing : null}
        preview={preview}
        viewport={viewport}
        clipRect={clipRect}
        onChange={onUpdateDrawing}
      />
    </>
  );
}
