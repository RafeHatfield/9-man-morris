/** What the app keeps on the phone: the game under way, and the settings. */

import { deserialize, isUnderWay, serialize, type Game } from './game';

const GAME_KEY = 'morris.game';
const SETTINGS_KEY = 'morris.settings';

export type Theme = 'auto' | 'light' | 'dark';

export interface Settings {
  theme: Theme;
  sounds: boolean;
  haptics: boolean;
}

export function loadGame(): Game | null {
  return deserialize(localStorage.getItem(GAME_KEY));
}

/**
 * Saves a game under way and forgets a finished one. A game with no moves yet
 * changes nothing, so opening a new game by mistake does not lose the old one.
 */
export function saveGame(game: Game): void {
  if (isUnderWay(game)) localStorage.setItem(GAME_KEY, serialize(game));
  else if (game.actions.length > 0) localStorage.removeItem(GAME_KEY);
}

export function loadSettings(): Settings {
  let saved: Partial<Record<keyof Settings, unknown>> = {};
  try {
    saved = JSON.parse(localStorage.getItem(SETTINGS_KEY) ?? '{}') ?? {};
  } catch {
    // Unreadable settings are default settings.
  }
  const { theme } = saved;
  return {
    theme: theme === 'light' || theme === 'dark' ? theme : 'auto',
    sounds: saved.sounds !== false,
    haptics: saved.haptics !== false,
  };
}

export function saveSettings(settings: Settings): void {
  localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
}
