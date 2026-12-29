import { describe, expect, test } from 'vitest';
import { MILL_OUT_GAME, OPENING } from '../../e2e/scripted-game';
import {
  current,
  deserialize,
  draw,
  eventBetween,
  newGame,
  play,
  serialize,
  undo,
} from './game';

const opening = OPENING.reduce(play, newGame());

describe('undo', () => {
  test('steps back out of a mill to the position before it', () => {
    const before = OPENING.slice(0, -1).reduce(play, newGame());
    expect(current(opening).pendingRemoval).toBe(true);
    expect(undo(opening)).toEqual(before);
  });

  test('gives back a captured piece and asks for the capture again', () => {
    const taken = play(opening, { type: 'remove', point: 20 });
    expect(undo(taken)).toEqual(opening);
  });
});

describe('a saved game', () => {
  test('comes back exactly, including a capture still owed', () => {
    expect(deserialize(serialize(opening))).toEqual(opening);
  });

  test('is not offered once the game is over', () => {
    const over = MILL_OUT_GAME.reduce(play, newGame());
    expect(current(over).result).toEqual({ winner: 'W', reason: 'millout' });
    expect(deserialize(serialize(over))).toBeNull();
  });

  test.each([
    null,
    '',
    'null',
    '{}',
    '[null]',
    '[{"type":"place","point":99}]',
    '[{"type":"move","from":0,"to":1}]',
  ])('that is not a legal game is ignored: %s', (raw) => {
    expect(deserialize(raw)).toBeNull();
  });
});

test('an agreed draw ends the game without a winner', () => {
  expect(current(draw(opening)).result).toEqual({
    winner: null,
    reason: 'drawagreed',
  });
});

test('each kind of move has its own sound and haptic', () => {
  const over = MILL_OUT_GAME.reduce(play, newGame());
  const heard = MILL_OUT_GAME.map((_, i) =>
    eventBetween(over.states[i], over.states[i + 1]),
  );
  expect(heard.slice(0, 11)).toEqual([
    ...Array(8).fill('place'),
    'mill',
    'take',
    'place',
  ]);
  expect(heard[MILL_OUT_GAME.findIndex((a) => a.type === 'move' && a.from === 11)]).toBe(
    'slide',
  );
  expect(heard.at(-1)).toBe('over');
});

test('a mill and its capture arriving together sound like the capture', () => {
  const taken = play(opening, { type: 'remove', point: 20 });
  const beforeMill = opening.states.at(-2);
  if (beforeMill === undefined) throw new Error('the opening is empty');
  expect(eventBetween(beforeMill, current(taken))).toBe('take');
});
