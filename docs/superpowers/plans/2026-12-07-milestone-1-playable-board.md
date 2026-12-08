# Milestone 1: Playable Board Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans. Steps use checkbox syntax.

**Goal:** A good-looking, playable Slitherlink on a phone, installable and live on GitHub Pages.

**Architecture:** Pure TypeScript engine in `src/engine/` (no DOM, no React). React UI in `src/ui/`. Board drawn in SVG, with pan/zoom as a transform on one group.

**Tech Stack:** TypeScript (strict), React, Vite, Vitest, vite-plugin-pwa, GitHub Actions to Pages.

**Spec:** `docs/superpowers/specs/2026-12-07-fences-design.md`

## Global Constraints
- Client only. Vite `base: '/fences/'`.
- Tap cycles empty -> line -> x -> empty. No long-press behavior.
- A drag or pinch never places a mark.
- Phone first (iPhone Safari, safe areas), also tablet and desktop. Light and dark.
- All progress saved on device, per puzzle.
- No checkpoints, hints, generator or timer in this milestone, and no dead buttons for them.

## Review Focus
- A second finger landing mid-tap: no mark.
- Corrupt or outdated saved data: start fresh, never a blank screen.
- Numbers satisfied but two separate loops (or a stray segment): not a win.
- Rotating the phone or resizing: board stays on screen.
- New move after undo: redo history is cleared.

## Task 1: Engine
**Files:** `src/engine/{board,puzzle,rules,history}.ts` and `*.test.ts`
**Produces:**
- `type Mark = 0 | 1 | 2` (empty, line, x)
- `interface Puzzle { id: string; width: number; height: number; clues: (number|null)[] }` row-major
- `edgeCount(w,h)`, `edgeIndex(w,h,dir:'h'|'v',x,y)`, `cellEdges(w,h,x,y): number[]`, `dotEdges(w,h,x,y): number[]`
- `cycleMark(m: Mark): Mark`
- `isSolved(p: Puzzle, marks: Mark[]): boolean` (all clues met, lines form exactly one closed loop)
- `History` with `apply(marks, edge)`, `undo`, `redo`, immutable
- 5 fixed puzzles (5x5, 7x7, 10x10, 15x15, 25x25), each verified by a test to have exactly one solution using a small backtracking `countSolutions(p, limit)` in `src/engine/solve.ts`. Generate them with a script; do not hand-type clues.

- [x] Failing tests (including two loops => not solved, redo cleared, uniqueness), implement, pass, commit.

## Task 2: Board and game screen
**Files:** `src/ui/*`, `src/App.tsx`, `src/storage.ts` and test
- [x] SVG board: dots, clues, lines, x marks; each edge's hit area is the diamond between its two dots and adjacent cell centers.
- [x] Pinch/drag on touch, wheel/trackpad and drag on desktop, fit button, zoom limits; movement over 8px or a second pointer cancels the tap.
- [x] Overview map when the board exceeds the viewport.
- [x] Puzzle list showing in-progress and solved; undo, redo, restart (undoable); win state.
- [x] `storage.ts`: versioned localStorage per puzzle (marks, history); test that bad data yields a fresh state.
- [x] Commit.

## Task 3: Install and deploy
- [x] vite-plugin-pwa manifest and icons (including apple-touch-icon).
- [x] `.github/workflows/deploy.yml`: test, build, deploy to Pages. Commit.
- [x] README: how to run, test, install on iPhone.
