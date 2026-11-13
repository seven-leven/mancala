# Clincher: a bot to beat Minimax for less (unfinished)

A handover. On 12–13 November 2026 a Claude Fable agent was asked to build a bot that beats Minimax, the Expert, with no
more compute. It proved that can't be done in the rating harness's own openings, found where it can, and prototyped a
candidate, **Clincher**. It stopped before finishing: nothing is in the code yet. This page is everything needed to pick
it up. When it's done, its result goes in [lab/LOG.md](../LOG.md) and this folder goes.

## What's proved

**No bot can beat Minimax (depth 6) from the rating harness's openings.**

- **Forced at move one.** Minimax proves a forced win or loss at the first move in 94.3% of `random-moves` openings
  (every one enumerated, weighted by probability) and about 99.2% of `symmetric` ones (2000 sampled). The standard board
  is forced too.
- **The ceiling, by best-response search.** For each opening, every line of ours was searched against Minimax's replies,
  which are deterministic, so this is the best any play at all can get against it.
  - `random-moves`: exactly one point a pair in every opening. The ceiling is **exactly 50%**, perfect play included.
  - `symmetric`: only 2 of 2000 openings allow more than one point (+0.5 and +1), so the ceiling is about 50.04%.
- **Deeper search agrees.** Minimax at depths 8, 10 and 12 split every `random-moves` pair. The openings that aren't
  forced at move one are still mover wins with best play (deep search and [the solver](../solve/solver.ts) agree).
- **Weaker bots can lose there.** On the 16 symmetric openings that aren't forced at move one, Learned DFS lost 10 pairs
  and Minimax at depth 4 lost 4.

## Where there's room

Mid-game positions where Minimax sees no forced result: the speed harness's recipe (Greedy, with a third of moves
random, cut after 0 to 40 moves), kept where Minimax finds nothing forced. 300 matched pairs against Minimax at depth 6:

| Bot                         |   Score | Pairs won 2–0 / lost 0–2 | Cost              |
| --------------------------- | ------: | -----------------------: | ----------------- |
| Minimax, depth 10           |   56.9% |                   24 / 0 | about 5× the time |
| Minimax, depth 4            |  41.75% |                   0 / 36 | less              |
| A search with 8× the budget | ~56.75% |              not counted | the practical top |

## Where Minimax's time goes

On `npm run speed`'s 300 positions, Minimax searches 25,042 positions a move.

- **68% of it is in positions it has already won,** working out the biggest winning margin.
- **Stopping at the first forced win** cuts that to 8,156 a move (3.1× fewer), finding the same 220 forced results.
- **Depth isn't the cost; free-turn chains are.** Depth 4 still searches 18,261 a move. A few positions dominate: median
  1.5 ms, the worst over 200 ms.

## The candidate: Clincher

Two options on the existing Minimax search ([the edit, as a patch](minimax-wip.patch)):

- **`winIsEnough`:** stop at the first forced win instead of looking for the biggest.
- **`nodes`:** after the guaranteed depth 6, keep deepening until 40,000 positions are searched. It's a count, not a
  clock, so its rated strength is the same on every machine. A deeper pass the count cuts short is dropped.

Prototype results against Minimax at depth 6. These come from scratch scripts with seeds different from the harness's,
so a harness run will be a clean test.

| Openings                                | Pairs | Result                    | ms a move (it / Minimax) |
| --------------------------------------- | ----: | ------------------------- | -----------------------: |
| Mid-game, no forced result              |   300 | 55.7%: 20 won 2–0, 0 lost |              3.99 / 4.12 |
| `random-moves` (budget 100,000)         |   400 | all split, 50%            |                2.4 / 8.6 |
| The 16 non-forced `symmetric` (100,000) |    16 | 17 of 32 points           |              17.6 / 22.7 |

- On the speed positions it searches about 10,400 positions a move, against Minimax's 25,042.
- The 40,000 setting hasn't been run on `random-moves` or `symmetric`; those rows used 100,000.
- **A known cost:** it no longer maximises a winning margin, so its perfect-move rate against the solver (`npm run
  accuracy`) will probably come out below Minimax's 84%. Not measured yet.

**So far:** on prototype evidence, it beats Minimax from mid-game positions at equal time, and ties it, at the 50%
ceiling, in the harness's own openings for about a quarter of the time. None of it is confirmed with the registered bot
or the real harness.

## Ruled out, measured

- **Search refinements** (principal-variation search, the remembered move tried before the others, win cut-offs that
  ignore depth): together 1–12% fewer positions.
- **A separate win-proof pass:** 23× cheaper on won positions, but on open ones a failed proof costs as much as the full
  search.
- **Another evaluation weight, or a free-turn limit of 6 or 24:** no change in score at a fixed budget.
- **A plain position budget in place of depth 6:** 55% on the mid-game set, but 44.5% from `random-moves` and about 41%
  from `symmetric`, because heavy opening positions then miss wins depth 6 finds. Hence the guaranteed depth 6 first.
- **An opening book:** pointless with a 50% ceiling.

## What's saved

- **[minimax-wip.patch](minimax-wip.patch):** the uncommitted edit to `src/bots/search/minimax.ts` adding `nodes` and
  `winIsEnough`. It hasn't been type-checked, and the same-moves check hasn't been run on it.
- **`data/clincher/`** (git-ignored, on this machine only):
  - `ceiling.ts`: the best-response proof of the 50% ceiling.
  - `cands.ts`: the prototype searches.
  - `exp.ts`: the matched-pair runner.
  - `gen-contested.ts` and `contested.json`: the mid-game set.
- **The agent's worktree,** still on disk: `.claude/worktrees/agent-ac39e422dbeb11c15`, branch
  `worktree-agent-ac39e422dbeb11c15`. It holds the same uncommitted edit; delete it once the patch is applied.

## To finish

1. **Apply the patch** (`git apply lab/clincher/minimax-wip.patch`) and record a baseline first: `npm run speed --
   --record` on the unchanged code, then `npm run speed` after, so all 27 existing bots are proved to play the same
   moves.
2. **The bot:** `MinimaxBot` takes the two options. Register **Clincher** in DORMANT, `status: "candidate"`, with a
   `why`, `decides: "search"`, `judges: "rules"`: `new MinimaxBot({ depth: 6, nodes: 40_000, winIsEnough: true })` in
   "rate" mode.
3. **Decide first: a `mid-game` opening kind in the rating harness** (`harness/rate/openings.ts`), unfiltered so it
   doesn't depend on Minimax; about a quarter of its pairs are contested. It's the only way the harness can show the
   difference; without it, the result can only come from scratch scripts. If added, it needs tests and a line in
   docs/RATING.md.
4. **Measure:**
   - `npm run rate -- 200 --bots random,minimax,clincher --workers 4` under `random-moves`, `symmetric` and `mid-game`
     (if added). Keep each run under about 10 minutes.
   - `npm run eval -- clincher` for its report card.
   - `npm run accuracy` for the perfect-move rate.
5. **Finish:** tests to 100% coverage; `npm run check`, `lint` and `fmt:check`; a lab/LOG.md entry (question, setup,
   result, decision); delete this folder and the worktree; commit on `dev`.
