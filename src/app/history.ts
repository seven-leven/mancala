/**
 * Finished games, kept in this browser, and the player's own Elo rating against the bots.
 *
 * Each game stores the bot's rating as it was when the game was played (and which set of
 * ratings that was), so adding or retuning bots later never rewrites past results. The player's
 * rating is replayed from the saved games in order.
 *
 * A game counts toward the rating ("rated") only if it was one person against one bot, under the
 * standard rules, with who goes first drawn at random, and no Undo or Hint and no change of
 * opponent midway. It's played to the end, or left unfinished: a rated game the person leaves
 * (a new game, another opponent, other rules) counts as a loss, so a losing game can't be dodged.
 *
 * Only the last MAX_GAMES games are kept. What the older ones added up to (the rating, the record
 * against each bot) is kept as a baseline, so trimming never changes the rating.
 */
import { type BotId, BOTS, DORMANT, type DormantId, isBotId, isDormantId, type Seat } from "../bots/bots.ts";
import { RATINGS, RATINGS_VERSION } from "../bots/ratings.ts";
import { DEFAULT_RULES, type Player, type Rules } from "../game/types.ts";
import { formatGame } from "../game/notation.ts";

const KEY = "mancala.history.v1";
const BASE_KEY = "mancala.history.base.v1";
const MAX_GAMES = 500;
export const START_RATING = 1000;
const K = 32;

export interface SavedGame {
  /** When it finished (ISO time). */
  at: string;
  seats: { 1: Seat; 2: Seat };
  /** Each bot seat's rating at the time, and which ratings file that came from. */
  botElo: { 1?: number; 2?: number };
  ratingsVersion: string;
  rules: Rules;
  first: Player;
  score: [number, number];
  winner: Player | null;
  /** Every pit played, in order: enough to replay the game. */
  moves: number[];
  rated: boolean;
  /** Why it isn't rated, when it isn't. */
  unratedBecause?: string;
  /** The person left it unfinished: it counts as a loss (`winner` is the bot). */
  left?: true;
}

type Record3 = { w: number; l: number; d: number };

/** What the games trimmed from the history added up to, and the last of them (`until`). */
export interface Baseline {
  rating: number;
  rated: number;
  played: number;
  vs: Partial<Record<string, Record3>>;
  until: string;
}
export const EMPTY_BASE: Baseline = { rating: START_RATING, rated: 0, played: 0, vs: {}, until: "" };

export function loadBase(): Baseline {
  try {
    const base = JSON.parse(localStorage.getItem(BASE_KEY) ?? "null");
    return base && typeof base.rating === "number" ? base : EMPTY_BASE;
  } catch {
    return EMPTY_BASE;
  }
}

const saveBase = (base: Baseline) => {
  try {
    localStorage.setItem(BASE_KEY, JSON.stringify(base));
  } catch { /* storage unavailable: the baseline lasts this visit */ }
};

export function loadGames(): SavedGame[] {
  try {
    const games = JSON.parse(localStorage.getItem(KEY) ?? "[]");
    return Array.isArray(games) ? games : [];
  } catch {
    return [];
  }
}

function saveGames(games: SavedGame[]): void {
  if (games.length > MAX_GAMES) {
    // Fold the games about to be dropped into the baseline first, so the rating stays the same.
    const dropped = games.slice(0, games.length - MAX_GAMES);
    const r = replay(dropped, loadBase());
    saveBase({
      rating: r.rating,
      rated: r.rated,
      played: r.played,
      vs: Object.fromEntries(r.vs),
      until: dropped.at(-1)!.at,
    });
    games = games.slice(-MAX_GAMES);
  }
  try {
    localStorage.setItem(KEY, JSON.stringify(games));
  } catch { /* storage full or unavailable: history lasts this visit */ }
}

/**
 * Saved games as MGN (docs/NOTATION.md), one after another: readable, and ready for
 * `npm run positions`. A game that won't replay (from an older version's rules) is left out.
 */
export function gamesToMgn(games: SavedGame[]): string {
  const out: string[] = [];
  for (const g of games) {
    try {
      out.push(formatGame({
        tags: {
          Event: "Mancala",
          Site: "seven-leven.github.io/mancala",
          Date: g.at.slice(0, 10).replaceAll("-", "."),
          P1: String(g.seats[1]),
          P2: String(g.seats[2]),
          Rated: g.rated ? (g.left ? "yes (left unfinished: a loss)" : "yes") : `no (${g.unratedBecause ?? "unrated"})`,
        },
        rules: g.rules,
        first: g.first,
        moves: g.moves,
      }));
    } catch { /* doesn't replay under today's rules: skip it */ }
  }
  return out.join("\n");
}

/** The saved games as a file's contents, for a backup, with the baseline of any games trimmed. */
export const exportGames = (): string =>
  JSON.stringify({ app: "mancala", version: 1, games: loadGames(), base: loadBase() }, null, 1);

const looksLikeGame = (g: unknown): g is SavedGame => {
  const x = g as SavedGame;
  return !!x && typeof x.at === "string" && !!x.seats && Array.isArray(x.score) && Array.isArray(x.moves) &&
    typeof x.rated === "boolean";
};

