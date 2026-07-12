import { useEffect, useRef } from 'react';
import { PRODUCT } from '../config/product';
import { UI_TEXT } from '../config/uiText';
import { restorePlay, savePlay } from '../infrastructure/playStorage';
import { useBoardUiStore, type BoardTool } from '../store/useBoardUiStore';
import { usePlayStore } from '../store/usePlayStore';
import { FieldStage } from './field/FieldStage';
import { FieldViewControls } from './field/FieldViewControls';
import { PlayerInspector } from './PlayerInspector';

const AUTOSAVE_DELAY_MS = 500;

const TOOLS: readonly { id: BoardTool; label: string; enabled: boolean }[] = [
  { id: 'select', label: UI_TEXT.toolbar.tools.select, enabled: true },
  { id: 'move', label: UI_TEXT.toolbar.tools.move, enabled: true },
  { id: 'draw', label: UI_TEXT.toolbar.tools.draw, enabled: false },
];

function isEditableTarget(target: EventTarget | null): boolean {
  return (
    target instanceof HTMLElement &&
    (target.matches('input, textarea, select') || target.isContentEditable)
  );
}

export function AppShell() {
  const didHydrate = useRef(false);
  const play = usePlayStore((state) => state.history.present);
  const activeTool = useBoardUiStore((state) => state.activeTool);
  const fieldView = useBoardUiStore((state) => state.fieldView);
  const selectedPlayerId = useBoardUiStore((state) => state.selectedPlayerId);
  const persistenceNotice = useBoardUiStore((state) => state.persistenceNotice);
  const setActiveTool = useBoardUiStore((state) => state.setActiveTool);
  const setFieldView = useBoardUiStore((state) => state.setFieldView);
  const selectPlayer = useBoardUiStore((state) => state.selectPlayer);
  const setPersistenceNotice = useBoardUiStore((state) => state.setPersistenceNotice);
  const activeStepId = usePlayStore((state) => state.activeStepId);
  const revision = usePlayStore((state) => state.revision);
  const hasHydrated = usePlayStore((state) => state.hasHydrated);
  const canUndo = usePlayStore((state) => state.history.past.length > 0);
  const canRedo = usePlayStore((state) => state.history.future.length > 0);
  const hydrate = usePlayStore((state) => state.hydrate);
  const movePlayer = usePlayStore((state) => state.movePlayer);
  const updatePlayer = usePlayStore((state) => state.updatePlayer);
  const setBallCarrier = usePlayStore((state) => state.setBallCarrier);
  const clearBallCarrier = usePlayStore((state) => state.clearBallCarrier);
  const undo = usePlayStore((state) => state.undo);
  const redo = usePlayStore((state) => state.redo);
  const activeStep = play.steps.find((step) => step.id === activeStepId) ?? play.steps[0];
  const selectedPlayer = play.players.find((player) => player.id === selectedPlayerId) ?? null;
  const selectedIsBallCarrier = Boolean(
    selectedPlayer &&
      activeStep?.ball.kind === 'possessed' &&
      activeStep.ball.playerId === selectedPlayer.id,
  );

  useEffect(() => {
    if (didHydrate.current) return;
    didHydrate.current = true;
    const restored = restorePlay(window.localStorage);
    hydrate(restored.play);
    selectPlayer(null);
    setFieldView(restored.play.fieldView);
    if (restored.error) {
      setPersistenceNotice({
        kind: 'error',
        message: `${UI_TEXT.persistence.loadingErrorPrefix} ${restored.error}`,
      });
    }
  }, [hydrate, selectPlayer, setFieldView, setPersistenceNotice]);

  useEffect(() => {
    if (!hasHydrated || revision === 0) return;
    const timeoutId = window.setTimeout(() => {
      const result = savePlay(window.localStorage, play);
      setPersistenceNotice(
        result.status === 'success'
          ? { kind: 'success', message: UI_TEXT.persistence.saved }
          : { kind: 'error', message: result.message },
      );
    }, AUTOSAVE_DELAY_MS);
    return () => window.clearTimeout(timeoutId);
  }, [hasHydrated, play, revision, setPersistenceNotice]);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (isEditableTarget(event.target) || !(event.ctrlKey || event.metaKey)) return;
      const key = event.key.toLowerCase();
      if (key === 'z' && event.shiftKey && canRedo) {
        event.preventDefault();
        redo();
        return;
      }
      if (key === 'z' && !event.shiftKey && canUndo) {
        event.preventDefault();
        undo();
        return;
      }
      if (key === 'y' && canRedo) {
        event.preventDefault();
        redo();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [canRedo, canUndo, redo, undo]);

  return (
    <div className="app-shell">
      <header className="app-header">
        <div>
          <p className="eyebrow">{UI_TEXT.product.tagline}</p>
          <h1>{PRODUCT.displayName}</h1>
        </div>
        <div className="header-actions">
          {persistenceNotice ? (
            <span
              className={`persistence-notice persistence-${persistenceNotice.kind}`}
              role={persistenceNotice.kind === 'error' ? 'alert' : 'status'}
            >
              {persistenceNotice.message}
            </span>
          ) : null}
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
            disabled={!tool.enabled}
            title={!tool.enabled ? UI_TEXT.header.unavailable : undefined}
            onClick={() => {
              if (tool.enabled) setActiveTool(tool.id);
            }}
          >
            {tool.label}
          </button>
        ))}
        <span className="toolbar-divider" aria-hidden="true" />
        <button type="button" disabled={!canUndo} onClick={undo}>{UI_TEXT.toolbar.undo}</button>
        <button type="button" disabled={!canRedo} onClick={redo}>{UI_TEXT.toolbar.redo}</button>
        <span className="toolbar-spacer" />
        <FieldViewControls value={fieldView} onChange={setFieldView} />
      </nav>

      <main className="workspace">
        <section className="board-panel" aria-labelledby="play-title">
          <div className="panel-heading">
            <div>
              <p className="eyebrow">{UI_TEXT.board.currentPlay}</p>
              <h2 id="play-title">{play.title}</h2>
            </div>
            <div className="board-heading-meta">
              <p className="board-meta">
                {UI_TEXT.board.summary(UI_TEXT.field.views[fieldView], play.players.length)}
              </p>
              <p className="field-direction">{UI_TEXT.field.direction[fieldView]}</p>
            </div>
          </div>
          <FieldStage
            view={fieldView}
            players={play.players}
            step={activeStep}
            activeTool={activeTool}
            selectedPlayerId={selectedPlayerId}
            onSelectPlayer={selectPlayer}
            onMovePlayer={movePlayer}
          />
        </section>

        <aside className="sidebar">
          {selectedPlayer ? (
            <PlayerInspector
              key={`${selectedPlayer.id}:${selectedPlayer.name}:${selectedPlayer.number}:${selectedPlayer.positionLabel}`}
              player={selectedPlayer}
              isBallCarrier={selectedIsBallCarrier}
              onCommit={(draft) => updatePlayer(selectedPlayer.id, draft)}
              onSetBallCarrier={() => setBallCarrier(selectedPlayer.id)}
              onClearBallCarrier={clearBallCarrier}
            />
          ) : null}
          <section className="steps-panel" aria-labelledby="steps-title">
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
          </section>
        </aside>
      </main>
    </div>
  );
}
