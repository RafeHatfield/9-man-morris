import { expect, test, vi } from 'vitest';
import { parseCode, showCode } from './online';
import { serverFetch } from './server';

test.each([
  ['ABCD2345', 'ABCD2345'],
  [' abcd 2345 ', 'ABCD2345'],
  ['abcd-2345', 'ABCD2345'],
  ['https://example.com/g/ABCD2345', 'ABCD2345'],
  ['Play Morris: https://example.com/g/ABCD2345?x=1', 'ABCD2345'],
  [showCode('ABCD2345'), 'ABCD2345'],
  ['ABCD234', null],
  ['ABCD0123', null], // 0 and 1 are never in a code
  ['', null],
])('the code in %j is %s', (typed, id) => {
  expect(parseCode(typed)).toBe(id);
});

test('a move reaches the server as JSON and its refusal comes back whole', async () => {
  const send = vi.fn(async () => ({ status: 409, data: { error: 'moved on' } }));
  const response = await serverFetch(send)('/api/game/ABCD2345/action', {
    method: 'POST',
    body: '{"token":"t"}',
  });
  expect(send).toHaveBeenCalledWith(
    expect.objectContaining({ method: 'POST', data: { token: 't' } }),
  );
  expect(response.status).toBe(409);
  expect(await response.json()).toEqual({ error: 'moved on' });
});

test('a server that never answers is given up on', async () => {
  const controller = new AbortController();
  const reply = serverFetch(() => new Promise(() => {}))('/api/game/ABCD2345', {
    signal: controller.signal,
  });
  controller.abort();
  await expect(reply).rejects.toThrow('timed out');
});
