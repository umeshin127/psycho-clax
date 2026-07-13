import { create } from 'zustand';
import {
  DEFAULT_DRAWING_STYLE,
  type DrawingStyle,
  type DrawingTool,
} from '../domain/drawingGeometry';
import {
  RESET_BOARD_CAMERA,
  type BoardCamera,
} from '../domain/field/boardCamera';
import type { FieldView, NormalizedPoint } from '../domain/types';

export type BoardTool = 'select' | 'move' | DrawingTool;

export interface PersistenceNotice {
  kind: 'success' | 'error';
  message: string;
}

interface BoardUiState {
  activeTool: BoardTool;
  fieldView: FieldView;
  selectedPlayerId: string | null;
  selectedDrawingId: string | null;
  pendingTextPosition: NormalizedPoint | null;
  drawingStyle: DrawingStyle;
  camera: BoardCamera;
  isPresenting: boolean;
  isFullscreen: boolean;
  persistenceNotice: PersistenceNotice | null;
  setActiveTool: (tool: BoardTool) => void;
  setFieldView: (view: FieldView) => void;
  selectPlayer: (playerId: string | null) => void;
  selectDrawing: (drawingId: string | null) => void;
  clearSelection: () => void;
  beginText: (position: NormalizedPoint) => void;
  cancelText: () => void;
  setDrawingStyle: (patch: Partial<DrawingStyle>) => void;
  setCamera: (camera: BoardCamera) => void;
  resetCamera: () => void;
  setPresenting: (presenting: boolean) => void;
  setFullscreen: (fullscreen: boolean) => void;
  setPersistenceNotice: (notice: PersistenceNotice | null) => void;
}

export const useBoardUiStore = create<BoardUiState>((set) => ({
  activeTool: 'select',
  fieldView: 'full',
  selectedPlayerId: null,
  selectedDrawingId: null,
  pendingTextPosition: null,
  drawingStyle: DEFAULT_DRAWING_STYLE,
  camera: RESET_BOARD_CAMERA,
  isPresenting: false,
  isFullscreen: false,
  persistenceNotice: null,
  setActiveTool: (activeTool) => set({ activeTool, pendingTextPosition: null }),
  setFieldView: (fieldView) => set({ fieldView, camera: RESET_BOARD_CAMERA }),
  selectPlayer: (selectedPlayerId) =>
    set({ selectedPlayerId, selectedDrawingId: null, pendingTextPosition: null }),
  selectDrawing: (selectedDrawingId) =>
    set({ selectedDrawingId, selectedPlayerId: null, pendingTextPosition: null }),
  clearSelection: () =>
    set({ selectedPlayerId: null, selectedDrawingId: null, pendingTextPosition: null }),
  beginText: (pendingTextPosition) =>
    set({ pendingTextPosition, selectedPlayerId: null, selectedDrawingId: null }),
  cancelText: () => set({ pendingTextPosition: null }),
  setDrawingStyle: (patch) =>
    set((state) => ({ drawingStyle: { ...state.drawingStyle, ...patch } })),
  setCamera: (camera) => set({ camera }),
  resetCamera: () => set({ camera: RESET_BOARD_CAMERA }),
  setPresenting: (isPresenting) => set({ isPresenting }),
  setFullscreen: (isFullscreen) => set({ isFullscreen }),
  setPersistenceNotice: (persistenceNotice) => set({ persistenceNotice }),
}));
