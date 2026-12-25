/**
 * Proves wins the quick way: a chain of free turns that ends the game is a win the opponent never gets to
 * answer, so one line proves it, and one line can be searched for directly. The full solver
 * (solver.ts) has to weigh every reply as well, which on big boards takes it past any budget.
 *
 * bestChain() is a beam search: it follows only the mover's free turns, keeping the most promising
 * `width` positions after each. It can miss a better chain, but one it finds is a proof: its margin
 * is a lower bound on the board's value. When no chain wins from the start, answered() looks one
 * turn further: an opening move after which the mover has a winning chain against every reply.
 *
 * prove.ts runs it over the unsolved boards; the lines it finds are in lab/results/winning-chains.json.
 */
import { AGAIN, type Board, OVER, rulesFor } from "./solver.ts";

/** A line of pits (0-based, from the mover's first pit) that ends the game, and its margin for the mover. */
export interface Chain {
  margin: number;
  pits: number[];
}

/** A first turn, and a winning chain against every turn the opponent can answer with. */
export interface Answered {
  margin: number;
  open: number[];
  replies: { reply: number[]; chain: Chain }[];
}

const totalOf = (b: Board) => b.pits.reduce((a, x) => a + x, 0);

/** The best game-ending chain found for the player to move, or null. */
export function bestChain(b: Board, width: number): Chain | null {
  const { n, mover } = b, slots = 2 * n + 2, rules = rulesFor(n, totalOf(b));
  const mine = 2 * n + mover, theirs = 2 * n + 1 - mover;
  // How each position kept was reached: its parent in the layer before, and the pit played.
  const layers: { parent: Int32Array; pit: Uint8Array }[] = [];
  const seen = new Set<number>(), c = new Int32Array(slots);
  let beam = Uint8Array.from(b.pits), size = 1;
  let best = -Infinity, end = { layer: 0, parent: 0, pit: 0 };
  while (size > 0) {
    const next = new Uint8Array(size * n * slots), promise = new Float32Array(size * n);
    const parent = new Int32Array(size * n), played = new Uint8Array(size * n);
    let count = 0;
    for (let i = 0; i < size; i++) {
      for (let k = 0; k < n; k++) {
        if (beam[i * slots + mover * n + k] === 0) continue;
        for (let j = 0; j < slots; j++) c[j] = beam[i * slots + j];
        rules.hash(c, mover);
        const f = rules.play(c, mover, mover * n + k);
        if (f & OVER) {
          const margin = c[mine] - c[theirs];
          if (margin > best) [best, end] = [margin, { layer: layers.length, parent: i, pit: k }];
          continue;
        }
        // 53 bits of the key: a clash only drops a line, never proves a false one.
        const key = (rules.hi & 0x1fffff) * 2 ** 32 + rules.lo;
        if (!(f & AGAIN) || seen.has(key)) continue;
        seen.add(key);
        next.set(c, count * slots);
        // Promising: seeds banked, pits one move from another free turn, few seeds left opposite.
        let free = 0, opposite = 0;
        for (let q = 0; q < n; q++) {
          if (c[mover * n + q] % (2 * n + 1) === (mover === 0 ? n - q : q + 1)) free++;
          opposite += c[(1 - mover) * n + q];
        }
        promise[count] = c[mine] + 1.5 * free - 0.1 * opposite;
        [parent[count], played[count]] = [i, k];
        count++;
      }
    }
    let keep = Uint32Array.from({ length: count }, (_, i) => i);
    if (count > width) keep = keep.sort((x, y) => promise[y] - promise[x] || x - y).slice(0, width);
    layers.push({ parent: Int32Array.from(keep, (i) => parent[i]), pit: Uint8Array.from(keep, (i) => played[i]) });
    beam = new Uint8Array(keep.length * slots);
    keep.forEach((from, to) => beam.set(next.subarray(from * slots, (from + 1) * slots), to * slots));
    size = keep.length;
  }
  if (best === -Infinity) return null;
  const pits = [end.pit];
  for (let layer = end.layer - 1, i = end.parent; layer >= 0; layer--) {
    pits.unshift(layers[layer].pit[i]);
    i = layers[layer].parent[i];
  }
  return { margin: best, pits };
}

/** Every way the player to move can end their turn, or null if one of them ends the game or there are over `cap`. */
export function wholeTurns(b: Board, cap: number): { board: Board; pits: number[] }[] | null {
  const { n, mover } = b, rules = rulesFor(n, totalOf(b));
  const ends = new Map<string, { board: Board; pits: number[] }>(), seen = new Set<string>();
  const queue = [{ pits: b.pits, line: [] as number[] }];
  for (let at = queue.pop(); at; at = queue.pop()) {
    for (let k = 0; k < n; k++) {
      if (at.pits[mover * n + k] === 0) continue;
      const c = [...at.pits];
      rules.hash(c, mover);
      const f = rules.play(c, mover, mover * n + k), key = c.join(), line = [...at.line, k];
      if (f & OVER) return null;
      if (!(f & AGAIN)) ends.set(key, { board: { n, pits: c, mover: mover === 0 ? 1 : 0 }, pits: line });
      else if (!seen.has(key)) {
        if (seen.add(key).size > cap) return null;
        queue.push({ pits: c, line });
      }
    }
  }
  return [...ends.values()];
}

/** The first turn whose every reply loses to a chain, by the most seeds, or null if none is found. */
export function answered(b: Board, width: number, cap = 1000): Answered | null {
  let best: Answered | null = null;
  for (const first of wholeTurns(b, cap) ?? []) {
    const replies: Answered["replies"] = [];
    const theirs = wholeTurns(first.board, cap);
    if (!theirs) continue;
    for (const r of theirs) {
      const chain = bestChain(r.board, width);
      if (!chain || chain.margin <= 0) break;
      replies.push({ reply: r.pits, chain });
    }
    if (replies.length < theirs.length) continue;
    const margin = Math.min(...replies.map((r) => r.chain.margin));
    if (!best || margin > best.margin) best = { margin, open: first.pits, replies };
  }
  return best;
}
