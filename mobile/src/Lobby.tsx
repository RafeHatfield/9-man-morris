/** Starting, joining and coming back to online games. */

import { useEffect, useState, type FormEvent } from 'react';
import { DEFAULT_TIMER_MS, TIMER_CHOICES, type PublicRoom } from '@/lib/api/types';
import { REFUSAL } from '@/lib/api/refusals';
import { fetchRoom } from '@/lib/client/api';
import { timerLabel } from '@/lib/client/clock';
import { colourFor, readSeat } from '@/lib/client/seat';
import { Icon } from './Icons';
import {
  forgetRoom,
  joinOnline,
  loadRooms,
  showCode,
  startOnline,
  type Entry,
} from './online';

export interface LobbyProps {
  onOpen: (roomId: string) => void;
  onHome: () => void;
}

export function Lobby({ onOpen, onHome }: LobbyProps) {
  const [rooms, setRooms] = useState(loadRooms);
  const [timerMs, setTimerMs] = useState<number | null>(DEFAULT_TIMER_MS);
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState('');

  async function enter(entry: Promise<Entry>) {
    setBusy(true);
    setProblem('');
    const result = await entry;
    setBusy(false);
    if (result.ok) onOpen(result.id);
    else setProblem(result.why);
  }

  function join(event: FormEvent) {
    event.preventDefault();
    void enter(joinOnline(code));
  }

  function forget(id: string) {
    forgetRoom(id);
    setRooms(loadRooms());
  }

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
            <RoomRow key={id} id={id} onOpen={onOpen} onGone={forget} />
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
          onClick={() => void enter(startOnline(timerMs))}
        >
          Start and invite
        </button>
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
      </form>

      <p className="problem" role="alert">
        {problem}
      </p>
    </main>
  );
}

interface RoomRowProps {
  id: string;
  onOpen: (id: string) => void;
  onGone: (id: string) => void;
}

/** One game to go back to, and whether it is waiting for you. */
function RoomRow({ id, onOpen, onGone }: RoomRowProps) {
  const [room, setRoom] = useState<PublicRoom | null>(null);

  useEffect(() => {
    let left = false;
    void fetchRoom(id).then((result) => {
      if (left) return;
      if (result.ok) setRoom(result.data);
      else if (result.status === 404 && result.error === REFUSAL.roomNotFound) onGone(id);
    });
    return () => {
      left = true;
    };
    // Asked once, when the lobby opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  return (
    <button type="button" className="room" onClick={() => onOpen(id)}>
      <strong>{showCode(id)}</strong>
      <span>{room === null ? '' : roomStatus(room)}</span>
    </button>
  );
}

function roomStatus(room: PublicRoom): string {
  if (room.game.result !== null) return 'Finished';
  if (!room.seats.W || !room.seats.B) return 'Waiting for a friend';
  const seat = readSeat(room.id);
  const yours = seat !== null && colourFor(seat, room.gameNumber) === room.game.turn;
  return yours ? 'Your turn' : 'Their turn';
}
