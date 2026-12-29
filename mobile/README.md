# Morris for iPhone

Two players, one phone, no internet. The rules are the web game's own engine
(`../src/lib/engine`), imported rather than copied; the look is Dwindle's.
[Capacitor](https://capacitorjs.com) wraps the page as an iPhone app.

## Put it on your phone

You need a Mac with Xcode 27 and Node 24 or newer.

1. In this folder, run `npm install`, then `npm run ios`. Xcode opens.
2. Plug in the phone and choose it at the top of the Xcode window.
3. Select **App** in the sidebar, open **Signing & Capabilities**, and pick your team.
4. Press **Run** (⌘R). The phone may ask you to turn on Developer Mode the first time.

After changing any code, run `npm run ios` again before pressing Run.

## Commands

| Command | What it does |
|---|---|
| `npm run dev` | The app in a browser, for quick changes |
| `npm test` | Unit tests: undo, saving, sounds |
| `npm run test:e2e` | Whole games at three iPhone sizes; leaves pictures in `screenshots/` |
| `npm run ios:sync` | Builds and copies the page into the Xcode project |

## Where things are

| Path | What lives there |
|---|---|
| `src/game.ts` | A game on this phone: the engine's states, undo, saving |
| `src/Board.tsx`, `src/Piece.tsx` | The board and the pieces |
| `src/feedback.ts` | Sounds (made in code, no files) and haptics |
| `src/styles.css` | Dwindle's palette, light and dark |
| `ios/` | The Xcode project |
