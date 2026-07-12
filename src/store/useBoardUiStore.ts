import { create } from 'zustand';
import type { FieldView } from '../domain/types';

export type BoardTool = 'select' | 'move' | 'draw';
export interface PersistenceNotice {
  kind: 'success' | 'error';
  message: string;
}

interface BoardUiState {
  activeTool: BoardTool;
  fieldView: FieldView;
  selectedPlayerId: string | null;
  persistenceNotice: PersistenceNotice | null;
  setActiveTool: (tool: BoardTool) => void;
  setFieldView: (view: FieldView) => void;
  selectPlayer: (playerId: string | null) => void;
  setPersistenceNotice: (notice: PersistenceNotice | null) => void;
}

export const useBoardUiStore = create<BoardUiState>((set) => ({
  activeTool: 'select',
  fieldView: 'full',
  selectedPlayerId: null,
  persistenceNotice: null,
  setActiveTool: (activeTool) => set({ activeTool }),
  setFieldView: (fieldView) => set({ fieldView }),
  selectPlayer: (selectedPlayerId) => set({ selectedPlayerId }),
  setPersistenceNotice: (persistenceNotice) => set({ persistenceNotice }),
}));
