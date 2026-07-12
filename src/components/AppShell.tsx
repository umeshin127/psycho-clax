import { useMemo } from 'react';
import { PRODUCT } from '../config/product';
import { UI_TEXT } from '../config/uiText';
import { createDefaultPlay } from '../domain/createPlay';
import { useBoardUiStore, type BoardTool } from '../store/useBoardUiStore';
import { TacticalField } from './TacticalField';

const TOOLS: readonly { id: BoardTool; label: string }[] = [
  { id: 'select', label: UI_TEXT.toolbar.tools.select },
  { id: 'move', label: UI_TEXT.toolbar.tools.move },
  { id: 'draw', label: UI_TEXT.toolbar.tools.draw },
];

export function AppShell() {
  const play = useMemo(() => createDefaultPlay(), []);
  const activeTool = useBoardUiStore((state) => state.activeTool);
  const setActiveTool = useBoardUiStore((state) => state.setActiveTool);

  return (
    <div className="app-shell">
      <header className="app-header">
        <div>
          <p className="eyebrow">{UI_TEXT.product.tagline}</p>
          <h1>{PRODUCT.displayName}</h1>
        </div>
        <div className="header-actions">
          <span className="status-pill">{UI_TEXT.header.foundationPreview}</span>
          <button type="button" disabled title={UI_TEXT.header.unavailable}>
            {UI_TEXT.header.present}
          </button>
        </div>
      </header>

      <nav className="toolbar" aria-label={UI_TEXT.toolbar.ariaLabel}>
        {TOOLS.map((tool) => (
          <button
            key={tool.id}
            type="button"
            className={activeTool === tool.id ? 'tool-active' : undefined}
            aria-pressed={activeTool === tool.id}
            onClick={() => setActiveTool(tool.id)}
          >
            {tool.label}
          </button>
        ))}
        <span className="toolbar-divider" aria-hidden="true" />
        <button type="button" disabled>{UI_TEXT.toolbar.undo}</button>
        <button type="button" disabled>{UI_TEXT.toolbar.redo}</button>
        <span className="toolbar-spacer" />
        <button type="button" disabled>{UI_TEXT.toolbar.fullField}</button>
      </nav>

      <main className="workspace">
        <section className="board-panel" aria-labelledby="play-title">
          <div className="panel-heading">
            <div>
              <p className="eyebrow">{UI_TEXT.board.currentPlay}</p>
              <h2 id="play-title">{play.title}</h2>
            </div>
            <p className="board-meta">{UI_TEXT.board.summary(play.players.length)}</p>
          </div>
          <TacticalField play={play} />
        </section>

        <aside className="steps-panel" aria-labelledby="steps-title">
          <div className="panel-heading">
            <div>
              <p className="eyebrow">{UI_TEXT.steps.sequence}</p>
              <h2 id="steps-title">{UI_TEXT.steps.heading}</h2>
            </div>
            <button type="button" disabled aria-label={UI_TEXT.steps.addAriaLabel}>+</button>
          </div>
          <ol className="step-list">
            {play.steps.map((step, index) => (
              <li key={step.id} className="step-card step-card-active">
                <span>{String(index + 1).padStart(2, '0')}</span>
                <div>
                  <strong>{step.name}</strong>
                  <small>{UI_TEXT.steps.duration(step.transitionDurationMs)}</small>
                </div>
              </li>
            ))}
          </ol>
          <div className="phase-note">
            <strong>{UI_TEXT.foundation.heading}</strong>
            <p>{UI_TEXT.foundation.description}</p>
          </div>
        </aside>
      </main>
    </div>
  );
}
