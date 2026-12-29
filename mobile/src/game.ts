/**
 * One game on this phone: the engine's states in order, plus the actions that
 * produced them. The rules are all `@/lib/engine`'s; this adds what a phone game
 * needs around them — undo, and surviving the app being closed.
 */

import {
  agreeDraw,
  apply,
  initialState,
  type Action,
  type GameState,
} from '@/lib/engine';

export interface Game {
  readonly actions: readonly Action[];
  /** Every position so far, oldest first. Always at least the empty board. */
  readonly states: readonly [GameState, ...GameState[]];
}

export function newGame(): Game {
  return { actions: [], states: [initialState()] };
}

export function current(game: Game): GameState {
  return game.states[game.states.length - 1] ?? game.states[0];
}

/** Applies an action for whoever is to move. Throws if the engine refuses it. */
export function play(game: Game, action: Action): Game {
  const state = current(game);
  return {
    actions: [...game.actions, action],
    states: [...game.states, apply(state, action, state.turn)],
  };
}

/** Steps back one action. A mill and its capture are two actions, so two steps. */
export function undo(game: Game): Game {
  const [first, ...rest] = game.states;
  return {
    actions: game.actions.slice(0, -1),
    states: [first, ...rest.slice(0, -1)],
  };
}

/** Both players are holding the phone, so one tap is the agreement (GDD §4.6). */
export function draw(game: Game): Game {
  return { ...game, states: [...game.states, agreeDraw(current(game))] };
}

/** Only a game under way is worth keeping. */
export function isUnderWay(game: Game): boolean {
  return game.actions.length > 0 && current(game).result === null;
}

export function serialize(game: Game): string {
  return JSON.stringify(game.actions);
}

/**
 * Rebuilds a saved game by replaying it, so the engine itself is the check that
 * the save is a real game. Anything it refuses is treated as no save at all.
 */
export function deserialize(raw: string | null): Game | null {
  if (raw === null) return null;
  try {
    const actions = JSON.parse(raw) as Action[];
    const game = actions.reduce(play, newGame());
    return isUnderWay(game) ? game : null;
  } catch {
    return null;
  }
}

export type GameEvent = 'place' | 'slide' | 'mill' | 'take' | 'over';

/** What just happened, for the sound and the tap you feel. */
export function eventBetween(before: GameState, after: GameState): GameEvent {
  if (after.result !== null) return 'over';
  if (after.pendingRemoval) return 'mill';
  // Online, a mill and its capture can arrive together, so look for the loss.
  if (count(after) < count(before)) return 'take';
  return after.lastMove?.from === null ? 'place' : 'slide';
}

/** Pieces in the game, in hand or on the board. Only a capture lowers it. */
function count({ board, hand }: GameState): number {
  return hand.W + hand.B + board.filter((cell) => cell !== null).length;
}
