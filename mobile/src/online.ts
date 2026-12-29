/**
 * Getting into an online game, and finding it again. The seat itself is the web
 * client's (`@/lib/client/seat`); this keeps the list of rooms it belongs to,
 * which the web keeps in its address bar.
 */

import { createGame, joinRoom, type ApiResult } from '@/lib/client/api';
import { readSeat, writeSeat } from '@/lib/client/seat';
import type { JoinResponse } from '@/lib/api/types';
import { ROOM_ID_ALPHABET, ROOM_ID_LENGTH } from '@/lib/store/ids';
import { SERVER } from './server';

const ROOMS_KEY = 'morris.online';

/** The rooms this phone is playing in, newest first. */
export function loadRooms(): string[] {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(ROOMS_KEY) ?? '[]');
    return Array.isArray(saved) ? saved.filter((id) => typeof id === 'string') : [];
  } catch {
    return [];
  }
}

function rememberRoom(id: string): void {
  const others = loadRooms().filter((other) => other !== id);
  localStorage.setItem(ROOMS_KEY, JSON.stringify([id, ...others]));
}

export function forgetRoom(id: string): void {
  const others = loadRooms().filter((other) => other !== id);
  localStorage.setItem(ROOMS_KEY, JSON.stringify(others));
}

/** The room named by a code or by a whole link, or null if there is none in it. */
export function parseCode(text: string): string | null {
  const named = /\/g\/([^/?#\s]+)/.exec(text)?.[1] ?? text;
  const id = named.replace(/[\s-]/g, '').toUpperCase();
  const valid =
    id.length === ROOM_ID_LENGTH && [...id].every((c) => ROOM_ID_ALPHABET.includes(c));
  return valid ? id : null;
}

/** "ABCD EFGH": easier to read out, and what the join box accepts back. */
export function showCode(id: string): string {
  return `${id.slice(0, 4)} ${id.slice(4)}`;
}

/** Opens in any browser, so a friend without the app can still play. */
export function gameLink(id: string): string {
  return `${SERVER}/g/${id}`;
}

export type Entry = { ok: true; id: string } | { ok: false; why: string };

const UNREACHABLE =
  'The game server can’t be reached. Check your connection and try again.';

export async function startOnline(timerMs: number | null): Promise<Entry> {
  const created = await createGame(timerMs);
  if (!created.ok) return { ok: false, why: UNREACHABLE };
  return takeSeat(created.data.roomId, created.data);
}

export async function joinOnline(text: string): Promise<Entry> {
  const id = parseCode(text);
  if (id === null) return { ok: false, why: 'A code is eight letters and numbers.' };
  // Already ours: a second join would find both seats taken, one of them by us.
  if (readSeat(id) !== null) {
    rememberRoom(id);
    return { ok: true, id };
  }
  const joined = await joinRoom(id);
  return joined.ok ? takeSeat(id, joined.data) : { ok: false, why: refusal(joined) };
}

function takeSeat(id: string, { token, colour, room }: JoinResponse): Entry {
  writeSeat(id, { token, colour, gameNumber: room.gameNumber });
  rememberRoom(id);
  return { ok: true, id };
}

function refusal(result: ApiResult<JoinResponse> & { ok: false }): string {
  if (result.status === 404) return 'There is no game with that code.';
  if (result.room?.seats.B) return 'That game already has two players.';
  return UNREACHABLE;
}
