import { useEffect, useRef, useState } from 'react';
import { PRODUCT } from '../config/product';
import { UI_TEXT } from '../config/uiText';
import {
  createTextDrawing,
  updateDrawingStyle,
  updateDrawingText,
  type DrawingStyle,
} from '../domain/drawingGeometry';
import { createOpaqueId } from '../domain/id';
import { restorePlay, savePlay } from '../infrastructure/playStorage';
import { useBoardUiStore } from '../store/useBoardUiStore';
import { usePlayStore } from '../store/usePlayStore';
import { BoardToolbar } from './BoardToolbar';
import { DrawingInspector } from './DrawingInspector';
import { FieldStage } from './field/FieldStage';
import { isEditableTarget, resolveToolShortcut } from './keyboardShortcuts';
import { PlayerInspector } from './PlayerInspector';
import { PlaybackControls } from './PlaybackControls';
import { StepInspector } from './StepInspector';
import { StepPanel } from './StepPanel';
import { usePlaybackController } from './usePlaybackController';

const AUTOSAVE_DELAY_MS = 500;

export function AppShell() {
  const didHydrate = useRef(false);
  const [isSpacePanning, setIsSpacePanning] = useState(false);
  const [cancelInteractionVersion, setCancelInteractionVersion] = useState(0);

  const play = usePlayStore((state) => state.history.present);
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
  const addDrawing = usePlayStore((state) => state.addDrawing);
  const updateDrawing = usePlayStore((state) => state.updateDrawing);
  const deleteDrawing = usePlayStore((state) => state.deleteDrawing);
  const selectStep = usePlayStore((state) => state.selectStep);
  const addStep = usePlayStore((state) => state.addStep);
  const duplicateStep = usePlayStore((state) => state.duplicateStep);
  const deleteStep = usePlayStore((state) => state.deleteStep);
  const moveStep = usePlayStore((state) => state.moveStep);
  const updateStepDetails = usePlayStore((state) => state.updateStepDetails);
  const undo = usePlayStore((state) => state.undo);
  const redo = usePlayStore((state) => state.redo);

  const activeTool = useBoardUiStore((state) => state.activeTool);
  const fieldView = useBoardUiStore((state) => state.fieldView);
  const selectedPlayerId = useBoardUiStore((state) => state.selectedPlayerId);
  const selectedDrawingId = useBoardUiStore((state) => state.selectedDrawingId);
  const pendingTextPosition = useBoardUiStore((state) => state.pendingTextPosition);
  const drawingStyle = useBoardUiStore((state) => state.drawingStyle);
  const camera = useBoardUiStore((state) => state.camera);
  const persistenceNotice = useBoardUiStore((state) => state.persistenceNotice);
  const setActiveTool = useBoardUiStore((state) => state.setActiveTool);
  const setFieldView = useBoardUiStore((state) => state.setFieldView);
  const selectPlayer = useBoardUiStore((state) => state.selectPlayer);
  const selectDrawing = useBoardUiStore((state) => state.selectDrawing);
  const clearSelection = useBoardUiStore((state) => state.clearSelection);
  const beginText = useBoardUiStore((state) => state.beginText);
  const cancelText = useBoardUiStore((state) => state.cancelText);
  const setDrawingStyle = useBoardUiStore((state) => state.setDrawingStyle);
  const setCamera = useBoardUiStore((state) => state.setCamera);
  const resetCamera = useBoardUiStore((state) => state.resetCamera);
  const setPersistenceNotice = useBoardUiStore((state) => state.setPersistenceNotice);

  const activeStep = play.steps.find((step) => step.id === activeStepId) ?? play.steps[0];
  const activeStepIndex = Math.max(0, play.steps.findIndex((step) => step.id === activeStepId));
  const playback = usePlaybackController(play.steps, activeStepIndex, selectStep);
  const displayedStep = playback.frame ?? activeStep;
  const selectedPlayer = play.players.find((player) => player.id === selectedPlayerId) ?? null;
  const selectedDrawing =
    activeStep?.drawings.find((drawing) => drawing.id === selectedDrawingId) ?? null;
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
    clearSelection();
    setFieldView(restored.play.fieldView);
    if (restored.error) {
      setPersistenceNotice({
        kind: 'error',
        message: `${UI_TEXT.persistence.loadingErrorPrefix} ${restored.error}`,
      });
    }
  }, [clearSelection, hydrate, setFieldView, setPersistenceNotice]);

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
    if (selectedDrawingId && !selectedDrawing) selectDrawing(null);
  }, [selectDrawing, selectedDrawing, selectedDrawingId]);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (isEditableTarget(event.target)) return;
      const key = event.key.toLowerCase();

      if (event.code === 'Space' && playback.state.status !== 'stopped') {
        event.preventDefault();
        playback.togglePlayPause();
        return;
      }
      if (event.code === 'Space') {
        event.preventDefault();
        setIsSpacePanning(true);
        return;
      }
      if (!playback.isPlaying && (event.ctrlKey || event.metaKey) && key === 'z' && event.shiftKey && canRedo) {
        event.preventDefault();
        redo();
        return;
      }
      if (!playback.isPlaying && (event.ctrlKey || event.metaKey) && key === 'z' && !event.shiftKey && canUndo) {
        event.preventDefault();
        undo();
        return;
      }
      if (!playback.isPlaying && (event.ctrlKey || event.metaKey) && key === 'y' && canRedo) {
        event.preventDefault();
        redo();
        return;
      }
      if (event.key === 'Escape') {
        if (playback.state.status !== 'stopped') {
          playback.stop();
          return;
        }
        setCancelInteractionVersion((version) => version + 1);
        clearSelection();
        return;
      }
      if (event.key === 'ArrowLeft') {
        event.preventDefault();
        playback.previous();
        return;
      }
      if (event.key === 'ArrowRight') {
        event.preventDefault();
        playback.next();
        return;
      }
      if (event.key === 'Home') {
        event.preventDefault();
        playback.first();
        return;
      }
      if (!playback.isPlaying && (event.key === 'Delete' || event.key === 'Backspace') && selectedDrawingId) {
        event.preventDefault();
        deleteDrawing(selectedDrawingId);
        clearSelection();
        return;
      }
      const tool = playback.isPlaying ? null : resolveToolShortcut(event);
      if (tool) {
        event.preventDefault();
        setActiveTool(tool);
      }
    };
    const handleKeyUp = (event: KeyboardEvent) => {
      if (event.code === 'Space') setIsSpacePanning(false);
    };
    const stopPanning = () => setIsSpacePanning(false);
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    window.addEventListener('blur', stopPanning);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      window.removeEventListener('blur', stopPanning);
    };
  }, [
    canRedo,
    canUndo,
    clearSelection,
    deleteDrawing,
    redo,
    selectedDrawingId,
    setActiveTool,
    undo,
    playback,
  ]);

  const changeDrawingStyle = (patch: Partial<DrawingStyle>) => {
    setDrawingStyle(patch);
    if (selectedDrawing) {
      updateDrawing(selectedDrawing.id, (drawing) => updateDrawingStyle(drawing, patch));
    }
  };

  const commitText = (text: string) => {
    if (pendingTextPosition) {
      const drawing = createTextDrawing(
        createOpaqueId('drawing'),
        pendingTextPosition,
        text,
        drawingStyle,
      );
      cancelText();
      if (drawing) {
        addDrawing(drawing);
        selectDrawing(drawing.id);
      }
      return;
    }
    if (selectedDrawing?.type === 'text') {
      updateDrawing(selectedDrawing.id, (drawing) => {
        if (drawing.type !== 'text') return drawing;
        return updateDrawingText(drawing, text) ?? drawing;
      });
    }
  };

  const removeSelectedDrawing = () => {
    if (!selectedDrawingId) return;
    deleteDrawing(selectedDrawingId);
    clearSelection();
  };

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

      <BoardToolbar
        activeTool={activeTool}
        fieldView={fieldView}
        canUndo={canUndo}
        canRedo={canRedo}
        editingDisabled={playback.isPlaying}
        onToolChange={setActiveTool}
        onFieldViewChange={setFieldView}
        onUndo={undo}
        onRedo={redo}
      />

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
          <PlaybackControls
            status={playback.state.status}
            speed={playback.speed}
            loop={playback.loop}
            currentIndex={playback.state.status === 'stopped' ? activeStepIndex : playback.state.currentStepIndex}
            stepCount={play.steps.length}
            onPlayFromBeginning={playback.playFromBeginning}
            onPlayFromCurrent={playback.playFromCurrent}
            onTogglePlayPause={playback.togglePlayPause}
            onStop={playback.stop}
            onPrevious={playback.previous}
            onNext={playback.next}
            onFirst={playback.first}
            onLoopChange={playback.setLoop}
            onSpeedChange={playback.setSpeed}
          />
          <FieldStage
            view={fieldView}
            players={play.players}
            step={displayedStep}
            activeTool={activeTool}
            drawingStyle={drawingStyle}
            camera={camera}
            selectedPlayerId={selectedPlayerId}
            selectedDrawingId={selectedDrawingId}
            isSpacePanning={isSpacePanning}
            cancelInteractionVersion={cancelInteractionVersion}
            editingDisabled={playback.isPlaying}
            onSelectPlayer={selectPlayer}
            onSelectDrawing={selectDrawing}
            onClearSelection={clearSelection}
            onMovePlayer={movePlayer}
            onAddDrawing={addDrawing}
            onUpdateDrawing={updateDrawing}
            onBeginText={beginText}
            onCameraChange={setCamera}
            onResetCamera={resetCamera}
          />
        </section>

        <aside className="sidebar">
          {selectedPlayer && !playback.isPlaying ? (
            <PlayerInspector
              key={`${selectedPlayer.id}:${selectedPlayer.name}:${selectedPlayer.number}:${selectedPlayer.positionLabel}`}
              player={selectedPlayer}
              isBallCarrier={selectedIsBallCarrier}
              onCommit={(draft) => updatePlayer(selectedPlayer.id, draft)}
              onSetBallCarrier={() => setBallCarrier(selectedPlayer.id)}
              onClearBallCarrier={clearBallCarrier}
            />
          ) : null}
          {(selectedDrawing || pendingTextPosition) && !playback.isPlaying ? (
            <DrawingInspector
              key={selectedDrawing?.type === 'text'
                ? `${selectedDrawing.id}:${selectedDrawing.text}`
                : selectedDrawing?.id ?? 'pending-text'}
              drawing={selectedDrawing}
              pendingTextPosition={pendingTextPosition}
              defaultStyle={drawingStyle}
              onStyleChange={changeDrawingStyle}
              onTextCommit={commitText}
              onTextCancel={cancelText}
              onDelete={removeSelectedDrawing}
            />
          ) : null}
          {activeStep ? (
            <StepInspector
              key={`${activeStep.id}:${activeStep.name}:${activeStep.description}:${activeStep.transitionDurationMs}`}
              step={activeStep}
              disabled={playback.isPlaying}
              onCommit={updateStepDetails}
            />
          ) : null}
          <StepPanel
            steps={play.steps}
            activeStepId={activeStepId}
            disabled={playback.isPlaying}
            onSelect={(stepId) => {
              clearSelection();
              selectStep(stepId);
            }}
            onAdd={() => {
              clearSelection();
              addStep();
            }}
            onDuplicate={() => {
              clearSelection();
              duplicateStep();
            }}
            onDelete={() => {
              clearSelection();
              deleteStep();
            }}
            onMove={moveStep}
          />
        </aside>
      </main>
    </div>
  );
}
