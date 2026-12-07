# Chess — Two Players

A complete two-player chess game for one screen (hot-seat). Tap a piece, tap where it goes.
Built with **React 19 + TypeScript + Vite** as an installable, offline-first PWA, and wrapped
as a native Android app with Capacitor.

- **Play in the browser:** https://shushilbhusal.github.io/chess-two-players/
- **Android APK:** see the [Releases](../../releases) page, or the Actions tab (workflow artifact)

## Features

- All chess rules: legal move generation with checks and pins, castling, en passant,
  promotion (choose queen / rook / bishop / knight), checkmate and stalemate.
- Draws: 50-move rule, insufficient material, threefold repetition.
- Standard algebraic notation move list, captured-piece tracker, last-move highlight,
  undo, flip board, new game.
- Works fully offline: a service worker precaches the app, and the Android build ships the
  files inside the app so it never needs a network.
- Mobile-first layout, sized for phones and tablets first.

## Install on Android

Either:

1. Open https://shushilbhusal.github.io/chess-two-players/ in Chrome on the phone, then
   menu (⋮) → **Add to Home screen**. It runs full-screen and offline.
2. Or download `chess-android.apk` from the [Releases](../../releases) page and open it on the
   phone (allow "install unknown apps" for the browser once). It is a debug build, signed with
   the standard Android debug key.

The APK is built by the `Build Android APK` GitHub Actions workflow, so it always matches the
current source.

## Development

```bash
npm install
npm run dev      # local development
npm run build    # production build into dist/
npm run preview  # serve the production build
```

Deploying: the `Deploy to GitHub Pages` workflow builds and publishes `dist/` on every push to
`main`.

## Native build on your machine

Needs JDK 21 and the Android SDK (compileSdk 37):

```bash
npm install
npm i -D @capacitor/cli
npm i @capacitor/core @capacitor/android
npx cap add android          # generates the android/ project
npm run build && npx cap sync android
cd android && ./gradlew assembleDebug
```

The APK lands in `android/app/build/outputs/apk/debug/app-debug.apk`.

## Engine tests

`scripts/perft.mjs` runs move counts that are published and independently verified (start
position, "kiwipete", promotion-heavy and en-passant-heavy positions) and `scripts/rules.mjs`
checks mate, stalemate, every draw rule and special-move notation:

```bash
npx esbuild src/chess/engine.ts --bundle --format=esm --outfile=/tmp/engine.mjs
node scripts/perft.mjs
node scripts/rules.mjs
```

## Layout

```
src/chess/engine.ts        rules engine (pure, no dependencies)
src/App.tsx                game state and interaction
src/components/Board.tsx   board rendering
src/components/SidePanel.tsx  move list, captures, controls
src/styles.css
```
