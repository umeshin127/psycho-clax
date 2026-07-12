import { Fragment, useEffect, useMemo, useRef, useState } from 'react';
import { Circle, Layer, Line, Rect, Stage, Text } from 'react-konva';
import { UI_TEXT } from '../config/uiText';
import type { Play, TeamId } from '../domain/types';

interface TacticalFieldProps {
  play: Play;
}

interface Size {
  width: number;
  height: number;
}

const FIELD_RATIO = 110 / 60;
const TEAM_COLORS: Record<TeamId, string> = {
  home: '#f6c453',
  away: '#68b8ff',
};

export function TacticalField({ play }: TacticalFieldProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState<Size>({ width: 900, height: 490 });
  const activeStep = play.steps[0];
  const playersById = useMemo(
    () => new Map(play.players.map((player) => [player.id, player])),
    [play.players],
  );

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const resize = () => {
      const width = Math.max(320, container.clientWidth);
      const height = Math.min(container.clientHeight, width / FIELD_RATIO);
      setSize({ width, height: Math.max(240, height) });
    };
    const observer = new ResizeObserver(resize);
    observer.observe(container);
    resize();
    return () => observer.disconnect();
  }, []);

  const playerRadius = Math.max(11, Math.min(18, size.width * 0.018));

  return (
    <div
      className="field-stage"
      ref={containerRef}
      aria-label={UI_TEXT.board.fieldPreviewAriaLabel}
    >
      <Stage width={size.width} height={size.height}>
        <Layer listening={false}>
          <Rect width={size.width} height={size.height} fill="#3e7657" cornerRadius={8} />
          <Rect
            x={8}
            y={8}
            width={size.width - 16}
            height={size.height - 16}
            stroke="#e8f2e9"
            strokeWidth={2}
          />
          <Line
            points={[size.width / 2, 8, size.width / 2, size.height - 8]}
            stroke="#e8f2e9"
            strokeWidth={2}
          />
          <Circle
            x={size.width / 2}
            y={size.height / 2}
            radius={size.height * 0.13}
            stroke="#e8f2e9"
            strokeWidth={2}
          />
          <Circle x={size.width * 0.14} y={size.height / 2} radius={size.height * 0.08} stroke="#e8f2e9" />
          <Circle x={size.width * 0.86} y={size.height / 2} radius={size.height * 0.08} stroke="#e8f2e9" />
        </Layer>
        <Layer listening={false}>
          {activeStep?.playerStates.map((state) => {
            const player = playersById.get(state.playerId);
            if (!player || !state.visible) return null;
            const x = state.position.x * size.width;
            const y = state.position.y * size.height;
            return (
              <Fragment key={state.playerId}>
                <Circle
                  x={x}
                  y={y}
                  radius={playerRadius}
                  fill={TEAM_COLORS[player.teamId]}
                  stroke="#102018"
                  strokeWidth={2}
                />
                <Text
                  x={x - playerRadius}
                  y={y - 7}
                  width={playerRadius * 2}
                  text={player.number}
                  align="center"
                  fill="#102018"
                  fontSize={12}
                  fontStyle="bold"
                />
              </Fragment>
            );
          })}
        </Layer>
      </Stage>
    </div>
  );
}
