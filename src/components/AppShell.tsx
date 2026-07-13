import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { PRODUCT } from '../config/product';
import { UI_TEXT } from '../config/uiText';
import {
  createTextDrawing,
  updateDrawingStyle,
  updateDrawingText,
  type DrawingStyle,
} from '../domain/drawingGeometry';
import { createOpaqueId } from '../domain/id';
import { isFullscreenActive } from '../domain/fullscreen';
import { restorePlaybook, savePlaybook } from '../infrastructure/playbookStorage';
import { PLAYBOOK_CONTAINER_VERSION } from '../domain/playbook';
import {
  MAX_IMPORT_BYTES,
  parsePlaybookImport,
  playJsonFileName,
  playbookJsonFileName,
  pngFileName,
  serializePlayExport,
  serializePlaybookExport,
} from '../infrastructure/playbookTransfer';
import { downloadTextFile, downloadUrl } from '../infrastructure/fileDownload';
import {
  dismissFirstUseGuide,
  shouldShowFirstUseGuide,
} from '../infrastructure/userPreferences';
import { useBoardUiStore } from '../store/useBoardUiStore';
import {
  selectActivePlay,
  selectActiveStepId,
  selectCanRedo,
  selectCanUndo,
  usePlayStore,
} from '../store/usePlayStore';
import { BoardToolbar } from './BoardToolbar';
import { DrawingInspector } from './DrawingInspector';
import { FirstUseGuide } from './FirstUseGuide';
import { FieldStage, type FieldStageHandle } from './field/FieldStage';
import { isEditableTarget, resolveToolShortcut } from './keyboardShortcuts';
import { PlayerInspector } from './PlayerInspector';
import { PlaybookPanel } from './PlaybookPanel';
import { PlaybackControls } from './PlaybackControls';
import { PresentationPanel } from './PresentationPanel';
import { StepInspector } from './StepInspector';
import { StepPanel } from './StepPanel';
import { usePlaybackController } from './usePlaybackController';

const AUTOSAVE_DELAY_MS = 500;

