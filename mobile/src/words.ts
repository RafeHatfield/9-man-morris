/** The app's wording. The engine's White is the cream side, its Black the green. */

import { opponentOf, type GameState, type Player } from '@/lib/engine';

export const SIDE: Record<Player, string> = { W: 'Cream', B: 'Green' };

/** Follows the side's name in the header: "Cream to place". */
export function turnText(state: GameState): string {
  if (state.pendingRemoval) return 'takes a piece';
  return state.phase === 'placing' ? 'to place' : 'to move';
}

export function resultTitle(state: GameState): string {
  const winner = state.result?.winner ?? null;
  return winner === null ? 'A draw.' : `${SIDE[winner]} wins.`;
}

export function resultReason(state: GameState): string {
  if (state.result === null) return '';
  const { winner, reason } = state.result;
  if (winner === null) {
    return reason === 'draw50'
      ? 'Fifty moves without a capture.'
      : 'You agreed to leave it there.';
  }
  const loser = SIDE[opponentOf(winner)];
  if (reason === 'millout') return `${loser} is down to two pieces.`;
  if (reason === 'blocked') return `${loser} has nowhere left to move.`;
  if (reason === 'forfeit') return `${loser} ran out of time.`;
  return `${loser} resigned.`;
}
