# Fences

A Slitherlink (Fences) puzzle game, built as a client-only React and TypeScript web app.
Draw a single closed loop along the dotted grid; each number says how many of its four sides the loop uses.

Live at https://trcoop.github.io/fences/ once Pages is enabled (Settings > Pages > Source: GitHub Actions).

## Playing

- Tap an edge to cycle it: line, then x, then empty.
- Drag to move the board, or scroll/swipe; pinch, Cmd/Ctrl+scroll or the + and - buttons zoom. A drag or pinch never places a mark.
- Undo, redo, fit and restart are in the toolbar; restart can be undone. On a computer: Cmd/Ctrl+Z, Shift+Cmd/Ctrl+Z, + and - to zoom, F or 0 to fit, Esc to go back.
- Progress is saved on the device, per puzzle.

## Develop

Requires Node 22 or newer.

```sh
npm install
npm run dev        # http://localhost:5173/fences/
npm test           # engine, storage and view tests (Vitest)
npm run typecheck
npm run build      # type check + production build into dist/
npm run preview    # serve the production build
```

The fixed puzzles in `src/engine/puzzles.ts` are generated, not hand-typed: `npm run gen:puzzles`
(see `scripts/generate-puzzles.ts`). Tests check each has exactly one solution.

Layout: `src/engine/` is plain TypeScript with no DOM or React (board geometry, rules, history, solver);
`src/ui/` is the React UI, drawing the board in SVG; `src/storage.ts` keeps versioned saves in localStorage.

## Deploy

Every push to `main` runs `.github/workflows/deploy.yml`: test, build, publish `dist/` to GitHub Pages.

## Install on iPhone

1. Open the site in Safari.
2. Tap the Share button, then **Add to Home Screen**.
3. Launch Fences from the home screen; it runs full screen and works offline after the first visit.