/**
 * Merges games from a backup into the saved ones (a game already saved isn't added twice) and
 * returns how many were new. Throws if the file isn't a Mancala backup. A backup's baseline is
 * taken when this browser has none; games from before the baseline are already counted in it.
 */
export function importGames(text: string): number {
  const data = JSON.parse(text);
  const incoming: unknown[] = Array.isArray(data) ? data : data?.games;
  if (!Array.isArray(incoming)) throw new Error("not a Mancala backup");
  if (loadBase().played === 0 && typeof data?.base?.rating === "number" && data.base.played > 0) saveBase(data.base);
  const until = loadBase().until;
  const games = loadGames();
  const seen = new Set(games.map((g) => g.at));
  const fresh = incoming.filter(looksLikeGame).filter((g) => !seen.has(g.at) && g.at > until);
  saveGames([...games, ...fresh].sort((a, b) => a.at.localeCompare(b.at)));
  return fresh.length;
}

export function clearGames(): void {
  try {
    localStorage.removeItem(KEY);
    localStorage.removeItem(BASE_KEY);
  } catch { /* nothing to clear */ }
}

export const isStandard = (r: Rules) =>
  r.seeds === DEFAULT_RULES.seeds && r.capture === DEFAULT_RULES.capture && r.clinch === DEFAULT_RULES.clinch;

/** The side a lone human played, or null if both or neither sides were people. */
export function humanSide(seats: { 1: Seat; 2: Seat }): Player | null {
  const h1 = seats[1] === "human", h2 = seats[2] === "human";
  return h1 === h2 ? null : h1 ? 1 : 2;
}

/** Builds and saves a finished game. `tainted` explains why it can't be rated (undo, hint…). */
export function recordGame(
  g: Omit<SavedGame, "at" | "botElo" | "ratingsVersion" | "rated" | "unratedBecause">,
  tainted: string | null,
): SavedGame {
  const botElo: SavedGame["botElo"] = {};
  for (const p of [1, 2] as const) {
    const seat = g.seats[p];
    if (seat !== "human") botElo[p] = RATINGS[seat]?.elo;
  }
  const human = humanSide(g.seats);
  const unratedBecause = human === null
    ? "not one person against a bot"
    : !isStandard(g.rules)
    ? "house rules"
    : tainted ?? undefined;
  const game: SavedGame = {
    ...g,
    at: new Date().toISOString(),
    botElo,
    ratingsVersion: RATINGS_VERSION,
    rated: !unratedBecause,
    unratedBecause,
  };
  saveGames([...loadGames(), game]);
  return game;
}

/** 0 to 1: how likely a player rated `a` is to beat one rated `b`. */
const expected = (a: number, b: number) => 1 / (1 + 10 ** ((b - a) / 400));

export interface PlayerStats {
  rating: number;
  /** The player's rating after each rated game, oldest first (for the chart). */
  trend: number[];
  rated: number;
  played: number;
  /** Per bot: wins, losses and draws against it (any game with one person against that bot). */
  vs: Map<BotId | DormantId, { w: number; l: number; d: number }>;
  /** Rating change from each game, by index into the saved games (rated games only). */
  change: Map<number, number>;
}

/**
 * Replays the saved games, from the baseline of any trimmed before them, to get the player's
 * rating and record.
 */
export function playerStats(games: SavedGame[], base: Baseline = loadBase()): PlayerStats {
  const r = replay(games, base);
  return { ...r, rating: Math.round(r.rating) };
}

/** The replay itself, with the rating unrounded (as the baseline keeps it). */
function replay(games: SavedGame[], base: Baseline): PlayerStats {
  let rating = base.rating;
  const trend: number[] = [];
  const vs = new Map<BotId | DormantId, Record3>(
    Object.entries(base.vs).map(([bot, rec]) => [bot as BotId, { ...rec! }]),
  );
  const change = new Map<number, number>();
  games.forEach((g, i) => {
    const me = humanSide(g.seats);
    if (me === null) return;
    const them = (me === 1 ? 2 : 1) as Player;
    // A bot made dormant since still counts: the game was played and rated against it.
    const bot: string = g.seats[them];
    if (!isBotId(bot) && !isDormantId(bot)) return;
    const result = g.winner === null ? 0.5 : g.winner === me ? 1 : 0;
    const rec = vs.get(bot) ?? { w: 0, l: 0, d: 0 };
    if (result === 1) rec.w++;
    else if (result === 0) rec.l++;
    else rec.d++;
    vs.set(bot, rec);
    const opp = g.botElo[them];
    if (!g.rated || opp === undefined) return;
    const delta = K * (result - expected(rating, opp));
    rating += delta;
    change.set(i, delta);
    trend.push(rating);
  });
  return { rating, trend, rated: base.rated + trend.length, played: base.played + games.length, vs, change };
}

/** "Hard bot" style name for a seat in the history. Saved games may name a bot made dormant since. */
export const seatName = (seat: Seat | DormantId): string =>
  seat === "human"
    ? "A person"
    : isBotId(seat)
    ? `${BOTS[seat].level} bot`
    : isDormantId(seat)
    ? `${DORMANT[seat].level} bot`
    : String(seat);
