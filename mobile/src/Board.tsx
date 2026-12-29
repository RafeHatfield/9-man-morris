/**
 * The board, drawn straight on the table. Like the web board it holds no rules:
 * it renders a `GameState` plus the engine's legal actions and reports taps.
 */

import type { CSSProperties } from 'react';
import { buildMarks, flashingMill } from '@/components/boardModel';
import { POINT_XY, SEGMENTS, TAP_SIZE, VIEWBOX } from '@/components/geometry';
import type { Action, GameState } from '@/lib/engine';
import { PieceShape } from './Piece';
import { SIDE } from './words';

const PIECE_R = 5.7;

export interface BoardProps {
  state: GameState;
  /** The position this one was played from, or null to show it without motion. */
  previous: GameState | null;
  legal: readonly Action[];
  selected: number | null;
  onPointTap: (point: number) => void;
}

export function Board(props: BoardProps) {
  const { state, previous, legal, selected, onPointTap } = props;
  const marks = buildMarks(state, legal, selected);
  const last = state.lastMove;
  const mill = previous !== null && state.pendingRemoval ? flashingMill(state) : null;

  const arrived =
    last !== null && previous !== null && previous.board[last.to] === null
      ? last.to
      : null;
  // A captured piece is one that went without moving.
  const takenAt =
    previous?.board.findIndex(
      (c, i) => c !== null && state.board[i] === null && i !== last?.from,
    ) ?? -1;
  const taken = previous?.board[takenAt] ?? null;

  return (
    <div className="board">
      <svg viewBox={`0 0 ${VIEWBOX} ${VIEWBOX}`} aria-hidden="true">
        {SEGMENTS.map((s, i) => (
          <line
            key={i}
            x1={s.a.x}
            y1={s.a.y}
            x2={s.b.x}
            y2={s.b.y}
            className="board-line"
          />
        ))}

        {/* The last slide, in the dotted thread that joins Dwindle's rows. */}
        {last !== null && last.from !== null && (
          <line
            x1={POINT_XY[last.from].x}
            y1={POINT_XY[last.from].y}
            x2={POINT_XY[last.to].x}
            y2={POINT_XY[last.to].y}
            className="thread"
          />
        )}

        {marks.map((m, i) =>
          m.occupant === null ? (
            <circle
              key={i}
              cx={POINT_XY[i].x}
              cy={POINT_XY[i].y}
              r={m.hint ? 2.3 : 1.5}
              className={m.hint ? 'hole hole-open' : 'hole'}
            />
          ) : null,
        )}

        {taken !== null && (
          <g transform={at(takenAt)}>
            <g className="piece-taken">
              <PieceShape player={taken} r={PIECE_R} />
            </g>
          </g>
        )}

        {marks.map((m, i) =>
          m.occupant === null ? null : (
            <g key={i} transform={at(i)}>
              <g
                className={[
                  'piece',
                  m.dimmed && 'piece-dimmed',
                  m.selected && 'piece-lifted',
                  i === arrived && (last?.from === null ? 'piece-placed' : 'piece-slid'),
                ]
                  .filter(Boolean)
                  .join(' ')}
                style={i === arrived ? slideFrom(last?.from ?? null, i) : undefined}
              >
                <PieceShape player={m.occupant} r={PIECE_R} />
                {m.selectable && (
                  <circle r={PIECE_R * 0.89} className="outline outline-play" />
                )}
                {m.removable && (
                  <circle r={PIECE_R * 0.89} className="outline outline-take" />
                )}
                {mill?.points.includes(i) && (
                  <circle r={PIECE_R * 1.15} className="mill-glow" />
                )}
                {i === last?.to && !m.selectable && !m.removable && (
                  <circle r={PIECE_R * 0.89} className="outline outline-last" />
                )}
              </g>
            </g>
          ),
        )}
      </svg>

      <div className="hold">
        {marks.map((m, i) => (
          <button
            key={i}
            type="button"
            disabled={legal.length === 0}
            onClick={() => onPointTap(i)}
            aria-label={`Point ${i + 1}, ${m.occupant === null ? 'empty' : `${SIDE[m.occupant]} piece`}${
              m.removable ? ', can be taken' : ''
            }`}
            aria-pressed={m.selectable ? m.selected : undefined}
            data-point={i}
            data-removable={m.removable || undefined}
            className="point"
            style={{
              left: `${POINT_XY[i].x}%`,
              top: `${POINT_XY[i].y}%`,
              width: `${TAP_SIZE}%`,
              height: `${TAP_SIZE}%`,
            }}
          />
        ))}
      </div>
    </div>
  );
}

function at(point: number): string {
  return `translate(${POINT_XY[point].x} ${POINT_XY[point].y})`;
}

/** Where a slid piece starts, relative to where it lands (for `piece-slid`). */
function slideFrom(from: number | null, to: number): CSSProperties | undefined {
  if (from === null) return undefined;
  const dx = POINT_XY[from].x - POINT_XY[to].x;
  const dy = POINT_XY[from].y - POINT_XY[to].y;
  return { '--from': `translate(${dx}px, ${dy}px)` } as CSSProperties;
}
