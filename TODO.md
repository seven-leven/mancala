# To do

What's next, in order, and what was decided. Each version below is a release and a
[GitHub milestone](https://github.com/seven-leven/mancala/milestones), with an issue per item; work them top to bottom.
Done items stay ticked for a release or two, then go.

A review of the whole repository (November 2026), grouped by when to act on it, is in [REVIEW.md](REVIEW.md).

## Roadmap

| Milestone                                                                          | Goal                                                | Done when                                                      |
| ---------------------------------------------------------------------------------- | --------------------------------------------------- | -------------------------------------------------------------- |
| **[v2.2 · Fairer ratings](https://github.com/seven-leven/mancala/milestone/1)**    | Ratings that measure play, not the first-move edge  | The tournament plays matched pairs and can pause and resume    |
| **[v2.3 · Bots in the gap](https://github.com/seven-leven/mancala/milestone/2)**   | Fill the two widest gaps that matter with real bots | A bot near 1580 and one near 850; no gap over 175 Elo          |
| **[v2.4 · A stronger Expert](https://github.com/seven-leven/mancala/milestone/3)** | A better evaluation and search at the top           | New Minimax beats v2.3's Minimax in an SPRT over matched pairs |
| **v2.5 · Faster**                                                                  | Tournaments and searches that cost less time        | A 60-game rating run of every bot in BOTS runs under 3 minutes |
| **Research** (no release)                                                          | Questions about the game itself                     | Each answer is written up in the README or on the folio        |
| **Parked**                                                                         | Ideas that don't pay for themselves yet             | Revisit only when the trigger listed next to them happens      |

Why this order: v2.3 and v2.4 both need ratings you can trust to tell whether a change helped, so the tournament comes
first. v2.3's bots are built from the evaluation pieces v2.4 then tunes.

## [v2.2 · Fairer ratings](https://github.com/seven-leven/mancala/milestone/1)

Before v2.2 the tournament played a round robin where every game had its own opening (two random moves), so a lucky
opening counted for whoever had it. It now plays matched pairs.

- [x] [#18](https://github.com/seven-leven/mancala/issues/18) **Reorganise, move only.** Bots split into
      `src/bots/players/` and `src/bots/search/` (`bots.ts` stays the one entry point), and the tournament into
      `harness/rate/` (`main.ts`, `elo.ts`). The tournament prints exactly what it did before.
- [x] [#2](https://github.com/seven-leven/mancala/issues/2) **Matched pairs.** Play each opening twice, the bots
      swapping sides on the second game; score the pair, not the game. A board that simply favours the first player then
      comes out 1–1.
- [x] [#3](https://github.com/seven-leven/mancala/issues/3) **Symmetric random starts** as a second opening mode: 49
      seeds a side, 3–10 per pit, the same on both sides, stores empty. Needs a way to start `newGame()` from a given
      layout (the rules stay in `src/game/engine.ts`). Test that both sides always hold the same seeds. Mirrored by
      seat: Player 1's pit i matches Player 2's pit 13 − i.
- [x] [#4](https://github.com/seven-leven/mancala/issues/4) `--openings random-moves|symmetric|standard` on the
      tournament (keep the two random moves as the default until the symmetric mode is proven).
- [x] [#5](https://github.com/seven-leven/mancala/issues/5) `--time 10m` / `--games N` budgets, and a checkpoint file
      (git-ignored) saved after every round of pairs, so a long run can stop and resume without losing games. `--resume`
      replays exactly what a straight run would.
- [x] [#6](https://github.com/seven-leven/mancala/issues/6) A live progress line: elapsed, games, games a second, ETA.
- [x] [#7](https://github.com/seven-leven/mancala/issues/7) Strength checks in the test harness, in their own file
      (`tests/strength_test.ts`, so the runner runs them beside the rest), kept under 20 s: Lookahead beats Random,
      Greedy beats Pushover, Minimax beats Pushover. (Minimax beats Random and Greedy is already there, in
      `tests/bots_test.ts`; move it over.)
- [x] [#8](https://github.com/seven-leven/mancala/issues/8) Re-run `npm run rate -- --write`, and update the README
      table and its "how the ratings are made" paragraph. Rated with all twelve bots (see v2.3).

Later: give close pairings more games than lopsided ones. Now planned as adaptive allocation, in v2.5.

## [v2.3 · Bots in the gap](https://github.com/seven-leven/mancala/milestone/2)

Every bot follows [BOTS.md](docs/BOTS.md): the contract in `src/bots/contracts.ts`, one entry in `BOTS`, a family file
in `src/bots/players/`.

- [x] **A bot standard.** BOTS.md, TypeScript contracts (`Bot`, `BotSpec`, `BotContext`, `Evaluator`), and the eight
      existing bots rewritten against them (they play exactly as before: the tournament repeats game for game). The
      tournament now rates whatever is in `BOTS`.
- [x] [#9](https://github.com/seven-leven/mancala/issues/9) **Evaluation pieces** in `src/bots/judges/evaluate.ts`, each
      a small function so bots can weigh them differently:
  - [x] store lead and seeds on your side (`banked`, `onSide`);
  - [x] exposure: loaded pits opposite an empty pit (`exposed`; Turtle uses it);
  - [x] free turns ready: pits whose seeds land exactly in your store (`freeTurnsReady`);
  - [x] threats: your empty pits opposite their loaded ones (`threats`; Striker uses it);
  - [x] mobility: few legal moves left is bad (`mobility`). All five together (`planned`) are worth about 75 Elo over
        the store lead alone in the same two-move search: Planner.
- [x] [#10](https://github.com/seven-leven/mancala/issues/10) New bots, placed by where they'd firm up the ratings most
      (games near 50% carry the most information; see BOTS.md, "Where a new bot should land"): **Sometimes generous**
      (Gentle, 731), **Sometimes greedy** (Relaxed, 1203), **Turtle** (Careful, 1288) and **Chainer** (Keen, 1462). Each
      has one knob that places it. Striker and Denier (as Spoiler) followed with the six below.
- [x] [#11](https://github.com/seven-leven/mancala/issues/11) Rated and kept: the widest gap went from 422 to 269 Elo,
      and every rating's 90% range is 25–35% narrower.
- [x] [#12](https://github.com/seven-leven/mancala/issues/12) README table, CHANGELOG.
- [x] **Game notation (MGN).** [NOTATION.md](docs/NOTATION.md): games as text, checked against the engine both ways.
      `npm run rate -- --record` saves every game, and `npm run positions` turns them into training data for #15.
- [x] **Six more bots** (eighteen in all): Hoarder, Striker, Spoiler, Planner, Shrewd and Grandmaster, each placed in a
      gap with a quick rating script before the full run. Grandmaster rated level with Minimax for five times the time,
      so it's dormant (see v2.5).
- [x] **A new How to play popup**: steps, three rule cards, a strategy tip, and the house rules kept live.
- [x] **Two more bots for the two widest gaps that matter** Done: Clever (Sometimes planner, 1566) and Mild (Fickle,
      831), placed with a quick rating, then the full run. Was: (see RATING.md, "The ladder's shape"; place each with a
      quick rating against its neighbours, then the full run):
  - [x] one between Thoughtful (Planner, 1685) and Keen (Chainer, 1477), about 1580: the middle of the ladder, where
        players climb. Say Planner mixed with Greedy, or Lookahead with a lower pick of its better moves;
  - [x] one between Gentle (Sometimes generous, 757) and Thrifty (Hoarder, 943), about 850: say Hoarder mixed with
        Random, or Sometimes generous with a lower q.
  - Dropped: the two planned between Casual (First) and Bold (Striker). After the 240-game run that gap is 148 Elo, fine
    as it is.
- [x] Let players export their saved games as MGN. Done: Your games has "Save as MGN" (`gamesToMgn` in
      `src/app/history.ts`, with a test). Was: Let players export their saved games as MGN from Your games (today the
      backup is JSON).

## [v2.4 · A stronger Expert](https://github.com/seven-leven/mancala/milestone/3)

**Measured 2026-10-19: Minimax can't be beaten under the standard rules.** Against Minimax at depth 6, a sharper
evaluation, depth 8 and depth 4 each split every matched pair 1–1 (200 of 200 pairs, standard and symmetric openings
alike), and depth 2 lost only 7 pairs in 100. From these openings the seat decides the game, and Minimax already wins
every won position. So #15 and #16 can't show a gain at the top by rating, and the SPRT below has nothing to detect,
until the rules make the start contestable: the **pie rule (#17) comes first**, then measure the rest under it. DFS v2
(dormant, +42 over DFS) shows a better bot still can win where games aren't decided yet.

- [x] [#13](https://github.com/seven-leven/mancala/issues/13) Capture extension: tried as quiescence search (the
      `quiescence` option in search/minimax.ts, off by default). Measured against perfect play on positions the solver
      can check (`node harness/accuracy.ts`): on the standard board it adds almost nothing past depth 1, since the
      free-turn extension already follows the noise that matters, and costs 66–130 ms a move in the early game.
      Following captures alone is slightly worse than nothing. It helps clearly with 4 seeds a pit (depth 3: 88% → 93%
      perfect moves). Depth 3 with it tied Minimax in a placement rating, at ten times the time, so no bot was kept.
- [ ] [#15](https://github.com/seven-leven/mancala/issues/15) Tune the evaluation weights from self-play (Texel's
      method: fit the weights so the evaluation predicts game results). Keep a weight set only if it wins a matched-pair
      match against the old one.
- [ ] [#16](https://github.com/seven-leven/mancala/issues/16) Try an MCTS bot (UCB1, random playouts). If it rates above
      Minimax, it becomes the new top level. Built (`src/bots/players/montecarlo.ts`): 10 ms a move, 2000 playouts when
      rated. Rated over 240 games a pairing at 1848 (1829–1868), between Lookahead and Shrewd, and now in the menus as
      Lucky; it scored 8% against Minimax, so not a new top level. Left: playouts guided by the evaluation, and
      measuring it again under the pie rule (#17), where the top is contestable.
- [ ] **A sequential test (SPRT) for "does the new version beat the old one?"** For #15 and #16: play matched pairs
      until the evidence is strong enough either way, then stop, as chess engines are tested. A clear yes or no in the
      fewest games, instead of guessing that 240 is enough. Its formulas go in RATING.md's maths.
- [ ] [#17](https://github.com/seven-leven/mancala/issues/17) A **pie rule** house rule: after the first move, the
      second player may swap sides. A real answer to the first-move edge for human games, beside choosing who goes
      first.
- [x] [#14](https://github.com/seven-leven/mancala/issues/14) Faster table keys. Done, with more than the keys: 64-bit
      Zobrist keys and a table in typed arrays, no strings or objects per node. With a history tie-breaker in the move
      order and whole laps sown at once, Minimax is 1.75× faster (600 decisions: 10.4 s → 5.9 s, the same moves and
      scores) and searches 2,369k positions a second (was 1,925k). Measured and dropped: typed-array boards (slower: the
      engine then sees two kinds of array), killer moves and principal variation search (both searched more nodes, not
      fewer).

## v2.5 · Faster

What a tournament round spends its time on, from `npm run profile` (one round of 18 bots, 306 games) and per-bot timing,
October 2026: Grandmaster 78% of the time, Minimax 14%, Pushover 7%, the other fifteen bots under 1% together. Inside
the searches: the alpha-beta loop 31%, sowing and playing turns about 29%, the garbage collector 9%, fitting the ratings
18% of that short run (a fixed ~2 s). Ordered by what each should save. Measure before and after each one with `npm run
profile` and `npm run bench`; keep a change only if the tournament still prints the same results.

- [x] **Play pairings in parallel.** Each pairing's games are independent: hand them to Web Workers (one per CPU core)
      and merge the results by round, so checkpoints and seeds stay exactly as they are. The biggest win on a long run:
      roughly ×(cores) of wall-clock time.
- [x] **Fit the ratings once per result, not once per step.** `fit()` re-adds every pairing's results on each of its
      1000 steps, and the 90% ranges call it 300 times. Sum each pairing's wins and games once, then iterate on the
      sums: the ~2 s fixed cost drops to a few ms.
- [x] **Sow without the Map.** `sow` looks up the next pit in a `Map` on every seed: a 16-entry array (or a little
      arithmetic) is cheaper. Skip building the event log entirely when `record` is false, rather than calling an empty
      `log`.
- [x] **Copy less while searching.** Every child position is a full copy (`cloneState`, a new 16-number array), which is
      most of the garbage collection. Play and undo moves on one board inside the search, or reuse a pool of boards.
- [x] **Order moves without sorting objects.** `children()` builds an object per move, plays each move to score it, then
      sorts: keep the played positions, and use a small insertion sort on parallel arrays instead.
- [x] **Re-rated after the speed-ups**, with 240 games a pairing (4× as many) in 5 minutes: every 90% range within ±25
      (was ±40), three neighbouring pairs too close to call (was five). `npm run rate -- 4`: 37 s → 10 s (16 cores);
      bench 1220k → 1769k positions/s; rating fit 55 s → 0.7 s. Next: Pushover below.
- [x] **A truthful ETA.** It counts rounds, not games, and pairings run slowest first, so a round no longer ends with
      one long Minimax pairing while the other cores wait. Same results. Since replaced by `harness/rate/eta.ts`, chosen
      and calibrated on the ETA logs, with an 80% range: the median it used ran 23% short (docs/ETA.md).
- [ ] **ETA 2.0**, the roadmap in [docs/ETA.md](docs/ETA.md#eta-20-the-roadmap): better than ~34% off when a run has no
      earlier twin to learn from.
- [x] **Adaptive allocation** (`--adaptive`). Done, with the virtual draw scaled to each pairing's games: from 480, ±27
      in 49 s against a plain 240-game run's ±22 in 220 s, 16 of 18 bots inside its ranges (docs/RATING.md, "Adaptive
      allocation"). Kept for quick re-rates; plain runs still write the menu ratings. Was: Lopsided pairings carry
      almost no information (a game is worth p(1−p), close to 0 at 98–100%), and the slow searchers at the top make them
      the costliest games. Give each pairing `max(10, round(G × 4p(1−p)))` games, p from the current ratings. Rules: fix
      the allocation before the run (from `ratings.ts` or a short pilot), never from results as they come in, which
      would bias the fit and the ranges; keep the floor of 10 so a non-transitive bot still shows; keep every bot well
      linked to Random. Play it as one queue, slowest pairing first, with no round boundaries, and checkpoint every so
      many finished pairs. Show games played in the Won and head-to-head tables, and add it to RATING.md. Keep it only
      if it gives today's ±25 ranges in clearly less time than a plain 240-game run, with ratings inside those ranges.
- [x] **Pushover: prune or cap.** Done: depth 3, 5.5× faster (1.0 ms a move against 5.6), and just as hopeless (0.5 of
      80 games against Random, 36 against Generous; depth 4: 1 and 38). Was: It's 7% of the time because a search that
      wants to lose can't prune. A smaller depth or a time cap would do; it's the weakest bot either way.
- [ ] **Grandmaster, dormant until it pays.** Depth 10 gained 7 Elo over Minimax's depth 6 for 5× the time, and some
      moves took 9 s. Bring it back with something that makes depth count (a better evaluation, #15; a capture
      extension, #13), or a time cap, and keep it only if it rates clearly above Minimax.
- [x] Re-rank [#14](https://github.com/seven-leven/mancala/issues/14) (Zobrist keys): moved to the end of v2.4.:
      building keys is only 1.5% of the time, so it's the least of these.
- [ ] **WebAssembly**, still parked (see Parked): every item above is cheaper and comes first.

## Test harness

Done (October 2026) but for the page tests: see [docs/TESTING.md](docs/TESTING.md). They were worked before v2.3's new
bots and v2.5's adaptive allocation, which both lean on them. The strength checks are
[#7](https://github.com/seven-leven/mancala/issues/7), under v2.2.

- [x] **Random-game invariants for the engine.** Play a few thousand random games from random seeds and openings, and
      check after every turn: no seed created or lost, the game always ends, the event log replays to the final
      position, `playTurn` never changes its input. Today these are checked on a handful of hand-made positions.
- [x] **Repeatability of the rating harness.** A tiny run (Random, Greedy, First, 4 games) prints the same table with 1
      worker as with 4, and matches a saved snapshot. Turns "same results" from a check by hand into a test, for
      adaptive allocation and every speed-up after it.
- [x] **A docs link check.** Every relative link and `#anchor` in the `.md` files resolves, so RATING.md, BOTS.md and
      the README can't drift apart when a heading changes.
- [x] **Coverage, at 100%.** `npm run coverage` runs the tests under c8: a table, a page per file in
      `coverage/index.html`, and a failure under 100% of lines, branches or functions. CI runs the tests this way, so a
      PR that leaves new code untested fails. Five guards that can't run are marked `/* c8 ignore */` with the reason.
- [x] **A testing guide** ([docs/TESTING.md](docs/TESTING.md)): running the tests and the checks to run before a push,
      what each file covers, the conventions for writing a test, and the coverage rule.
- [ ] **Tests for the page.** `src/main.ts`, `src/app/game.ts` (undo, hint, which games are rated), `src/ui/` and
      `src/bots/client.ts` need a DOM, so nothing tests them and coverage doesn't count them. A DOM for the tests (such
      as happy-dom) would bring them in; start with `game.ts`, which decides which games are rated.

## Rating statistics

Small additions to the rating harness's output, each an hour or so. Document each in RATING.md's maths when it lands.

- [x] **"Is A stronger than B?" as a probability.** The 300 resampled fits are already there: report the share where
      each bot ranks above its neighbour ("Chainer above Spoiler in 81% of resamples"), in place of overlapping ranges
      alone, and use it for the ladder chart's red marks.
- [x] **A check that the model fits.** Compare each pairing's win rate with what the ratings predict, and flag pairings
      that miss by more than chance: a bot that isn't transitive (beats strong bots, loses to weak ones) shows up here.
      A safeguard for adaptive allocation, which plays fewer lopsided games.

## A learned bot

DFS's chain search with a small neural network as its judgement: the 2024 bot learns to check your answer (DFS v2), then
learns judgement from Minimax. The aim is Minimax's results at a fraction of its time; under the standard rules a tie is
the most any bot can get against it (v2.4 above), so beating it waits for the pie rule (#17).

![A learned bot: training offline, and play every move](docs/images/learned-bot.svg)

How it fits together:

- **Play:** DFS v2 follows its own chains and the opponent's best answer (the tactics: chains, captures); the net scores
  the position at the end of each line (the judgement). About 1.5 ms a move, against Minimax's 15.
- **Training:** distillation. Positions from recorded games (`data/games.mgn`, ~1.5 million), each labelled by Minimax
  at depth 6–8, or exactly where a small endgame can be solved. The net learns to match the labels.
- **The net:** 17 inputs (14 pits, 2 stores, whose turn), two hidden layers of 64, one value for the side to move: about
  5,000 weights, committed as JSON, microseconds a position in plain TypeScript.
- **The stack:** train in TypeScript too, seeded, so the repo stays Node-only and runs repeat. PyTorch only if
  experiments outgrow a net this size.

Steps, cheapest first:

- [ ] **Texel-tuned evaluation** (#15): fit the existing pieces' weights to the same labels. The baseline any net must
      beat.
- [ ] **Training data where the search looks.** The net is only asked about the ends of DFS v2's lines (after a chain
      and an answer), so label those positions, not just positions from games.
- [x] **The small net**, distilled from Minimax, trained in TypeScript (`lab/learn/`), weights in
      `src/bots/judges/weights.ts`. 16-16-16-1, 561 weights: winner right 90.8% on held-out positions (Minimax's
      evaluation: 71.1%). 32 and 64 wide were no stronger, and slower.
- [x] **The hybrid bot:** DFS v2's search with the net at the leaves, in the menus as Wise (Learned DFS). Rated level
      with Minimax at 2074, at 6.5 ms a move against Minimax's 23.3 (about 28%), and 49.5% head to head over 800 games;
      +17 over DFS v2. Not the 1.5 ms hoped for: the search reaches about a thousand leaves a move.
- [x] **The net's logic, written out** (`lab/learn/explain.ts`): what a seed in each pit is worth, a fitted formula (66%
      of the net's opinion, 92.5% of its verdicts) and five if/then rules (95% of its verdicts). Coded as bots on the
      same search, they play at DFS v2's level (formula −22 against Minimax, seed table −31; the net: −3): the net's
      edge is in what the formula leaves out, its thresholds and how pieces combine. Not kept.
- [x] **Recovering what the formula loses** (`lab/learn/residual.ts`, `lab/learn/ranking.ts`). Where the first formula
      misjudges the net: near the clinch line (over 45 banked, the net is 4–21 seeds more hopeful), the opponent over 42
      late (8 less), and big deficits (3 more: lost is lost). Adding those as terms explains 75% of the net, but plays
      no better (−27 against Minimax): a fit across unrelated positions spends itself telling games apart, while a
      search compares positions reachable from one. Fitted instead to those comparisons, a formula gets −13 against
      Minimax, about halfway from DFS v2 (−25) to the net (−3). Its strongest pieces: −17.7 a seed for running your side
      below 6, +9.3 for each empty pit of yours (a landing spot for captures), the clinch line at ±8.
- [ ] **A ranking formula worth keeping:** more roots, leaves the search really reaches (chains included), and pieces
      that don't overlap (seeds on board and stores always total 98), until it matches the net; then it could replace
      the net where a readable judgement matters.
- [x] **Bots that lose harder than Pushover.** A winning net turned upside down lost no harder than Pushover, so a
      loser's net was trained on how Pushover's games against winning bots really ended (`lab/learn/loser-data.ts`, 17
      inputs). On Pushover's search it's Doomed (Learned pushover, 456), below Pushover's 489; its logic written out
      (`lab/learn/ranking.ts` on the loser's data) is Helpless (Decompiled pushover, 480), level with Pushover.
- [ ] **One-hot inputs** (as chess's NNUE does), if the small net plateaus: "pit 3 holds exactly 8" as its own input
      (~350, nearly all zero), so the remainder arithmetic of free turns (seeds mod 15 against the distance to the
      store) becomes single weights instead of something to work out. The first layer stays a sum of 16 rows, so it
      stays fast.
- [x] **The cheap variant:** tried with the same net (its depth-6 labels already include the answer): own chains only,
      about half the time, but 26 Elo weaker than the full search and no better than DFS v2, so not kept.
- [ ] **The net as a guide**, if speed matters more: rank moves for better pruning (the same moves, faster), or flag
      unsettled positions for the search to follow further (a learned capture extension, #13).
- [ ] **Self-play under the pie rule (#17)**, once strong-against-strong games are contestable: the net plays itself and
      learns from the results, to go past its teacher.

Skipped on purpose: bigger architectures (transformers, graph nets). The net runs at every leaf, so a bigger one costs
its size in speed, and a tie is already the ceiling. A policy-only bot can't be strong (it walks into the captures this
game turns on), but it is now a bot of its own, below.

### Intuition and Rule list (dormant, waiting for a rating)

Two gaps in [the bots by family](docs/images/bot-families.svg): **Intuition**, a policy net that names a pit with no
search (how much of Minimax is pattern), and **Rule list**, that net decompiled into if/then rules a person could
follow. Both are written, tested and registered in DORMANT.

- [x] **Label positions:** Minimax's move (depth 5) in 100,000 positions, `lab/learn/policy-data.ts`: 4 minutes on 4
      low-priority workers, under 400 MB. (Scoring every move exactly took 50 times longer and swamped the machine.)
- [x] **Train:** `lab/learn/train-policy.ts`, 16-64-64-7. It plays Minimax's move 42% of the time on positions it never
      saw; a random legal move does 22%.
- [x] **Mine the rules:** `lab/learn/rules.ts`. Eight rules, led by "if a move leaves them nothing to bank, play the one
      furthest from your store". They copy the net only 36% of the time but play Minimax's move 54%: knowing what a move
      does and the best answer to it beats reading the board.
- [x] **Placement:** 120 games against neighbours put Intuition near 1200 (between Striker and Greedy) and Rule list
      near 1680 (between Planner and Lookahead).
- [ ] **Rate both** in a full rating, move them from DORMANT into BOTS at their places, and update the README, ladder,
      CHANGELOG and the family diagram.

## Organisation

The code is split by purpose: `src/` ships the game, `tools/` builds and releases it, `harness/` measures the bots, and
`lab/` holds experiments, with small results in `lab/results/` and every diagram redrawn by `npm run diagrams`.

- [x] **`src/bots/` by role:** `players/` (how a bot decides), `judges/` (what it judges by: `evaluate`, the nets and
      their weights, the decompiled formulas and rules), `search/` (Minimax and the move helpers only).
- [x] **Two axes and a status in `BotSpec`:** `decides` and `judges` instead of one `family`, so the family diagram is
      drawn from the registry; and, in DORMANT, `status` (`candidate` or `shelved`) with the reason in `why`.
- [x] **One command to evaluate a bot:** `npm run eval -- <bot>`: speed, perfect-move accuracy and a placement rating
      against its neighbours, written as a report card to `lab/results/<bot>.md`.
- [x] **One experiment log:** `lab/LOG.md`, a short entry per experiment (question, setup, result, decision), so TODO
      keeps only open work.

## Clincher (unfinished)

- [ ] **Finish Clincher**, a Minimax that stops at the first forced win and spends what that saves on a fixed count of
      positions. On prototype evidence it beats Minimax from mid-game positions (55.7%, 20 pairs won outright and none
      lost) at equal time, and ties it in the rating harness's openings, where 50% is proved to be the ceiling for any
      bot, for about a quarter of the time. Everything needed, including the steps to finish, is in
      [lab/clincher/README.md](lab/clincher/README.md).

## Speed

`npm run speed` times the engine and every bot on 300 fixed positions and checks every bot still plays the same moves
(`-- --record` first). Keep a speed-up only if it's faster and the moves are the same. Done so far (2026-10-23): no move
lists made in hot loops (Monte Carlo's playouts, the chain bots, the scoring pieces), and a next-slot table per player
that skips the opponent's store. Planner about 40% faster, DFS and DFS v2 about 15%, Monte Carlo about 10% (then 9%
more), the engine about 5%, Minimax and Grandmaster about 8%. Tried and dropped: byte arrays for the bots' boards
(10–25% slower: `turn()` then sees two kinds of board) and the remembered move searched before the rest (no gain).

- [x] **Keys updated as moves are played** in Minimax: not built. Profiled, hashing is 4.8% of Minimax's time, and a
      move with relays changes most of the 16 slots, so updating a key from its parent's costs about as much as hashing.
      (The solver can, because it has its own move code that updates the key seed by seed.)
- [x] **Children's remembered bounds before searching them** (enhanced transposition cutoffs): tried, the same moves,
      but only 0.1% fewer positions, and hashing every child made Minimax slower overall. Dropped.
- [ ] **Store bounds for forced results** in Minimax: moved to v2.4's strength work. Minimax scores positions at its
      depth limit with the evaluation, not the true outcome, so pruning by "this game is certainly lost" would change
      its moves; it belongs with a change to the evaluation, measured by rating, not in a same-moves speed-up.
- [x] **Monte Carlo's tree**: profiled, the tree is 1.6% of its time and the garbage collector 2.1%, so flat arrays
      weren't built. What it does spend time on, random playouts and the engine, got a tidier loop instead (the clock
      read only when there's a time limit, no function made per playout): about 9% faster, the same moves.
- [x] **The nets' inputs** (Wise, Learned pushover): `encodeFor` copied the whole position to flip whose turn it was,
      and `encode` made an array a call. Both gone: about 10–12% faster, the same moves.
- [x] **DFS v2 and Wise: the likeliest move first.** Their root searched pits in order, so the first move's lines were
      never cut short. Now the move that leaves the fullest store (free turns first) goes first, and ties are still
      decided by pit order (a move earlier than the best is searched with its bound lowered a hair, so a tie comes back
      exact). 9.5% fewer positions scored, the same moves. Ordering the opponent's replies (free turns first) saved
      0.3%, and the bot's own scorer as the guess 1% more: neither kept.
- [x] **Aspiration windows** in Minimax: tried, and dropped. 36 of 600 decisions changed and it searched more, not less:
      the table doesn't record how many free-turn extensions were left, so another order of passes reuses its entries
      differently.
- [x] **Pruning the nets**: measured over 400,000 positions the bots score. Wise's net has no dead units (the least used
      is on 3% of the time); the loser's net has one never seen on, worth about 3% of that net and not provably exact.
      Not done. A narrower net retrained from scratch could be faster, but it plays differently: that's an experiment
      for "A learned bot", with a rating.
- [ ] **The pushovers** (1.2–4.4 ms a move): a search that wants to lose can't prune. A time or node cap, as Pushover's
      depth 3 did, if they ever matter.
- [x] **One kind of board everywhere**: tried as a trial (every board a `Uint8Array`, the game's too, so `turn()` sees
      one kind), and it ties plain arrays: the engine, Minimax, Grandmaster and Monte Carlo all within 2%, the noise
      between runs, every move the same. V8 already keeps a short array of small whole numbers as packed integers, so a
      board is effectively typed already. Not kept: it would touch saved games, the UI and the notation for nothing.
- [ ] **Vectorised sowing** (a 16-byte board, one SIMD add a sowing): only inside a WebAssembly search (see Parked). A
      turn sows about 3 times, 5 seeds a hand (median 4; a full lap 4% of the time), so in plain JS a precomputed add
      wouldn't beat the short loop, and relays are sequential.

## Interface

- [x] **One icon set, written into DESIGN.md.** Done: `public/svg/icons.svg` (with the favicon in `public/svg/`),
      `src/ui/icons.ts`, DESIGN.md's Icons section; the CSS chevrons are icons now. The sheet is docs/images/icons.png
      (`npm run icon-sheet`), shown in DESIGN.md and on the design guide page. Was: Today the site mixes three styles:
      outline icons with a 2 px stroke on the masthead buttons (stats, settings, how to play), filled icons on the close
      button and the four rule cards in How to play, and CSS-drawn chevrons with a 1.5 px line on the opponent picker
      and the selects. Pick one style (outline, 24 px grid, one stroke width, round caps and joins, `currentColor`),
      redraw the odd ones out, and keep them in one place (a sprite or `src/ui/icons.ts`) instead of pasted into
      `index.html`. Then add an Icons section to DESIGN.md: the grid and stroke, sizes (16 px in buttons, larger in
      cards), colour, the `aria-label` rule for icon-only buttons, and a sheet of every icon with its name and use, also
      shown on the design guide page.
- [x] **Site icons beyond the SVG favicon.** Done: `public/png/favicon-32.png` and `apple-touch-icon.png`, rendered by
      `npm run icon-sheet`, in DESIGN.md's Icons section. Was: A PNG fallback and an Apple touch icon (180 px), in the
      same mark, so the site looks right as a bookmark and on a phone's home screen. Add them to DESIGN.md's Icons
      section.

## Dashboard 2.0

Ideas for the rating dashboard (`npm run rate -- --ui`, `harness/dashboard/`), roughly by how much each would help. Each
one must keep the rule the first version kept: a run plays and prints the same with the page open or closed, at no
measurable cost.

- [x] **Ratings converging.** Each bot's rating and range over the games played, narrowing as the run goes. It answers
      "is this run long enough?" by eye, and shows a bot still moving when the run ends.
- [x] **A game viewer.** Click a head-to-head cell to replay that pairing's games on the game's own board, move by move
      from the MGN. Most useful for pairings the model check flags: see _why_ Striker scores against DFS.
- [ ] **Run history.** Save each run's results (`data/runs/<date>.json`) and compare any two: which bots moved, and was
      it more than their ranges? Today "before" only means the ratings in `src/bots/ratings.ts`.
- [ ] **Controls on the page.** Stop after this round (what Ctrl+C does), and, once a run is done, "Write these ratings"
      (`--write`) after reading them. Writes the same files the terminal would; asks first.
- [ ] **Start a run from the page.** Pick the bots, games, openings, adaptive or not, and go: the dashboard as a small
      local lab (`npm run lab`), not only a view of a run started in the terminal.
- [ ] **Placing a new bot.** With `--bots`, show the new bot's live rating between its neighbours and how sure its place
      is, to settle "where does it land?" without reading tables (RATING.md, "Placing a new bot").
- [ ] **SPRT matches.** For v2.4's "does the new version beat the old one?": the live log-likelihood ratio between its
      two bounds, and a verdict the moment it crosses one.
- [ ] **Elo against time per move.** The chart `data/elo-time.json` is written for, live: which bots buy strength with
      time, and which waste it (Grandmaster).
- [ ] **The workers.** What each worker is playing now and for how long, and how busy the pool is: shows a slow pairing
      holding up the end of a round.
- [ ] **The game itself.** Live statistics from the recorded games: first-move edge by opening, game length, and the
      research measures (progress, entropy, relays; research/PLAN.md) by bot strength.
- [ ] **Export.** The ladder and tables as SVG or PNG, ready for a research post or the README.

## The folio page

[seven-leven.github.io/folio/code-mancala.html](https://seven-leven.github.io/folio/code-mancala.html), in the folio
repo. It still describes v2.1: eight bots, 40 games a pairing, the first Elo ladder.

- [ ] **Bring it up to date.** Status and version; the number of bots, Hopeless to Expert; "every bot played every other
      240 times, in matched pairs" and today's ladder with its ranges (from `src/bots/ratings.ts`, or the
      [ladder chart](docs/images/ladder.svg)). Expert and Hard no longer overlap (Minimax won 57% of 240). Fix "a bot
      that always plays its leftmost pit beats one that plays at random three times in four": with matched pairs First
      and Random came out level (999 against 1000), and First is now dormant. Mention the new opponent picker and the
      faster rating harness, in a sentence each.
- [ ] **A short section on the bots.** One line each, in the folio's voice, grouped as the picker groups them (Strong,
      Club, Learner, Starter): what each one does and roughly how strong it is, from the `blurb` in `src/bots/bots.ts`.
      End with the dormant ones (Grandmaster, First) and why they're resting.

## Research

None of these ship in the game; each ends as a post in [research/](research/README.md), which has the plan
([research/PLAN.md](research/PLAN.md)) and a list of post ideas.

- [x] Does the first player win by force? Yes: pit 1 opens a free-turn chain that clinches (see the README).
- [ ] Opening statistics: average chain length, seeds per relay, game length; each opening pit's result.
- [ ] Rule balance: over a few thousand games, which best cancels the first-move edge: the pie rule, no relays on turn
      one, or a simultaneous start (as in traditional congkak)?
- [ ] Solve small boards completely (3 pits × 3 seeds, 4 × 4), backwards from the end, and compare with Minimax.
- [ ] A perfect-play endgame table for the real board. This is the one place WebAssembly would earn its keep (see
      Parked).

## Parked

- **A Rust core compiled to WebAssembly.** Revisit only for the endgame table above, or if `npm run bench` shows the
  engine itself (not the search) is the limit.
- **WebGPU.** Fast for many random or MCTS playouts at once, poor for alpha-beta. Revisit only if the MCTS bot needs far
  more playouts than the CPU gives.
- **Numeric bot IDs (`TT.DD.HH`) and a registry/factory.** Eight to a dozen bots fit in `BOTS` with readable names.
  Revisit past about twenty.
- **A new directory layout.** The layout in the README stays (the move to Node kept it).
- **Cycle detection in relays.** Not needed: every lap banks a seed, `engine.ts` stops after 100,000 drops anyway, and
  the tournament stops a game at 1,000 moves.

- **Glicko-2 for the player's rating.** It would track an uncertainty per player ("1240 ± 180 after 5 games") in place
  of K = 32's swings. Revisit when the stats dialog gets attention; it doesn't help the bots.
- **Fitting on score margins, or Bayesian and multi-dimensional rating models.** More information per game, but they
  change what Elo means, and they're more than 17 bots need. Revisit only if the model-fit check finds bots Elo can't
  place.

## Decided

- **Keep esbuild; not Rollup or Rolldown.** Rollup needs a plugin even to read TypeScript. Rolldown is fast and handles
  TypeScript itself, but for a 40 kB app with two entry points that esbuild builds in a tenth of a second, neither would
  change anything you can see. Worth revisiting only if the game moves to Vite, which now uses Rolldown.
- **Node, not Deno** (October 2026). Node 24 runs the TypeScript directly by stripping the types, so the move kept every
  tool and test as TypeScript with no compile step. The rating harness plays exactly the same games.
- **No WebAssembly engine.** Minimax already solves most positions in a fraction of a second; a transposition table gave
  the speed-up WASM would have (see `npm run bench`).
- **Elo, read with care.** 100% pairings don't say how much stronger a bot is, so the tournament reports 90% ranges and
  the README says to read the ratings as a ladder.
