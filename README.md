# Chess — Two Players

A complete two-player chess game for one screen (hot-seat). Tap a piece, tap where it goes.
Built with **React 19 + TypeScript + Vite**, shipped as an installable offline PWA and as a
native Android app (Capacitor).

- **Play / install in the browser:** https://chess-two-players-k11lvb-preview.freebuff.site
- **Android APK:** https://chess-two-players-k11lvb-preview.freebuff.site/chess-android.apk

## Features

- All chess rules: legal move generation with checks and pins, castling, en passant,
  promotion (choose queen / rook / bishop / knight), checkmate and stalemate.
- Draws: 50-move rule, insufficient material, threefold repetition.
- Standard algebraic notation move list, captured-piece tracker, last-move highlight,
  undo, flip board, new game.
- Works fully offline: a service worker precaches the web app, and the Android build ships
  the files inside the app so it never needs a network.
- Mobile-first layout, sized for phones and tablets first.

## Install on Android

**Option 1 — the APK.** Open the APK link above on the phone, download it and tap it. Allow
"install unknown apps" for your browser once. It is a debug build (standard Android debug key),
package `com.chess.twoplayers`, minSdk 26, targetSdk 37. Android 8.0 or newer.

**Option 2 — home screen install.** Open the web link above in Chrome, menu (⋮) →
**Add to Home screen**. It opens full screen and works offline.

## Development

```bash
npm install
npm run dev      # local development
npm run build    # production build into dist/
npm run preview  # serve the production build
```

`.github/workflows/deploy.yml` builds and publishes `dist/` to GitHub Pages on every push to
`main`, so the same app is also served from GitHub.

## Build the Android app yourself

Needs JDK 21 and the Android SDK:

```bash
npm install
npm i -D @capacitor/cli
npm i @capacitor/core @capacitor/android
npx cap add android          # generates the android/ project (git-ignored)
npm run build && npx cap sync android
cd android
echo "sdk.dir=$ANDROID_HOME" > local.properties
./gradlew assembleDebug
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
