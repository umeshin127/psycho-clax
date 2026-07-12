import { create } from 'zustand';

export type BoardTool = 'select' | 'move' | 'draw';

interface BoardUiState {
  activeTool: BoardTool;
  setActiveTool: (tool: BoardTool) => void;
}

export const useBoardUiStore = create<BoardUiState>((set) => ({
  activeTool: 'select',
  setActiveTool: (activeTool) => set({ activeTool }),
}));
