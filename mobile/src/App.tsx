import { useLayoutEffect, useState } from 'react';
import { newGame, type Game } from './game';
import { GameScreen } from './GameScreen';
import { Home } from './Home';
import { LatticePattern } from './Piece';
import { loadGame, loadSettings, saveGame, saveSettings, type Settings } from './storage';

export function App() {
  /** The game on the table, or null on the home screen. */
  const [game, setGame] = useState<Game | null>(null);
  const [settings, setSettings] = useState(loadSettings);

  useTheme(settings.theme);

  // Only a move or an undo is saved. A new game with nothing played is not, so
  // opening one by mistake does not lose the game already on the phone.
  function changeGame(next: Game) {
    setGame(next);
    saveGame(next);
  }

  function changeSettings(next: Settings) {
    setSettings(next);
    saveSettings(next);
  }

  // Home always reads the save, so what Continue offers is what is on the phone.
  const saved = game === null ? loadGame() : null;

  return (
    <>
      <LatticePattern />
      {game === null ? (
        <Home
          canContinue={saved !== null}
          settings={settings}
          onSettings={changeSettings}
          onContinue={() => setGame(saved)}
          onNew={() => setGame(newGame())}
        />
      ) : (
        <GameScreen
          game={game}
          settings={settings}
          onGame={changeGame}
          onNew={() => setGame(newGame())}
          onHome={() => setGame(null)}
        />
      )}
    </>
  );
}

/**
 * Puts the light or dark table under everything, following the phone on Auto.
 * `index.html` makes the same choice once, before the first paint.
 */
function useTheme(theme: Settings['theme']) {
  useLayoutEffect(() => {
    const system = window.matchMedia('(prefers-color-scheme: dark)');
    const lay = () => {
      const dark = theme === 'dark' || (theme === 'auto' && system.matches);
      document.documentElement.dataset.theme = dark ? 'dark' : 'light';
    };
    lay();
    system.addEventListener('change', lay);
    return () => system.removeEventListener('change', lay);
  }, [theme]);
}
