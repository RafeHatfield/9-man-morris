/** An online game on this phone: the same table, with a friend at the other end. */

import { Share } from '@capacitor/share';
import { useEffect, useState, useSyncExternalStore } from 'react';
import { interpretTap } from '@/components/interaction';
import {
  claimTimeout,
  offerDraw,
  offerRematch,
  resignGame,
  sendAction,
} from '@/lib/client/api';
import {
  canClaim,
  formatClock,
  isUrgent,
  remainingMs,
  serverNow,
} from '@/lib/client/clock';
import { legalActions, opponentOf, type GameState, type Player } from '@/lib/engine';
import { Board } from './Board';
import { eventBetween } from './game';
import { feedback } from './feedback';
import { Icon } from './Icons';
import { forgetRoom, gameLink, showCode } from './online';
import { Sheet } from './Sheet';
import { EndSheet, RulesSheet } from './sheets';
import type { Settings } from './storage';
import { Confetti, Tray } from './table';
import { useNow, useOnlineGame, type Call } from './useOnlineGame';
import { resultReason, resultTitle, SIDE, turnText } from './words';

export interface OnlineScreenProps {
  roomId: string;
  settings: Settings;
  onLeave: () => void;
}

export function OnlineScreen({ roomId, settings, onLeave }: OnlineScreenProps) {
  const { room, missing, skewMs, busy, you, yourTurn, previous, send } =
    useOnlineGame(roomId);
  const [selected, setSelected] = useState<number | null>(null);
  const [open, setOpen] = useState<'rules' | 'end' | null>(null);
  const connected = useConnected();
  const now = useNow(room?.clockRunning ?? false);

  useFeedback(previous, room?.game ?? null, settings);

  if (missing || room === null) {
    return (
      <main className="screen">
        <header className="top">
          <HomeButton onClick={onLeave} />
        </header>
        <p className="empty" role="status">
          {missing
            ? 'This game is no longer here. Games are kept for seven days after the last move.'
            : connected
              ? 'Finding your game…'
              : 'No connection. Your game will open when you are back online.'}
        </p>
      </main>
    );
  }

  const state = room.game;
  const over = state.result !== null;
  // A finished game closes whatever was open, or it would cover the rematch.
  if (over && open !== null) setOpen(null);
  const ready = room.seats.W && room.seats.B;
  const legal = yourTurn ? legalActions(state) : [];
  // Derived, so no news from the server can leave a piece selected that is gone.
  const chosen = legal.some((a) => a.type === 'move' && a.from === selected)
    ? selected
    : null;

  const remaining =
    room.clockRunning && room.timerMs !== null
      ? remainingMs(room.turnStartedAt, room.timerMs, serverNow(now, skewMs))
      : null;
  const claimable =
    you !== null && remaining !== null && state.turn !== you && canClaim(remaining);
  const theyOfferDraw = you !== null && !over && room.drawOffer[opponentOf(you)];
  const youOfferDraw = you !== null && room.drawOffer[you];

  function tap(point: number) {
    const outcome = interpretTap(legal, chosen, point);
    if (outcome.kind === 'action') {
      setSelected(null);
      send((token, r) => sendAction(roomId, token, outcome.action, r.version));
    } else if (outcome.kind === 'select') setSelected(outcome.point);
    else if (outcome.kind === 'deselect') setSelected(null);
  }

  const answerDraw: Call = (token, r) => offerDraw(roomId, token, r, theyOfferDraw);

  /** With a rematch on offer the friend may yet accept, and its clock would run. */
  function leaveFinished(offered: boolean) {
    if (!offered && !busy) forgetRoom(roomId);
    onLeave();
  }

  const tray = (player: Player) => (
    <Tray state={state} player={player} note={you === player && 'you'}>
      {remaining !== null && room.timerMs !== null && (
        <Clock
          running={state.turn === player}
          ms={state.turn === player ? remaining : room.timerMs}
        />
      )}
    </Tray>
  );

  return (
    <main className="screen">
      <header className="top">
        <HomeButton onClick={onLeave} />
        <p className="turn" role="status" data-testid="turn">
          {!connected ? (
            'No connection'
          ) : over || !ready ? null : yourTurn ? (
            <>
              <strong>You</strong>{' '}
              {state.pendingRemoval ? 'take a piece' : turnText(state)}
            </>
          ) : (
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
        selected={chosen}
        onPointTap={tap}
      />

      <div className="trays">
        {tray('W')}
        {tray('B')}
      </div>

      <footer className="actions">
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
          disabled={over || !ready || you === null}
          onClick={() => setOpen('end')}
        >
          <Icon name="flag" />
        </button>
        {claimable ? (
          <button
            type="button"
            className="pill pill-primary answer"
            disabled={busy}
            onClick={() => send((token) => claimTimeout(roomId, token))}
          >
            Claim the win
          </button>
        ) : theyOfferDraw ? (
          <button
            type="button"
            className="pill answer"
            disabled={busy}
            onClick={() => send(answerDraw)}
          >
            Accept a draw
          </button>
        ) : null}
      </footer>

      {open === 'rules' && <RulesSheet onClose={() => setOpen(null)} />}
      {open === 'end' && (
        <EndSheet
          drawLabel={
            theyOfferDraw
              ? 'Accept a draw'
              : youOfferDraw
                ? 'Draw offered'
                : 'Offer a draw'
          }
          drawWaiting={youOfferDraw}
          busy={busy}
          resignLabel="Resign"
          onDraw={() => {
            send(answerDraw);
            setOpen(null);
          }}
          onResign={() => {
            send((token, r) => resignGame(roomId, token, r));
            setOpen(null);
          }}
          onClose={() => setOpen(null)}
        />
      )}

      {!ready && you !== null && <InviteSheet roomId={roomId} onLeave={onLeave} />}

      {over && (
        <Sheet
          title={
            state.result?.winner === you && you !== null ? 'You win.' : resultTitle(state)
          }
          className="result"
          panelClass="hold"
          behind={state.result?.winner === you && you !== null && <Confetti />}
        >
          <p data-testid="reason">{resultReason(state)}</p>
          {you !== null && (
            <button
              type="button"
              className="pill pill-primary"
              disabled={busy || room.rematch[you]}
              onClick={() => send((token) => offerRematch(roomId, token))}
            >
              {room.rematch[you]
                ? 'Waiting for a rematch…'
                : room.rematch[opponentOf(you)]
                  ? 'Accept the rematch'
                  : 'Rematch'}
            </button>
          )}
          <button
            type="button"
            className="link"
            onClick={() => leaveFinished(you !== null && room.rematch[you])}
          >
            Home
          </button>
        </Sheet>
      )}
    </main>
  );
}

/** The side to move counts down; the other shows the full turn it will get. */
function Clock({ running, ms }: { running: boolean; ms: number }) {
  const time = formatClock(ms);
  return (
    <span
      className={running && isUrgent(ms) ? 'clock clock-urgent' : 'clock'}
      role="timer"
      aria-label={running ? `${time} left` : `${time} a turn`}
      data-running={running || undefined}
    >
      {time}
    </span>
  );
}

function HomeButton({ onClick }: { onClick: () => void }) {
  return (
    <button type="button" className="round" aria-label="Home" onClick={onClick}>
      <Icon name="back" />
    </button>
  );
}

function InviteSheet({ roomId, onLeave }: { roomId: string; onLeave: () => void }) {
  async function invite() {
    try {
      await Share.share({
        text: `Play Morris with me. In the app, join with the code ${showCode(roomId)}, or open this link:`,
        url: gameLink(roomId),
      });
    } catch {
      // Closing the share sheet arrives here too. The code is on screen either way.
    }
  }

  return (
    <Sheet title="Invite a friend">
      <p className="big-code" data-testid="code">
        {showCode(roomId)}
      </p>
      <p>They can join with this code in the app, or open your link in any browser.</p>
      <button type="button" className="pill pill-primary" onClick={() => void invite()}>
        Send the link
      </button>
      <p className="quiet">The game starts when they join.</p>
      <button type="button" className="link" onClick={onLeave}>
        Home
      </button>
    </Sheet>
  );
}

/** A sound and a tap for every change to the board, whoever made it. */
function useFeedback(
  before: GameState | null,
  after: GameState | null,
  settings: Settings,
) {
  useEffect(() => {
    if (before === null || after === null) return;
    const played =
      after.result !== before.result || after.board.some((c, i) => c !== before.board[i]);
    if (played) feedback(eventBetween(before, after), settings);
    // `before` changes exactly when there is news; a changed setting is not news.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [before]);
}

function useConnected(): boolean {
  return useSyncExternalStore(
    (changed) => {
      window.addEventListener('online', changed);
      window.addEventListener('offline', changed);
      return () => {
        window.removeEventListener('online', changed);
        window.removeEventListener('offline', changed);
      };
    },
    () => navigator.onLine,
  );
}
