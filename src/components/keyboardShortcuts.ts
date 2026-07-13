import type { BoardTool } from '../store/useBoardUiStore';

const TOOL_SHORTCUTS: Readonly<Partial<Record<string, BoardTool>>> = {
  v: 'select',
  m: 'move',
  l: 'player-movement',
  p: 'pass',
  d: 'dodge',
  s: 'shot',
};

export function isEditableTarget(target: EventTarget | null): boolean {
  return (
    target instanceof HTMLElement &&
    (target.matches('input, textarea, select') || Boolean(target.isContentEditable))
  );
}

export function resolveToolShortcut(event: Pick<KeyboardEvent, 'key' | 'ctrlKey' | 'metaKey' | 'altKey'>): BoardTool | null {
  if (event.ctrlKey || event.metaKey || event.altKey) return null;
  return TOOL_SHORTCUTS[event.key.toLowerCase()] ?? null;
}
