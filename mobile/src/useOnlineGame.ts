/**
 * One online game, as this phone's player sees it. The server is the authority:
 * a tap sends an intent and whatever comes back is what is shown (GDD §7.3).
 */

import { useCallback, useEffect, useState } from 'react';
import type { PublicRoom } from '@/lib/api/types';
import type { ApiResult } from '@/lib/client/api';
import { clearSeat, colourFor, readSeat, type StoredSeat } from '@/lib/client/seat';
import { seatIsRefused } from '@/lib/client/seatRefusal';
import { SingleFlight } from '@/lib/client/singleFlight';
import { useRoom } from '@/lib/client/useRoom';
import type { GameState } from '@/lib/engine';

export type Call = (token: string, room: PublicRoom) => Promise<ApiResult<PublicRoom>>;

export function useOnlineGame(roomId: string) {
  const [seat, setSeat] = useState<StoredSeat | null>(() => readSeat(roomId));
  const [busy, setBusy] = useState(false);
  /** The second tap of a double tap is a duplicate, not a second intent. */
  const [gate] = useState(() => new SingleFlight());

  const isYourTurn = useCallback(
    (r: PublicRoom) =>
      seat !== null &&
      r.seats.W &&
      r.seats.B &&
      r.game.turn === colourFor(seat, r.gameNumber),
    [seat],
  );
  const { room, status, skewMs, adopt, refresh } = useRoom(roomId, isYourTurn);

  function send(call: Call): void {
    if (seat === null || room === null) return;
    void gate.run(async () => {
      setBusy(true);
      try {
        const result = await call(seat.token, room);
        const latest = result.ok ? result.data : result.room;
        if (latest === undefined) await refresh();
        else adopt(latest);
        if (seatIsRefused(result, seat)) {
          clearSeat(roomId);
          setSeat(null);
        }
      } finally {
        setBusy(false);
      }
    });
  }

  return {
    room,
    missing: status === 'missing',
    skewMs,
    busy,
    you: room !== null && seat !== null ? colourFor(seat, room.gameNumber) : null,
    yourTurn: room !== null && isYourTurn(room),
    previous: usePrevious(room),
    send,
  };
}

/** The position before the one on show, in the same game; null when there is none. */
function usePrevious(room: PublicRoom | null): GameState | null {
  const [seen, setSeen] = useState<{
    room: PublicRoom | null;
    previous: GameState | null;
  }>({
    room: null,
    previous: null,
  });
  if (room !== null && room.version !== seen.room?.version) {
    const sameGame = seen.room?.gameNumber === room.gameNumber;
    setSeen({ room, previous: sameGame ? (seen.room?.game ?? null) : null });
  }
  return seen.previous;
}

/** Redraws a few times a second while a turn clock is running. */
export function useNow(running: boolean): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!running) return;
    const id = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(id);
  }, [running]);
  return now;
}
