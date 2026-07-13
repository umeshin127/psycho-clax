import { forwardRef, useEffect, useImperativeHandle, useMemo, useRef, useState } from 'react';
import { Stage } from 'react-konva';
import type Konva from 'konva';
import { UI_TEXT } from '../../config/uiText';
import {
  appendFreehandPoint,
  createDragDrawing,
  createFreehandDrawing,
  isDrawingTool,
  type DrawingStyle,
  type DrawingTool,
} from '../../domain/drawingGeometry';
import {
  applyCameraToViewport,
  BOARD_CAMERA_LIMITS,
  panCameraBy,
  zoomCameraAtPoint,
  type BoardCamera,
} from '../../domain/field/boardCamera';
import {
  createFieldViewport,
  FIELD_VIEW_BOUNDS,
  stageToNormalized,
  type StagePoint,
  type StageSize,
  type ViewportPadding,
} from '../../domain/field/fieldViewport';
import { createOpaqueId } from '../../domain/id';
import type {
  DrawingObject,
  FieldView,
  NormalizedPoint,
  PlayStep,
  Player,
} from '../../domain/types';
import type { BoardTool } from '../../store/useBoardUiStore';
import { PNG_EXPORT_CONFIG } from '../../infrastructure/pngExport';
import { FIELD_RENDER_CONFIG } from './fieldRenderConfig';
import { FieldLayers } from './FieldLayers';
import { ZoomControls } from './ZoomControls';

interface FieldStageProps {
  view: FieldView;
  players: readonly Player[];
  step: PlayStep | undefined;
  activeTool: BoardTool;
  drawingStyle: DrawingStyle;
  camera: BoardCamera;
  selectedPlayerId: string | null;
  selectedDrawingId: string | null;
  isSpacePanning: boolean;
  editingDisabled?: boolean;
  presentationMode?: boolean;
  onSelectPlayer: (playerId: string | null) => void;
  onSelectDrawing: (drawingId: string | null) => void;
  onClearSelection: () => void;
  onMovePlayer: (playerId: string, position: NormalizedPoint) => void;
  onAddDrawing: (drawing: DrawingObject) => void;
  onUpdateDrawing: (
    drawingId: string,
    update: (drawing: DrawingObject) => DrawingObject,
  ) => void;
  onBeginText: (position: NormalizedPoint) => void;
  onCameraChange: (camera: BoardCamera) => void;
  onResetCamera: () => void;
  cancelInteractionVersion: number;
}

export interface FieldStageHandle {
  exportPng: () => string;
}

interface DrawingGesture {
  id: string;
  tool: Exclude<DrawingTool, 'text'>;
  start: NormalizedPoint;
  points: NormalizedPoint[];
}

interface PreviewState {
  interactionKey: string;
  drawing: DrawingObject | null;
}

const INITIAL_STAGE_SIZE: StageSize = { width: 960, height: 520 };

function getViewportPadding(width: number): ViewportPadding {
  const value =
    width < FIELD_RENDER_CONFIG.stagePadding.compactBreakpointPx
      ? FIELD_RENDER_CONFIG.stagePadding.compactPx
      : FIELD_RENDER_CONFIG.stagePadding.desktopPx;
  return { top: value, right: value, bottom: value, left: value };
}

function isInsideField(point: StagePoint, fieldRect: { x: number; y: number; width: number; height: number }): boolean {
  return (
    point.x >= fieldRect.x &&
    point.x <= fieldRect.x + fieldRect.width &&
    point.y >= fieldRect.y &&
    point.y <= fieldRect.y + fieldRect.height
  );
}

