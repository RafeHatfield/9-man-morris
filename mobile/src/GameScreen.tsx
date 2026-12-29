import { useState } from 'react';
import { pieceCounts } from '@/components/chromeModel';
import { interpretTap } from '@/components/interaction';
import { legalActions, type Action, type GameState, type Player } from '@/lib/engine';
import { Board } from './Board';
import { current, draw, eventBetween, play, undo, type Game } from './game';
import { feedback } from './feedback';
import { Icon } from './Icons';
import { PieceShape } from './Piece';
import { Sheet } from './Sheet';
import { EndSheet, RulesSheet } from './sheets';
import type { Settings } from './storage';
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
          side={SIDE[state.turn]}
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

/** A side's pieces still to place, then how many it has left on the board. */
function Tray({ state, player }: { state: GameState; player: Player }) {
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
      </p>
    </div>
  );
}

const CONFETTI = Array.from({ length: 28 }, (_, i) => ({
  left: `${(i * 37 + 5) % 100}%`,
  animationDelay: `${0.5 + ((i * 13) % 10) / 12}s`,
  animationDuration: `${2.4 + ((i * 7) % 10) / 6}s`,
}));

function Confetti() {
  return (
    <div className="confetti" aria-hidden="true">
      {CONFETTI.map((style, i) => (
        <i key={i} style={style} />
      ))}
    </div>
  );
}
