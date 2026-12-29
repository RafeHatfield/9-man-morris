# Morris for iPhone

Play a friend online, or two players on one phone. The rules are the web game's
own engine (`../src/lib/engine`), imported rather than copied; the look is
Dwindle's. Online games go through the web game's server, so a friend without the
app can play in a browser.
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
| `npm run dev` | The app in a browser, for quick changes. Online play uses the web game on port 3000: run `npm run dev` in the folder above too |
| `npm test` | Unit tests: undo, saving, sounds, game codes, the server connection |
| `npm run typecheck` | TypeScript. Needs `npm install` in the folder above first, as do the next tests |
| `npm run test:e2e` | Whole games at four iPhone sizes, online ones on two phones through a real web game; leaves pictures in `screenshots/` |
| `npm run ios:sync` | Builds and copies the page into the Xcode project |

## Where things are

| Path | What lives there |
|---|---|
| `src/game.ts` | A game on this phone: the engine's states, undo, saving |
| `src/Board.tsx`, `src/Piece.tsx` | The board and the pieces |
| `src/server.ts` | The address of the web game's server, and how the app reaches it |
| `src/online.ts`, `src/Lobby.tsx` | Starting, joining and finding online games |
| `src/OnlineScreen.tsx`, `src/useOnlineGame.ts` | Playing one |
| `src/feedback.ts` | Sounds (made in code, no files) and haptics |
| `src/styles.css` | Dwindle's palette, light and dark |
| `ios/` | The Xcode project |
