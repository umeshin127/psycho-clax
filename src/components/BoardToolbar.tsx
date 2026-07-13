import { UI_TEXT } from '../config/uiText';
import type { FieldView } from '../domain/types';
import type { BoardTool } from '../store/useBoardUiStore';
import { FieldViewControls } from './field/FieldViewControls';

const PRIMARY_TOOLS: readonly BoardTool[] = ['select', 'move'];
const DRAWING_TOOLS: readonly BoardTool[] = [
  'player-movement',
  'pass',
  'dodge',
  'shot',
  'pick',
  'ellipse',
  'rectangle',
  'freehand',
  'text',
];

interface BoardToolbarProps {
  activeTool: BoardTool;
  fieldView: FieldView;
  canUndo: boolean;
  canRedo: boolean;
  editingDisabled?: boolean;
  onToolChange: (tool: BoardTool) => void;
  onFieldViewChange: (view: FieldView) => void;
  onUndo: () => void;
  onRedo: () => void;
}

function ToolButton({
  tool,
  activeTool,
  onChange,
  disabled = false,
}: {
  tool: BoardTool;
  activeTool: BoardTool;
  onChange: (tool: BoardTool) => void;
  disabled?: boolean;
}) {
  const label = UI_TEXT.toolbar.tools[tool];
  const shortcut = tool in UI_TEXT.toolbar.shortcuts
    ? UI_TEXT.toolbar.shortcuts[tool as keyof typeof UI_TEXT.toolbar.shortcuts]
    : null;
  const title = shortcut ? `${label}（${shortcut}）` : label;
  return (
    <button
      type="button"
      className={activeTool === tool ? 'tool-active' : undefined}
      aria-label={title}
      aria-pressed={activeTool === tool}
      title={title}
      disabled={disabled}
      onClick={() => onChange(tool)}
    >
      {label}
    </button>
  );
}

export function BoardToolbar({
  activeTool,
  fieldView,
  canUndo,
  canRedo,
  editingDisabled = false,
  onToolChange,
  onFieldViewChange,
  onUndo,
  onRedo,
}: BoardToolbarProps) {
  return (
    <nav className="toolbar" aria-label={UI_TEXT.toolbar.ariaLabel}>
      <span className="tool-group">
        {PRIMARY_TOOLS.map((tool) => (
          <ToolButton key={tool} tool={tool} activeTool={activeTool} onChange={onToolChange} disabled={editingDisabled} />
        ))}
      </span>
      <span className="toolbar-divider" aria-hidden="true" />
      <span className="tool-group drawing-tool-group" aria-label={UI_TEXT.toolbar.drawingGroup}>
        {DRAWING_TOOLS.map((tool) => (
          <ToolButton key={tool} tool={tool} activeTool={activeTool} onChange={onToolChange} disabled={editingDisabled} />
        ))}
      </span>
      <span className="toolbar-divider" aria-hidden="true" />
      <span className="tool-group">
        <button type="button" disabled={editingDisabled || !canUndo} title="Ctrl+Z" onClick={onUndo}>
          {UI_TEXT.toolbar.undo}
        </button>
        <button type="button" disabled={editingDisabled || !canRedo} title="Ctrl+Shift+Z / Ctrl+Y" onClick={onRedo}>
          {UI_TEXT.toolbar.redo}
        </button>
      </span>
      <span className="toolbar-spacer" />
      <FieldViewControls value={fieldView} onChange={onFieldViewChange} />
    </nav>
  );
}
