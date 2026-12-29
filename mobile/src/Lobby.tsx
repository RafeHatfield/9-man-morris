/** Starting, joining and coming back to online games. */

import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import { DEFAULT_TIMER_MS, TIMER_CHOICES, type PublicRoom } from '@/lib/api/types';
import { timerLabel } from '@/lib/client/clock';
import { colourFor, readSeat } from '@/lib/client/seat';
import { useRoom } from '@/lib/client/useRoom';
import { Icon } from './Icons';
import {
  forgetRoom,
  joinOnline,
  loadRooms,
  showCode,
  startOnline,
  type Entry,
} from './online';

/** What went wrong, shown in the card it went wrong in. */
interface Problem {
  card: 'start' | 'join';
  why: string;
}

export interface LobbyProps {
  onOpen: (roomId: string) => void;
  onHome: () => void;
}

export function Lobby({ onOpen, onHome }: LobbyProps) {
  const [rooms, setRooms] = useState(loadRooms);
  const [timerMs, setTimerMs] = useState<number | null>(DEFAULT_TIMER_MS);
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<Problem | null>(null);
  const left = useRef(false);
  useEffect(() => {
    left.current = false;
    return () => {
      left.current = true;
    };
  }, []);

  async function enter(card: Problem['card'], entry: Promise<Entry>) {
    setBusy(true);
    setProblem(null);
    const result = await entry;
    // Gone elsewhere while it was on its way: the game is under "Your games".
    if (left.current) return;
    setBusy(false);
    if (result.ok) onOpen(result.id);
    else setProblem({ card, why: result.why });
  }

  function join(event: FormEvent) {
    event.preventDefault();
    void enter('join', joinOnline(code));
  }

  const forget = useCallback((id: string) => {
    forgetRoom(id);
    setRooms(loadRooms());
  }, []);

  return (
    <main className="screen lobby">
      <header className="top">
        <button type="button" className="round" aria-label="Home" onClick={onHome}>
          <Icon name="back" />
        </button>
        <h1>Online</h1>
      </header>

      {rooms.length > 0 && (
        <section className="card">
          <h2>Your games</h2>
          {rooms.map((id) => (
            <RoomRow key={id} id={id} disabled={busy} onOpen={onOpen} onGone={forget} />
          ))}
        </section>
      )}

      <section className="card">
        <h2>Start a game</h2>
        <fieldset className="segments">
          <legend>Time per turn</legend>
          {TIMER_CHOICES.map((choice) => (
            <label key={String(choice)}>
              <input
                type="radio"
                name="timer"
                checked={choice === timerMs}
                onChange={() => setTimerMs(choice)}
              />
              <span>{timerLabel(choice)}</span>
            </label>
          ))}
        </fieldset>
        <button
          type="button"
          className="pill pill-primary"
          disabled={busy}
          onClick={() => void enter('start', startOnline(timerMs))}
        >
          Start and invite
        </button>
        {problem?.card === 'start' && <ProblemLine why={problem.why} />}
      </section>

      <form className="card" onSubmit={join}>
        <h2>Join a friend</h2>
        <input
          className="code"
          aria-label="Game code"
          placeholder="Code or link"
          value={code}
          onChange={(e) => setCode(e.target.value)}
          autoCapitalize="characters"
          autoComplete="off"
          autoCorrect="off"
          spellCheck={false}
          enterKeyHint="go"
        />
        <button type="submit" className="pill" disabled={busy || code.trim() === ''}>
          Join
        </button>
        {problem?.card === 'join' && <ProblemLine why={problem.why} />}
      </form>
    </main>
  );
}

interface RoomRowProps {
  id: string;
  disabled: boolean;
  onOpen: (id: string) => void;
  onGone: (id: string) => void;
}

function ProblemLine({ why }: { why: string }) {
  return (
    <p className="problem" role="alert">
      {why}
    </p>
  );
}

/** Nothing here needs the quick polling a game does, so every room is "ours". */
const UNHURRIED = () => true;

/** One game to go back to, and whether it is waiting for you. */
function RoomRow({ id, disabled, onOpen, onGone }: RoomRowProps) {
  const { room, status } = useRoom(id, UNHURRIED);
  const missing = status === 'missing';

  useEffect(() => {
    if (missing) onGone(id);
  }, [missing, id, onGone]);

  return (
    <button type="button" className="room" disabled={disabled} onClick={() => onOpen(id)}>
      <strong>{showCode(id)}</strong>
      <span>{room === null ? '' : roomStatus(room)}</span>
    </button>
  );
}

function roomStatus(room: PublicRoom): string {
  const seat = readSeat(room.id);
  const you = seat === null ? null : colourFor(seat, room.gameNumber);
  if (room.game.result !== null) {
    return you !== null && room.rematch[you] ? 'Rematch offered' : 'Finished';
  }
  if (!room.seats.W || !room.seats.B) return 'Waiting for a friend';
  return you === room.game.turn ? 'Your turn' : 'Their turn';
}
