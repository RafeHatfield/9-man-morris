/**
 * The web game's server, which both players of an online game talk to. The app
 * uses the web client's own `@/lib/client/api`, whose requests are relative
 * (`/api/game/…`): right for a page that server sent, but this page came with the
 * app. So on a phone those requests are given the server's address, and made by
 * iOS rather than the page, because the server only answers its own pages.
 */

import { Capacitor, CapacitorHttp, type HttpOptions } from '@capacitor/core';

/** Where the web game is deployed. */
export const SERVER = '';

type Send = (options: HttpOptions) => Promise<{ status: number; data: unknown }>;

/** `fetch`, for the two kinds of request the client makes: a read, and a JSON post. */
export function serverFetch(send: Send) {
  return async (path: string, init: RequestInit = {}): Promise<Response> => {
    const { signal } = init;
    // The client's own timeout: iOS has no way to call a request back.
    const abandoned = new Promise<never>((_, reject) => {
      signal?.addEventListener('abort', () => reject(new Error('timed out')));
    });
    const reply = send({
      url: SERVER + path,
      method: init.method ?? 'GET',
      headers: { 'content-type': 'application/json' },
      ...(typeof init.body === 'string' ? { data: JSON.parse(init.body) } : {}),
    });
    const { status, data } = await Promise.race([reply, abandoned]);
    // iOS has already parsed JSON. Anything else is text, and not from this game.
    const body = typeof data === 'string' ? data : JSON.stringify(data);
    return new Response(body, { status });
  };
}

export function connectToServer(): void {
  if (!Capacitor.isNativePlatform()) return;
  const pageFetch = window.fetch.bind(window);
  const fromServer = serverFetch(CapacitorHttp.request);
  window.fetch = (input, init) =>
    typeof input === 'string' && input.startsWith('/api/')
      ? fromServer(input, init)
      : pageFetch(input, init);
}