export const FieldStage = forwardRef<FieldStageHandle, FieldStageProps>(function FieldStage({
  view,
  players,
  step,
  activeTool,
  drawingStyle,
  camera,
  selectedPlayerId,
  selectedDrawingId,
  isSpacePanning,
  editingDisabled = false,
  presentationMode = false,
  onSelectPlayer,
  onSelectDrawing,
  onClearSelection,
  onMovePlayer,
  onAddDrawing,
  onUpdateDrawing,
  onBeginText,
  onCameraChange,
  onResetCamera,
  cancelInteractionVersion,
}, ref) {
  const containerRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<Konva.Stage>(null);
  const gestureRef = useRef<DrawingGesture | null>(null);
  const panPointRef = useRef<StagePoint | null>(null);
  const cameraRef = useRef(camera);
  const [size, setSize] = useState<StageSize>(INITIAL_STAGE_SIZE);
  const interactionKey = `${view}:${activeTool}:${cancelInteractionVersion}`;
  const [previewState, setPreviewState] = useState<PreviewState | null>(null);

  useImperativeHandle(ref, () => ({
    exportPng: () => {
      const stage = stageRef.current;
      if (!stage) throw new Error('Stage is not ready');
      const temporaryNodes = stage.find(PNG_EXPORT_CONFIG.temporaryNodeSelector);
      const visibility = temporaryNodes.map((node) => node.visible());
      temporaryNodes.forEach((node) => node.hide());
      stage.draw();
      try {
        return stage.toDataURL({
          pixelRatio: PNG_EXPORT_CONFIG.pixelRatio,
          mimeType: PNG_EXPORT_CONFIG.mimeType,
        });
      } finally {
        temporaryNodes.forEach((node, index) => node.visible(visibility[index] ?? true));
        stage.draw();
      }
    },
  }), []);

  useEffect(() => {
    cameraRef.current = camera;
  }, [camera]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    const resize = () => {
      setSize({
        width: Math.max(1, container.clientWidth),
        height: Math.max(1, container.clientHeight),
      });
    };
    const observer = new ResizeObserver(resize);
    observer.observe(container);
    resize();
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    gestureRef.current = null;
    panPointRef.current = null;
  }, [activeTool, cancelInteractionVersion, view]);

  const baseViewport = useMemo(
    () => createFieldViewport(size, getViewportPadding(size.width), FIELD_VIEW_BOUNDS[view]),
    [size, view],
  );
  const viewport = useMemo(
    () => applyCameraToViewport(baseViewport, camera),
    [baseViewport, camera],
  );
  const selectedDrawing =
    step?.drawings.find((drawing) => drawing.id === selectedDrawingId) ?? null;

  const stagePointToNormalized = (point: StagePoint): NormalizedPoint =>
    stageToNormalized(point, viewport);

  const createPreview = (gesture: DrawingGesture, end: NormalizedPoint): DrawingObject | null => {
    if (gesture.tool === 'freehand') {
      return createFreehandDrawing(gesture.id, gesture.points, drawingStyle);
    }
    return createDragDrawing(gesture.tool, gesture.id, gesture.start, end, drawingStyle);
  };

  const commitGesture = (end: NormalizedPoint) => {
    const gesture = gestureRef.current;
    if (!gesture) return;
    if (gesture.tool === 'freehand') {
      gesture.points = appendFreehandPoint(gesture.points, end, 0);
    }
    const drawing = createPreview(gesture, end);
    gestureRef.current = null;
    setPreviewState(null);
    if (!drawing) return;
    onAddDrawing(drawing);
    onSelectDrawing(drawing.id);
  };

  const updateCamera = (nextCamera: BoardCamera) => {
    cameraRef.current = nextCamera;
    onCameraChange(nextCamera);
  };

  const zoomFromButton = (factor: number) => {
    const center = {
      x: baseViewport.fieldRect.x + baseViewport.fieldRect.width / 2,
      y: baseViewport.fieldRect.y + baseViewport.fieldRect.height / 2,
    };
    updateCamera(
      zoomCameraAtPoint(
        cameraRef.current,
        cameraRef.current.zoom * factor,
        center,
        baseViewport.fieldRect,
      ),
    );
  };

  return (
    <div
      className={`field-stage${activeTool === 'move' || isSpacePanning ? ' field-stage-pan' : ''}`}
      ref={containerRef}
      role="application"
      aria-label={UI_TEXT.field.stageAriaLabel(UI_TEXT.field.views[view], players.length)}
    >
      {!presentationMode ? (
        <ZoomControls
          zoom={camera.zoom}
          onZoomIn={() => zoomFromButton(BOARD_CAMERA_LIMITS.buttonFactor)}
          onZoomOut={() => zoomFromButton(1 / BOARD_CAMERA_LIMITS.buttonFactor)}
          onReset={onResetCamera}
        />
      ) : null}
      <Stage
        ref={stageRef}
        width={size.width}
        height={size.height}
        onWheel={(event) => {
          event.evt.preventDefault();
          const stage = event.target.getStage();
          const pointer = stage?.getPointerPosition();
          if (!pointer) return;
          const factor = event.evt.deltaY < 0
            ? BOARD_CAMERA_LIMITS.wheelFactor
            : 1 / BOARD_CAMERA_LIMITS.wheelFactor;
          updateCamera(
            zoomCameraAtPoint(
              cameraRef.current,
              cameraRef.current.zoom * factor,
              pointer,
              baseViewport.fieldRect,
            ),
          );
        }}
        onPointerDown={(event) => {
          if (event.target !== event.target.getStage()) return;
          const pointer = event.target.getStage()?.getPointerPosition();
          if (!pointer) return;
          if (activeTool === 'move' || isSpacePanning) {
            panPointRef.current = pointer;
            return;
          }
          if (editingDisabled) return;
          if (isDrawingTool(activeTool)) {
            if (!isInsideField(pointer, baseViewport.fieldRect)) return;
            const normalized = stagePointToNormalized(pointer);
            if (activeTool === 'text') {
              onBeginText(normalized);
              return;
            }
            const gesture: DrawingGesture = {
              id: createOpaqueId('drawing'),
              tool: activeTool,
              start: normalized,
              points: [normalized],
            };
            gestureRef.current = gesture;
            setPreviewState(null);
            return;
          }
          onClearSelection();
        }}
        onPointerMove={(event) => {
          const pointer = event.target.getStage()?.getPointerPosition();
          if (!pointer) return;
          const previousPanPoint = panPointRef.current;
          if (previousPanPoint) {
            updateCamera(
              panCameraBy(
                cameraRef.current,
                { x: pointer.x - previousPanPoint.x, y: pointer.y - previousPanPoint.y },
                baseViewport.fieldRect,
              ),
            );
            panPointRef.current = pointer;
            return;
          }
          const gesture = gestureRef.current;
          if (!gesture) return;
          const normalized = stagePointToNormalized(pointer);
          if (gesture.tool === 'freehand') {
            gesture.points = appendFreehandPoint(gesture.points, normalized);
          }
          setPreviewState({
            interactionKey,
            drawing: createPreview(gesture, normalized),
          });
        }}
        onPointerUp={(event) => {
          if (panPointRef.current) {
            panPointRef.current = null;
            return;
          }
          const pointer = event.target.getStage()?.getPointerPosition();
          if (pointer && gestureRef.current) commitGesture(stagePointToNormalized(pointer));
        }}
        onPointerCancel={() => {
          panPointRef.current = null;
          gestureRef.current = null;
          setPreviewState(null);
        }}
      >
        <FieldLayers
          baseViewport={baseViewport}
          viewport={viewport}
          players={players}
          step={step}
          activeTool={activeTool}
          selectedPlayerId={selectedPlayerId}
          selectedDrawing={selectedDrawing}
          preview={previewState?.interactionKey === interactionKey ? previewState.drawing : null}
          isSpacePanning={isSpacePanning}
          editingDisabled={editingDisabled}
          onSelectPlayer={onSelectPlayer}
          onSelectDrawing={onSelectDrawing}
          onMovePlayer={onMovePlayer}
          onUpdateDrawing={onUpdateDrawing}
        />
      </Stage>
    </div>
  );
});
