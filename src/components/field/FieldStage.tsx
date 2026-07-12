import { useEffect, useMemo, useRef, useState } from 'react';
import { Stage } from 'react-konva';
import { UI_TEXT } from '../../config/uiText';
import {
  createFieldViewport,
  FIELD_VIEW_BOUNDS,
  type StageSize,
  type ViewportPadding,
} from '../../domain/field/fieldViewport';
import type { FieldView, NormalizedPoint, PlayStep, Player } from '../../domain/types';
import type { BoardTool } from '../../store/useBoardUiStore';
import { FieldRenderer } from './FieldRenderer';
import { FIELD_RENDER_CONFIG } from './fieldRenderConfig';
import { PlayerLayer } from './PlayerLayer';

interface FieldStageProps {
  view: FieldView;
  players: readonly Player[];
  step: PlayStep | undefined;
  activeTool: BoardTool;
  selectedPlayerId: string | null;
  onSelectPlayer: (playerId: string | null) => void;
  onMovePlayer: (playerId: string, position: NormalizedPoint) => void;
}

const INITIAL_STAGE_SIZE: StageSize = { width: 960, height: 520 };

function getViewportPadding(width: number): ViewportPadding {
  const value =
    width < FIELD_RENDER_CONFIG.stagePadding.compactBreakpointPx
      ? FIELD_RENDER_CONFIG.stagePadding.compactPx
      : FIELD_RENDER_CONFIG.stagePadding.desktopPx;

  return { top: value, right: value, bottom: value, left: value };
}

export function FieldStage({
  view,
  players,
  step,
  activeTool,
  selectedPlayerId,
  onSelectPlayer,
  onMovePlayer,
}: FieldStageProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState<StageSize>(INITIAL_STAGE_SIZE);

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

  const viewport = useMemo(
    () => createFieldViewport(size, getViewportPadding(size.width), FIELD_VIEW_BOUNDS[view]),
    [size, view],
  );

  return (
    <div
      className="field-stage"
      ref={containerRef}
      role="img"
      aria-label={UI_TEXT.field.stageAriaLabel(UI_TEXT.field.views[view], players.length)}
    >
      <Stage
        width={size.width}
        height={size.height}
        onPointerDown={(event) => {
          if (event.target === event.target.getStage()) onSelectPlayer(null);
        }}
      >
        <FieldRenderer viewport={viewport} />
        <PlayerLayer
          players={players}
          step={step}
          viewport={viewport}
          activeTool={activeTool}
          selectedPlayerId={selectedPlayerId}
          onSelectPlayer={onSelectPlayer}
          onMovePlayer={onMovePlayer}
        />
      </Stage>
    </div>
  );
}
