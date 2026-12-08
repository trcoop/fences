# Milestone 2: Generator and difficulty

**Spec:** `docs/superpowers/specs/2026-12-07-fences-design.md` (read Difficulty and Generation time). Follow `CLAUDE.md`.

## Interfaces
- `type Difficulty = 'beginner'|'medium'|'hard'|'expert'`
- `src/engine/rules/`: one module per rule; each returns a deduction `{ruleId, edges: {edge, mark}[], cells: number[]}` (milestone 4 hints reuse this).
- `grade(puzzle): {difficulty, rulesUsed, lookaheads: number[]} | null` (null if not solvable by allowed logic)
- `generate({width, height, difficulty, seed, onProgress}): Puzzle`

## Tasks
- [ ] Rules and human-style solver, test-first. Every rule tested for soundness against the search solver on random small boards.
- [ ] Generator: random single loop (varied, not blobby), clue removal within the level. Seeded and deterministic. Result must grade at the requested level, not below. Sizes 5 to 50 per side.
- [ ] Benchmark script across sizes and levels; target 50x50 under 60s at every level (measure in Node, assume a phone is about 2-3x slower). Report real numbers; do not silently weaken a level.
- [ ] Web Worker, new-puzzle screen (size, difficulty), progress dialog with cancel and error state.
- [ ] Persist generated puzzles with their progress; allow deleting them; existing saved progress must not break the app.
- [ ] Replace the five fixed puzzles with a generated, graded built-in set across sizes and levels, including large ones.

## Review Focus
- Cancel then generate again: no stale result appears.
- Closing the app mid-generation: no broken entry.
- Storage full: playing continues.
- Out-of-range or rectangular sizes behave.
- Every offered size/level combination actually produces a puzzle (small boards may not support Expert; then say so in the UI).
