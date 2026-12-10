# Fences: design

## Intent
A Slitherlink game for the owner to play, mostly on a phone. The old app they liked now crashes; its replacement stops at 12x12, needs a long-press to place an x, and has no way to lock a state. Success: pleasant to play daily, large boards work, and hints teach.

## Goals
- Standard rules on a square grid. Every puzzle has exactly one solution.
- Tap an edge to cycle line -> x -> empty.
- Generate unlimited puzzles, any size from 5x5 to 50x50 (rectangles allowed) at any difficulty.
- A built-in set of puzzles across sizes and difficulties.
- Checkpoints plus undo/redo.
- Hints that explain the rule used, on the player's own board.
- Timer, best times, resume where you left off.
- Several puzzles can be in progress at once, each keeping its own marks, checkpoints, undo history and timer (builder's call, owner to confirm).
- Modern, polished design that works on phone, tablet and computer.

## Non-goals
Server, accounts, sync, app store release, non-square grids.

## Anti-goals
Long-press to mark an x; fiddly or mistaken taps; a frozen screen while generating; a hint that only reveals an answer; a puzzle that needs deep guessing; lost progress.

## Constraints
- TypeScript, React, Vite. Client only. Installable offline PWA.
- Public repo github.com/trcoop/fences, hosted on GitHub Pages (under /fences/).
- Main target is iPhone Safari (assumed, owner to confirm); also tablet and desktop browsers.
- No paid developer license. Porting should stay possible (Capacitor), but is not designed for beyond keeping the engine separate.

## Approaches (engine)
1. Human-style rule solver, plus a complete search solver to verify uniqueness (picked). One rule set drives difficulty and hints. More work to write the rules.
2. Search or SAT solver only. Quick to build, but cannot explain hints or grade difficulty.
3. Ship only pre-generated puzzles. Simple, but no unlimited generation.
The builder may drop the separate search solver if the rule solver alone proves uniqueness (a puzzle it fully solves is unique, provided every rule is sound).

## Design
**Engine** (plain TypeScript, no DOM or React): board model, rules, solver, generator, grader. Generation runs in a Web Worker with progress and cancel.

**Generator:** make a random single loop, derive all clues, remove clues while the puzzle stays solvable using only the rules allowed at that difficulty. The loop is made as in Simon Tatham's Loopy (src/engine/loop.ts): every cell starts undecided, one cell is inside and the board's surroundings are outside; both sides grow together, a random side each step taking the undecided cell that touches it least, and a cell may join a side only if walking round its 8 neighbours that side's cells form one run, so the inside stays one hole-free piece, the outside stays joined and nothing meets only at a corner. Then any cell touching the other side along just one edge moves over (tendrils into clumps, repeated until none), and a last pass moves about 1 in 10 movable cells at random, leaning toward the outside while the inside holds over half the board (inside ends near 50%). The loop passes near almost every cell: about 3-4% of cells are 0. No empty areas (src/engine/emptiness.ts): no side-joined group of cells the loop never touches (0s with every clue given) is larger than 3 (bigger ones are cut into by moving the nearest movable cell; a loop still over is drawn again), and no 3x3 window holds more than 5 cells that are blank or 0, so every 3x3 patch keeps at least 4 clues of 1-3. Built-in puzzles that break these limits are made again; the replaced ones keep any progress in Your puzzles. `npx tsx scripts/quality.ts` measures how open generated and built-in boards are.

**Difficulty:** defined by what the solver needs to know. A "50/50" is a short look-ahead: assume one mark, follow the rules until something breaks. Always take the shortest available; no nested guessing; no long chains at any level.
- Beginner: the path can be followed with single-cell and single-dot rules.
- Easy: adds intuitive patterns (adjacent and diagonal 3s, corners).
- Medium: adds a line through a 2, early-loop avoidance, even ends and inside/outside. No 50/50s. Even ends: loose line ends in a small walled-off section pair up, so an odd count forces its one way out and an even count crosses it. It decides nothing inside/outside cannot, but is easier to see, so hints prefer it; grading ignores it.
- Hard: adds chaining, plus a few short 50/50s. A generated Hard puzzle needs a few chains, more on bigger boards.
- Expert: more and longer 50/50s, spread across regions that rules then join up.

**Chaining:** whether a corner (the two edges on one side of a dot) holds exactly one line is the same across the dot, and flips across a 1 or 3. The rule follows this by the shortest path from a known corner, through at least two numbers (shorter steps are left to 50/50s), and also knows two diagonal 3s with only 2s between. Hints draw the path.

**Saved data:** the old four levels are renamed once on the device (src/migrate.ts); puzzle ids and marks are unchanged.
**Keeping progress:** a save is written on every move. If storage is nearly full it keeps the board with less undo history (5000, 1000, 200, 50, then none), after first freeing safe space: the undo history of solved puzzles and saves of boards never started (never started or solved progress, checkpoints, locks or backups). If nothing can be written, the game subtitle says "Not saved: storage is full" instead of failing silently. A save that can't be read in full is copied to `fences:v1:backup:<id>` before anything saves over it, and its marks (with checkpoints and lock where they read) are kept; only the history is dropped. A board that doesn't fit the puzzle is never saved under its id. Settings shows how much is saved on the device (browsers allow about 5 MB per site) with Free up space.
Look-ahead length limits and counts are constants, to be tuned from the owner's play.

**Generation time:** up to about 1 minute is acceptable for the largest sizes, with a progress dialog and cancel. The built-in set includes large puzzles so they can be played without waiting.

**Hints:** if the board contains a wrong mark, point that out first. Otherwise reveal in steps: where to look; the rule's name and explanation with the cells and edges highlighted; then apply the move. Each rule also has a small illustrated example.

**Checkpoints:** save the current state at any time (Checkpoint, in the toolbar's context line); checkpoints stack. While one is open, Revert and Keep sit beside it in that level's color. Marks made after one are drawn in that level's color. Return to a checkpoint in one tap (discarding later marks), or keep the attempt. Returning is itself undoable. Separate piece colors pause while a checkpoint is open, so the two color schemes never mix. Restart asks for confirmation first (not when the board is already empty) and clears all marks and checkpoints in one step; undo brings both back.

**Check and lock:** Check says only "All correct" or "Something's wrong", never which marks. Lock and Unlock are separate from Check and always available: locked lines and x's look unchanged but cannot be changed by taps, hints, undo or checkpoint revert. "Back to lock" appears when the board has moved on from the lock and clears everything unlocked (undoable). Restart also removes the lock (undoing it brings it back).

**Limits (src/allowance.ts):** Beginner is unlimited. Elsewhere, hints by board area: up to 7x7: 3, 10x10: 4, 15x15: 5, 25x25: 7, larger: 10. A hint is one request; stepping through it, re-opening it unchanged, and "no safe step" cost nothing. Correct checks are free; 3 wrong ones are allowed. Saved per puzzle; Restart restores them. Top-ups (a later purchase) have a field. Lessons are unaffected.

**Toolbar:** one bar under the board with two fixed-height lines. The context line holds what fits the moment: Checkpoint (with Revert and Keep while one is open), Lock or Unlock (any time, no change in how marks look; locked lines and x's can't be changed), Back to lock when the board has moved on, or a check result with its one follow-up; Fit (and +/- with a mouse, on windows wider than 480px) sit at its end. When the line is full, secondary pills show only their icon (Checkpoint and the lock beside Back to lock; the lock while a checkpoint is open), and if it still doesn't fit (a very narrow screen) every pill drops its words; nothing ever runs under the view buttons. The main line holds Restart, Hint, Check (with remaining counts), then Undo and Redo on the right, under the thumb. Nothing opens over the puzzle and nothing needs closing: a check result stays until the board changes. On short landscape screens the two lines sit side by side, icons only.

**Shading:** a toggle beside Fit switches taps from edges to cells; a tap cycles a cell inside (soft green) -> outside (soft sand) -> clear, drawn under clues and lines. Hold then drag paints: a quick tap cycles and a quick one-finger drag pans, as in line mode; a press held still for 300 ms (HOLD_MS) cycles the held cell, rings it in the colour it now paints and gives a light haptic where the device allows (src/ui/haptics.ts: Vibration API, else the iOS 18+ hidden switch tick; best effort, the ring is the real cue), and the drag that follows gives every cell it crosses (interpolated between pointer samples, src/engine/cellLine.ts) that same shade, clear included (src/engine/shadeStroke.ts). A second finger calls the stroke off and pinches/pans. A pure thinking aid: never read by checks, solved detection, locks, hints or allowances, and nothing is shaded automatically. Kept out of the line/checkpoint/lock history; shading has its own undo/redo (src/engine/shadeHistory.ts): one step per tap, per drag stroke (the whole patch) or per Clear shading, a new step drops the redo steps, at most 200 steps kept. While shading is on, the toolbar's Undo/Redo and Ctrl/Cmd+Z, Shift+Z or Y act on shading steps and their enabled state follows the shading history; while it is off they act on lines. Saved per puzzle beside its progress with its history, compactly as changed cells with from/to shades (src/shadeStore.ts; older saves without history and damaged history load as no history); Restart clears shading and its history and undoing the Restart does not bring them back. Checkpoints include shading: setting one also snapshots the shading and its undo/redo stacks (src/engine/shadeCheckpoints.ts, a stack beside the line checkpoints, one snapshot per open level); Revert restores that level's shading and shading history exactly, Keep drops the snapshot and leaves the shading. Shading stays out of line undo: if line Undo/Redo or anything else changes the number of open checkpoints, the snapshot stack is trimmed or filled with the current shading to match, so the two never disagree. Snapshots are saved in the same shading entry (after the history, "|"-separated) and reload with it; Restart clears them. Fades away once solved. While shading is on, the context line is the shading line: a short how-to, or Clear shading once anything is shaded (Undo brings a clear back). Key: S.

**Daily:** one puzzle per level each day, by the device's local date: 7x7 for Beginner to Medium, 10x10 for Hard and Expert. Made on the device in the generate worker, in the background, from a seed hashed from date and level (src/engine/daily.ts), so everyone gets the same puzzles and reopening keeps progress. Shown as a Daily group above the player's puzzles, with solved marks; cards still being made say so. When the date changes (checked on the list and when the app comes back into view, never inside a game) the old day's untouched puzzles are dropped and played ones move to the past list (src/dailyStore.ts).

**Daily calendar:** a Calendar card under today's dailies opens a sheet with a month grid (week starts by locale; previous and next month; nothing before the launch date, 1 Dec 2026, or after today). A day with all five solved is filled green, some solved shows a green dot, today is ringed. Tapping a day lists its five levels with solved marks; choosing one opens it, made on the device from the same date+level seed as on that day, so everyone gets the same puzzle. Past dailies that were started or solved are kept with their progress (src/dailyStore.ts `fences:v1:daily-past`): started ones always, solved ones up to the latest 60, with older solved ones dropped (their stats stay). Unstarted past days cost nothing: they are made again from the seed. A past daily's title carries its date. After solving a daily, Next goes to the next unsolved level of the same day, then to the first unsolved level of the following days up to today (src/dailyDays.ts `nextDaily`), or says all caught up. Leaving a daily returns to its day: the calendar reopens on an earlier day's levels, today's keeps the Daily group in view (remembered for the session, src/ui/daily/dailyReturn.ts).

**Stats:** a Stats sheet from the list header (beside Best times): puzzles solved by level, how many without a hint, the current and best daily streak (days in a row the app was opened; src/stats.ts `recordVisit` runs at start, so opening the app is all it takes and today is always counted) and total time on fully timed solves. Recorded once per puzzle id when it is solved (src/stats.ts), so restarts don't double count. On first run it counts puzzles already solved on the device from their saves; those saves can't tell a hint from a Check, so any help counts as a hint, and dailies from before the update are gone, so streaks start from now. Damaged stats read as zero.

**Streak note:** the first time the list shows each local day, a short dismissible note sits at the top of the list (never in a game, never over the board): a welcome the first time, a fresh-start line after a break, otherwise the streak length (own lines at 2, 3, 7, 14, 30, 50, 100 and 365 days). No guilt. The date it showed is stored (`fences:v1:streak-seen`), so it shows once a day (src/streakNote.ts).

**Sharing:** a Share button in the game header (beside Settings) opens the system share sheet with a code and a link, or copies both where there is no share sheet, showing a tick. The code is `<w>x<h><level><body><check>` (src/engine/share.ts): two cells per capital letter A–Y, a level letter, and a two-character checksum, so a 7x7 is about 30 characters; the link is `#/s/<code>` on the app's own address. Opening a link, or pasting a code or link into "Open a shared puzzle" at the end of the list, opens the player's own copy if they already have that board; otherwise the puzzle joins their puzzles with fresh progress, under an id made from its content so the same link never adds it twice. Bad codes get a plain message. Uniqueness is checked when cheap (src/engine/unique.ts): if the rule solver finishes it, it is unique; otherwise a search of up to 50,000 nodes rejects puzzles with no or several solutions, and lets through ones it can't decide in time.

**Board:** SVG or canvas, builder's call, judged by smoothness at 50x50 on a phone. Large tap targets around edges. Pinch and drag on touch; wheel/trackpad and drag on computer. A drag never places a mark.

**Tutorial:** one short lesson per level, on tiny boards where the player makes the move, with Skip on every step and plain, child-friendly wording. The Beginner lesson opens on a first visit (remembered on the device) and teaches the goal, the line/x/empty cycle, why x's help (an x forcing a line), every Beginner rule, zoom and the helpers. Easy, Medium and Hard teach their new rules (Hard: chaining and the 50/50); Expert is a single note on longer 50/50s. A level's lesson unlocks when all built-in puzzles of the previous level are solved, and never re-locks; it opens by itself once, the first time a puzzle of that level is opened while unlocked. Opening a locked level shows a dismissible note once, above the board; play is never blocked. The rule guide lists unlocked levels' rules, a teaser for the next, and replays unlocked lessons ("How to play" replays Beginner). Hints explain any rule, with its example, locked or not.

**Aids (settings):** separate colors for separate line pieces (8 colors, nearby pieces kept apart, a piece keeps its color where it can), auto-cross finished clues and dots (undone together with the move that caused it; removing a line takes back its untouched crosses), highlight finished or broken clues, highlight impossible states (on by default: judged only from the player's own marks, never the solution; a clue with too many lines or too many crosses, a dot with three lines or a dead-end line, a closed loop that can't be the answer; shown with a dashed ring or trace after about 1s, cleared at once when fixed), dim finished clues (on by default: a clue with exactly its number of lines dims after the same delay and returns at once when it no longer has; a broken clue is never dimmed).

**Hints:** never name a mistake (that is Check); they offer only moves that agree with the solution, and treat bridges and sealed-off areas as already crossed. The board moves only when a hint is asked for or stepped through.

**Other:** timer pauses when hidden; best times per size and difficulty, with hint use noted; light and dark; all state saved on the device.

## Milestones (stop after each for the owner to check usage)
1. Playable board: tap cycle, zoom/pan, undo/redo, win detection, a few fixed puzzles, installable to the home screen, deployed to Pages.
2. Engine: solver, generator, difficulty, new-puzzle screen, built-in set.
3. Checkpoints, aids and the first-visit tutorial.
4. Teaching hints.
5. Timer, stats, full offline support, visual polish.
Design quality applies from milestone 1.

## Left to the builder
Visual design, libraries, code layout, storage format, size of the built-in set. 
