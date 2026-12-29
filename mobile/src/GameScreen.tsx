import { useState } from 'react';
import { interpretTap } from '@/components/interaction';
import { legalActions, type Action, type GameState } from '@/lib/engine';
import { Board } from './Board';
import { current, draw, eventBetween, play, undo, type Game } from './game';
import { feedback } from './feedback';
import { Icon } from './Icons';
import { Sheet } from './Sheet';
import { EndSheet, RulesSheet } from './sheets';
import type { Settings } from './storage';
import { Confetti, Tray } from './table';
import { resultReason, resultTitle, SIDE, turnText } from './words';

export interface GameScreenProps {
  game: Game;
  settings: Settings;
  onGame: (game: Game) => void;
  onNew: () => void;
  onHome: () => void;
}

export function GameScreen(props: GameScreenProps) {
  const { game, settings, onGame, onNew, onHome } = props;
  const [selected, setSelected] = useState<number | null>(null);
  const [open, setOpen] = useState<'rules' | 'end' | null>(null);
  /** The position the last tap was played from. Undo and reopening do not animate. */
  const [previous, setPrevious] = useState<GameState | null>(null);

  const state = current(game);
  const legal = legalActions(state);
  const over = state.result !== null;

  function advance(next: Game) {
    onGame(next);
    setPrevious(state);
    setSelected(null);
    setOpen(null);
    feedback(eventBetween(state, current(next)), settings);
  }

  function act(action: Action) {
    advance(play(game, action));
  }

  function tap(point: number) {
    const outcome = interpretTap(legal, selected, point);
    if (outcome.kind === 'action') act(outcome.action);
    else if (outcome.kind === 'select') setSelected(outcome.point);
    else if (outcome.kind === 'deselect') setSelected(null);
  }

  function stepBack() {
    onGame(undo(game));
    setPrevious(null);
    setSelected(null);
  }

  function again() {
    onNew();
    setPrevious(null);
  }

  return (
    <main className="screen">
      <header className="top">
        <button type="button" className="round" aria-label="Home" onClick={onHome}>
          <Icon name="back" />
        </button>
        <p className="turn" role="status" data-testid="turn">
          {!over && (
            <>
              <strong>{SIDE[state.turn]}</strong> {turnText(state)}
            </>
          )}
        </p>
      </header>

      <Board
        state={state}
        previous={previous}
        legal={legal}
        selected={selected}
        onPointTap={tap}
      />

      <div className="trays">
        <Tray state={state} player="W" />
        <Tray state={state} player="B" />
      </div>

      <footer className="actions">
        <button
          type="button"
          className="round"
          aria-label="Undo"
          disabled={game.actions.length === 0 || over}
          onClick={stepBack}
        >
          <Icon name="undo" />
        </button>
        <button
          type="button"
          className="round"
          aria-label="Rules"
          onClick={() => setOpen('rules')}
        >
          <Icon name="rules" />
        </button>
        <button
          type="button"
          className="round"
          aria-label="End game"
          disabled={over}
          onClick={() => setOpen('end')}
        >
          <Icon name="flag" />
        </button>
      </footer>

      {open === 'rules' && <RulesSheet onClose={() => setOpen(null)} />}
      {open === 'end' && (
        <EndSheet
          drawLabel="Agree a draw"
          resignLabel={`${SIDE[state.turn]} resigns`}
          onDraw={() => advance(draw(game))}
          onResign={() => act({ type: 'resign' })}
          onClose={() => setOpen(null)}
        />
      )}
      {over && (
        <Sheet
          title={resultTitle(state)}
          className="result"
          panelClass="hold"
          behind={state.result?.winner && <Confetti />}
        >
          <p data-testid="reason">{resultReason(state)}</p>
          <button type="button" className="pill pill-primary" onClick={again}>
            Play again
          </button>
          <button type="button" className="link" onClick={onHome}>
            Home
          </button>
        </Sheet>
      )}
    </main>
  );
}
