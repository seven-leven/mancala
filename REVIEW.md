# Review, November 2026

A read-only review of the whole repository by a Claude Fable agent (12 November 2026, at v2.7.0), grouped by when to act
on it. Three of its findings are already fixed (marked ✓). [TODO.md](TODO.md) stays the list of record; this is the
review's own order, to work from. File references are as of the review.

**The dependency chain that matters most:** the solver scores the first moves → the pie rule (#17) → that unblocks SPRT,
the tuned evaluation (#15), self-play and fair rated games with a chosen seat. Under today's rules the seat decides the
game, so no bot can beat Minimax in the rating harness (proved: see [lab/clincher/README.md](lab/clincher/README.md)),
and a player who picks the first seat gets a free rating.

## Tier 1: fix now

Silent bugs, broken guarantees, and wins of under half an hour. One cleanup PR.

1. ✓ **Your rating reset after 500 games.** Only the last 500 games were kept, and the rating was replayed from 1000
   over them. Fixed in 54b6b6a: the trimmed games are kept as a baseline, which travels with a backup.
2. **Expert is rated at depth 6 but plays on a 700 ms clock** (`src/bots/bots.ts:260`), which searches far deeper, so
   the ladder's top number isn't the bot you play. Play at the rated depth, or rate and label the clocked one. About 15
   minutes.
3. **The release tool and CI check different things.** `tools/release.ts:60` runs `npm test`, while CI runs coverage, so
   a release can push and then fail in CI. Add `npm run verify` (format, lint, types, tests with coverage, build) and
   point both at it. About 20 minutes.
4. ✓ **Only games with a random first player are rated.** Pit 1 wins by force, so a chosen seat gave a free rating.
   Fixed in 54b6b6a, until the pie rule makes a chosen seat fair.
5. **Type `RATINGS` by bot id** (`src/bots/ratings.ts:8` is `Record<string, …>`), so a bot without a rating can't go
   silently unrated. About 5 minutes.
6. **Quick safety and correctness fixes**, about 30 minutes together:
   - An imported backup's `score` goes into `innerHTML` unescaped (`src/ui/stats.ts:76`): use `textContent` or escape
     it. Low risk, since the player imports the file themselves.
   - A bot returning no move stops the game loop without a word (`src/app/game.ts:229`).
   - The README says Minimax "proves" the first player wins, 94–4 (`README.md:31`); the solver proves it, at 96–2. Also
     fix the figures that disagree: Wise's time is "a third", "a quarter" and 28% in different places, and one page
     still says eighteen bots.
   - Add `S` to the footer's key list (`public/index.html:179`), and `aria-disabled` instead of `disabled` on the
     opponent's pits (`src/ui/board.ts:113`), so screen readers can read their side.

## Tier 2: do next

Unblocks the roadmap, or fixes a real gap for players. A couple of hours each, and some thought.

1. **Score the first moves with the solver, then build the pie rule (#17).**
   - Pit 1 wins through a free-turn chain, so first decide where the swap comes: after the first sowing, or after the
     whole first turn. Use the solver to check which makes the game fair.
   - Once it's in, chosen seats can be rated again, and SPRT and #15 can start.
2. **Stop stale bot searches.** After New game or Undo, the old search still runs in the worker (`src/bots/client.ts`
   has no cancel). Ignore answers from an old search and restart the worker on reset. About an hour.
3. **Keep a game in progress across a reload.** Save the opening and the moves (already tracked in `game.ts`) and replay
   them on load. About 2 hours.
   - ✓ The other half of this item is done (54b6b6a): leaving a rated game after your own move counts as a loss, and New
     game asks first.
4. **Trim the opponent picker, and park Intuition and Rule list.**
   - The three pushovers sit within 33 Elo of each other, and the top four within 61, decided by the seat.
   - Keep 8 to 10 well-spaced levels in the main list, and the rest under "All bots" or "Curiosities".
   - Intuition and Rule list would land beside Striker and Planner, which fails the project's own rule for bots that add
     nothing to the ladder: leave them out of the levels.
5. **Learned bots under house rules.** The nets scale pits by fixed numbers made for 7 seeds
   (`src/bots/judges/net.ts:37`), so Wise, Doomed and Intuition play blind at 3 to 15. For now, fall back to DFS v2 off
   the standard rules; proper scaling can wait.

## Tier 3: worth building, on purpose

Don't let these block Tiers 1 and 2.

- **A post-game review in Replay**, about 2 days: each move's seeds lost against perfect play, from the solver or
  Minimax, reusing `harness/accuracy.ts`. The research's biggest payoff for players.
- **The post "The first player wins, 96–2"**, with the 10×10 map: no new code, and research/ has no posts yet.
- **SPRT** in the rating harness, straight after the pie rule.
- **Finish Clincher**: a Minimax that stops at the first forced win and spends the saving on a fixed count of positions.
  On prototype evidence it beats Minimax from mid-game positions at equal time. The steps are in
  [lab/clincher/README.md](lab/clincher/README.md).
- **A browser smoke test** with puppeteer (already a dependency): one bot-against-bot game on `dist/`, with no console
  errors, a saved game, and the game over screen. It covers `game.ts`, which the unit tests don't load.
- **An installable, offline game (PWA)**, about half a day, once a game in progress survives a reload.
- **`--all` coverage with an explicit exclude list.** "100%" today counts only the files the tests load, so about 14
  files, `tools/` among them, are never counted.
- **Generate the README's bot table** from the registry and ratings, as the ladder chart already is, once the picker is
  trimmed.

## Tier 4: defer or skip

Low value for now. Pick up when the need is real or you're already in those files.

- **A Dhivehi (Thaana, right-to-left) version.** Meaningful for a Maldivian game, but translations and right-to-left
  styles slow every UI change. Wait until the interface settles.
- **Split `harness/rate/main.ts`** (646 lines). Still readable; split it when SPRT or run history goes in.
- **A pre-push hook running `verify`.** It gets in the way of quick pushes; CI and the release tool are enough.
- **Fewer npm scripts** (21; `ladder` into `diagrams`, `bench` into `speed`). Housekeeping; add `verify` only.
- **A reproducible `npm run learn`**, with the seed and a data hash in each weights file. Do it the next time the nets
  are trained.
- **Tidying:** TODO.md down to open work only, docs/TESTING.md's file list and coverage notes, the bot classes `bots.ts`
  re-exports only for tests, and stale comments. Opportunistically, when touching nearby files.