export function AppShell() {
  const didHydrate = useRef(false);
  const fieldStageRef = useRef<FieldStageHandle>(null);
  const [isSpacePanning, setIsSpacePanning] = useState(false);
  const [cancelInteractionVersion, setCancelInteractionVersion] = useState(0);
  const [showPlaybook, setShowPlaybook] = useState(false);
  const [showFirstUseGuide, setShowFirstUseGuide] = useState(() =>
    shouldShowFirstUseGuide(window.localStorage),
  );

  const play = usePlayStore(selectActivePlay);
  const activeStepId = usePlayStore(selectActiveStepId);
  const sessions = usePlayStore((state) => state.sessions);
  const playOrder = usePlayStore((state) => state.playOrder);
  const activePlayId = usePlayStore((state) => state.activePlayId);
  const revision = usePlayStore((state) => state.revision);
  const hasHydrated = usePlayStore((state) => state.hasHydrated);
  const canUndo = usePlayStore(selectCanUndo);
  const canRedo = usePlayStore(selectCanRedo);
  const hydratePlaybook = usePlayStore((state) => state.hydratePlaybook);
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
  const switchPlay = usePlayStore((state) => state.switchPlay);
  const createPlay = usePlayStore((state) => state.createPlay);
  const duplicatePlay = usePlayStore((state) => state.duplicatePlay);
  const deletePlay = usePlayStore((state) => state.deletePlay);
  const renamePlay = usePlayStore((state) => state.renamePlay);
  const importPlays = usePlayStore((state) => state.importPlays);
  const plays = useMemo(
    () => playOrder.flatMap((playId) => {
      const session = sessions[playId];
      return session ? [session.history.present] : [];
    }),
    [playOrder, sessions],
  );
  const playbook = useMemo(
    () => ({
      containerVersion: PLAYBOOK_CONTAINER_VERSION,
      activePlayId,
      updatedAt: play.updatedAt,
      plays,
    }),
    [activePlayId, play.updatedAt, plays],
  );

  const activeTool = useBoardUiStore((state) => state.activeTool);
  const fieldView = useBoardUiStore((state) => state.fieldView);
  const selectedPlayerId = useBoardUiStore((state) => state.selectedPlayerId);
  const selectedDrawingId = useBoardUiStore((state) => state.selectedDrawingId);
  const pendingTextPosition = useBoardUiStore((state) => state.pendingTextPosition);
  const drawingStyle = useBoardUiStore((state) => state.drawingStyle);
  const camera = useBoardUiStore((state) => state.camera);
  const persistenceNotice = useBoardUiStore((state) => state.persistenceNotice);
  const isPresenting = useBoardUiStore((state) => state.isPresenting);
  const isFullscreen = useBoardUiStore((state) => state.isFullscreen);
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
  const setPresenting = useBoardUiStore((state) => state.setPresenting);
  const setFullscreen = useBoardUiStore((state) => state.setFullscreen);

  const activeStep = play.steps.find((step) => step.id === activeStepId) ?? play.steps[0];
  const activeStepIndex = Math.max(0, play.steps.findIndex((step) => step.id === activeStepId));
  const playback = usePlaybackController(play.steps, activeStepIndex, selectStep);
  const displayedStep = playback.frame ?? activeStep;
  const displayedStepIndex =
    playback.state.status === 'stopped' ? activeStepIndex : playback.state.currentStepIndex;
  const presentationStep = play.steps[displayedStepIndex] ?? activeStep;
  const fullscreenSupported =
    typeof document !== 'undefined' &&
    document.fullscreenEnabled &&
    typeof document.documentElement.requestFullscreen === 'function' &&
    typeof document.exitFullscreen === 'function';
  const selectedPlayer = play.players.find((player) => player.id === selectedPlayerId) ?? null;
  const selectedDrawing =
    activeStep?.drawings.find((drawing) => drawing.id === selectedDrawingId) ?? null;
  const selectedIsBallCarrier = Boolean(
    selectedPlayer &&
      activeStep?.ball.kind === 'possessed' &&
      activeStep.ball.playerId === selectedPlayer.id,
  );

  const closeFirstUseGuide = useCallback(() => {
    dismissFirstUseGuide(window.localStorage);
    setShowFirstUseGuide(false);
  }, []);

  useEffect(() => {
    if (didHydrate.current) return;
    didHydrate.current = true;
    const restored = restorePlaybook(window.localStorage);
    hydratePlaybook(restored.playbook);
    clearSelection();
    const activePlay = restored.playbook.plays.find(
      (item) => item.id === restored.playbook.activePlayId,
    ) ?? restored.playbook.plays[0];
    if (activePlay) setFieldView(activePlay.fieldView);
    if (restored.migratedLegacyPlay) {
      setPersistenceNotice({ kind: 'success', message: UI_TEXT.persistence.migrated });
    }
    if (restored.error) {
      setPersistenceNotice({
        kind: 'error',
        message: `${UI_TEXT.persistence.loadingErrorPrefix} ${restored.error}`,
      });
    }
  }, [clearSelection, hydratePlaybook, setFieldView, setPersistenceNotice]);

  useEffect(() => {
    if (!hasHydrated || revision === 0) return;
    const timeoutId = window.setTimeout(() => {
      const result = savePlaybook(window.localStorage, playbook);
      setPersistenceNotice(
        result.status === 'success'
          ? { kind: 'success', message: UI_TEXT.persistence.saved }
          : { kind: 'error', message: result.message },
      );
    }, AUTOSAVE_DELAY_MS);
    return () => window.clearTimeout(timeoutId);
  }, [hasHydrated, playbook, revision, setPersistenceNotice]);

  useEffect(() => {
    if (!persistenceNotice) return;
    const timeoutId = window.setTimeout(
      () => setPersistenceNotice(null),
      persistenceNotice.kind === 'error' ? 7000 : 3500,
    );
    return () => window.clearTimeout(timeoutId);
  }, [persistenceNotice, setPersistenceNotice]);

  useEffect(() => {
    if (selectedDrawingId && !selectedDrawing) selectDrawing(null);
  }, [selectDrawing, selectedDrawing, selectedDrawingId]);

  useEffect(() => {
    if (!hasHydrated) return;
    setFieldView(play.fieldView);
    resetCamera();
  }, [hasHydrated, play.fieldView, play.id, resetCamera, setFieldView]);

  useEffect(() => {
    const syncFullscreenState = () => {
      setFullscreen(isFullscreenActive(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', syncFullscreenState);
    syncFullscreenState();
    return () => document.removeEventListener('fullscreenchange', syncFullscreenState);
  }, [setFullscreen]);

  const enterPresentation = () => {
    playback.stop();
    setShowPlaybook(false);
    setIsSpacePanning(false);
    setCancelInteractionVersion((version) => version + 1);
    clearSelection();
    cancelText();
    setPresenting(true);
  };

  const exitPresentation = () => {
    playback.stop();
    setIsSpacePanning(false);
    clearSelection();
    setPresenting(false);
    if (document.fullscreenElement && typeof document.exitFullscreen === 'function') {
      void document.exitFullscreen().catch(() => {
        setPersistenceNotice({ kind: 'error', message: UI_TEXT.presentation.fullscreenError });
      });
    }
  };

  const toggleFullscreen = () => {
    if (!fullscreenSupported) return;
    const operation = document.fullscreenElement
      ? document.exitFullscreen()
      : document.documentElement.requestFullscreen();
    void operation.catch(() => {
      setPersistenceNotice({ kind: 'error', message: UI_TEXT.presentation.fullscreenError });
    });
  };

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (isEditableTarget(event.target)) return;
      const key = event.key.toLowerCase();

      if (event.code === 'Space' && (isPresenting || playback.state.status !== 'stopped')) {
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
        if (isPresenting) {
          setPresenting(false);
          clearSelection();
          if (document.fullscreenElement && typeof document.exitFullscreen === 'function') {
            void document.exitFullscreen().catch(() => {
              setPersistenceNotice({
                kind: 'error',
                message: UI_TEXT.presentation.fullscreenError,
              });
            });
          }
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
      const tool = playback.isPlaying || isPresenting ? null : resolveToolShortcut(event);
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
    isPresenting,
    redo,
    selectedDrawingId,
    setActiveTool,
    setPersistenceNotice,
    setPresenting,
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

  const selectPlay = (playId: string) => {
    const target = plays.find((item) => item.id === playId);
    if (!target) return;
    playback.stop();
    clearSelection();
    switchPlay(playId);
    setFieldView(target.fieldView);
    resetCamera();
  };

  const exportCurrentPlay = () => {
    try {
      downloadTextFile(
        serializePlayExport(play, new Date().toISOString()),
        playJsonFileName(play.title),
        'application/json;charset=utf-8',
      );
      setPersistenceNotice({ kind: 'success', message: UI_TEXT.playbook.exported });
    } catch {
      setPersistenceNotice({ kind: 'error', message: UI_TEXT.transferErrors.export });
    }
  };

  const exportPlaybook = () => {
    try {
      downloadTextFile(
        serializePlaybookExport(playbook, new Date().toISOString()),
        playbookJsonFileName(),
        'application/json;charset=utf-8',
      );
      setPersistenceNotice({ kind: 'success', message: UI_TEXT.playbook.exported });
    } catch {
      setPersistenceNotice({ kind: 'error', message: UI_TEXT.transferErrors.export });
    }
  };

  const importJsonFile = async (file: File) => {
    if (file.size > MAX_IMPORT_BYTES) {
      setPersistenceNotice({ kind: 'error', message: UI_TEXT.transferErrors.tooLarge });
      return;
    }
    try {
      const result = parsePlaybookImport(await file.text());
      if (!result.ok) {
        setPersistenceNotice({ kind: 'error', message: result.message });
        return;
      }
      const ids = importPlays(result.value.plays);
      clearSelection();
      playback.reset();
      const imported = result.value.plays[0];
      if (imported) setFieldView(imported.fieldView);
      setPersistenceNotice({ kind: 'success', message: UI_TEXT.playbook.imported(ids.length) });
    } catch {
      setPersistenceNotice({ kind: 'error', message: UI_TEXT.transferErrors.read });
    }
  };

  const exportPng = () => {
    try {
      const dataUrl = fieldStageRef.current?.exportPng();
      if (!dataUrl) throw new Error('PNG unavailable');
      downloadUrl(
        dataUrl,
        pngFileName(play.title, activeStep?.name ?? UI_TEXT.defaults.setupStepName),
      );
      setPersistenceNotice({ kind: 'success', message: UI_TEXT.png.exported });
    } catch {
      setPersistenceNotice({ kind: 'error', message: UI_TEXT.png.error });
    }
  };

  return (
    <div className={`app-shell${isPresenting ? ' presentation-shell' : ''}`}>
      {persistenceNotice ? (
        <span
          className={`persistence-notice persistence-${persistenceNotice.kind}`}
          role={persistenceNotice.kind === 'error' ? 'alert' : 'status'}
        >
          {persistenceNotice.message}
        </span>
      ) : null}
      {!isPresenting ? (
        <header className="app-header">
          <div>
            <p className="eyebrow">{UI_TEXT.product.tagline}</p>
            <h1>{PRODUCT.displayName}</h1>
          </div>
          <div className="header-actions">
            <button type="button" onClick={() => setShowFirstUseGuide(true)}>
              {UI_TEXT.header.help}
            </button>
            <button type="button" onClick={enterPresentation}>
              {UI_TEXT.header.present}
            </button>
          </div>
        </header>
      ) : null}

      {!isPresenting ? (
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
      ) : null}

      <main className={`workspace${isPresenting ? ' presentation-workspace' : ''}`}>
        <section
          className={`board-panel${isPresenting ? ' presentation-board' : ''}`}
          aria-label={isPresenting ? UI_TEXT.header.present : undefined}
          aria-labelledby={isPresenting ? undefined : 'play-title'}
        >
          {!isPresenting ? (
            <div className="panel-heading">
            <div>
              <p className="eyebrow">{UI_TEXT.board.currentPlay}</p>
              <h2 id="play-title">{play.title}</h2>
              <button
                type="button"
                className="playbook-toggle"
                aria-controls="playbook-panel"
                aria-expanded={showPlaybook}
                onClick={() => setShowPlaybook((open) => !open)}
              >
                {showPlaybook ? UI_TEXT.playbook.close : UI_TEXT.playbook.open}
              </button>
            </div>
            <div className="board-heading-meta">
              <p className="board-meta">
                {UI_TEXT.board.summary(UI_TEXT.field.views[fieldView], play.players.length)}
              </p>
              <p className="field-direction">{UI_TEXT.field.direction[fieldView]}</p>
            </div>
            </div>
          ) : (
            <PresentationPanel
              playTitle={play.title}
              step={presentationStep}
              stepIndex={displayedStepIndex}
              stepCount={play.steps.length}
              status={playback.state.status}
              speed={playback.speed}
              loop={playback.loop}
              isFullscreen={isFullscreen}
              fullscreenSupported={fullscreenSupported}
              onTogglePlayPause={playback.togglePlayPause}
              onStop={playback.stop}
              onPrevious={playback.previous}
              onNext={playback.next}
              onFirst={playback.first}
              onLoopChange={playback.setLoop}
              onSpeedChange={playback.setSpeed}
              onToggleFullscreen={toggleFullscreen}
              onExit={exitPresentation}
            />
          )}
          {!isPresenting ? (
            <PlaybackControls
              status={playback.state.status}
              speed={playback.speed}
              loop={playback.loop}
              currentIndex={displayedStepIndex}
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
          ) : null}
          <FieldStage
            ref={fieldStageRef}
            view={fieldView}
            players={play.players}
            step={displayedStep}
            activeTool={activeTool}
            drawingStyle={drawingStyle}
            camera={camera}
            selectedPlayerId={isPresenting ? null : selectedPlayerId}
            selectedDrawingId={isPresenting ? null : selectedDrawingId}
            isSpacePanning={isPresenting ? false : isSpacePanning}
            cancelInteractionVersion={cancelInteractionVersion}
            editingDisabled={isPresenting || playback.isPlaying}
            presentationMode={isPresenting}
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

        {!isPresenting ? (
          <aside className="sidebar">
          {showPlaybook ? (
            <PlaybookPanel
              key={activePlayId}
              plays={plays}
              activePlayId={activePlayId}
              disabled={playback.isPlaying}
              onSelect={selectPlay}
              onCreate={() => {
                playback.stop();
                clearSelection();
                createPlay();
                resetCamera();
              }}
              onDuplicate={() => {
                playback.stop();
                clearSelection();
                duplicatePlay();
                resetCamera();
              }}
              onDelete={() => {
                if (!window.confirm(UI_TEXT.playbook.deleteConfirm(play.title))) return;
                playback.stop();
                clearSelection();
                deletePlay(activePlayId);
                resetCamera();
              }}
              onRename={(title) => renamePlay(activePlayId, title)}
              onExportPlay={exportCurrentPlay}
              onExportPlaybook={exportPlaybook}
              onExportPng={exportPng}
              onImport={importJsonFile}
            />
          ) : null}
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
        ) : null}
      </main>
      {showFirstUseGuide && !isPresenting ? (
        <FirstUseGuide onDismiss={closeFirstUseGuide} />
      ) : null}
    </div>
  );
}
