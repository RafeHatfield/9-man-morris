/** What sits around the board in every kind of game. */

import type { ReactNode } from 'react';
import { pieceCounts } from '@/components/chromeModel';
import type { GameState, Player } from '@/lib/engine';
import { PieceShape } from './Piece';

export interface TrayProps {
  state: GameState;
  player: Player;
  /** Beside the count: "you", in an online game. */
  note?: string | false;
  /** Under it: the turn clock, in a timed one. */
  children?: ReactNode;
}

/** A side's pieces still to place, then how many it has left on the board. */
export function Tray({ state, player, note, children }: TrayProps) {
  const { hand, onBoard } = pieceCounts(state, player);
  const active = state.result === null && state.turn === player;
  return (
    <div className={active ? 'tray tray-active' : 'tray'} data-testid={`tray-${player}`}>
      <svg viewBox="0 0 122 26" aria-hidden="true">
        {Array.from({ length: hand > 0 ? hand : 1 }, (_, i) => (
          <g key={i} transform={`translate(${12 + i * 12} 11.5)`}>
            <PieceShape player={player} r={9.5} />
          </g>
        ))}
      </svg>
      <p>
        <strong>{hand > 0 ? hand : onBoard}</strong>{' '}
        {hand > 0 ? 'to place' : 'on the board'}
        {note && <span className="note">{note}</span>}
      </p>
      {children}
    </div>
  );
}

const CONFETTI = Array.from({ length: 28 }, (_, i) => ({
  left: `${(i * 37 + 5) % 100}%`,
  animationDelay: `${0.5 + ((i * 13) % 10) / 12}s`,
  animationDuration: `${2.4 + ((i * 7) % 10) / 6}s`,
}));

export function Confetti() {
  return (
    <div className="confetti" aria-hidden="true">
      {CONFETTI.map((style, i) => (
        <i key={i} style={style} />
      ))}
    </div>
  );
}
