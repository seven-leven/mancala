/** Winning chains (lab/solve/chains.ts): each one found is a proof, and every saved one replays. */
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { assert, assertEquals } from "./assert.ts";
import { answered, type Answered, bestChain, type Chain, wholeTurns } from "../lab/solve/chains.ts";
import { type Board, mtd, newBoard, play, solve } from "../lab/solve/solver.ts";

/** Plays `pits` as one turn on a copy of `b`: every pit but the last must earn a free turn. */
function turn(b: Board, pits: number[]): { board: Board; over: boolean } {
  const c: Board = { ...b, pits: [...b.pits] };
  let over = false;
  pits.forEach((k, i) => {
    assert(c.pits[b.mover * b.n + k] > 0, "an empty pit can't be played");
    const r = play(c, b.mover * b.n + k);
    if (i < pits.length - 1) assert(r.again && !r.over, "a chain goes on only after a free turn");
    else assert(r.over || !r.again, "a turn is played to its end");
    over = r.over;
  });
  return { board: c, over };
}

function checkChain(b: Board, chain: Chain): void {
  const { board, over } = turn(b, chain.pits), mine = 2 * b.n + b.mover, theirs = 2 * b.n + 1 - b.mover;
  assert(over, "the chain ends the game");
  assertEquals(board.pits[mine] - board.pits[theirs], chain.margin);
}

function checkAnswered(b: Board, a: Answered): void {
  const { board } = turn(b, a.open), left = new Set(wholeTurns(board, 1000)!.map((t) => t.board.pits.join()));
  for (const { reply, chain } of a.replies) {
    const after = turn(board, reply).board;
    checkChain(after, chain);
    left.delete(after.pits.join());
  }
  assertEquals(left.size, 0, "every reply is answered");
  assertEquals(Math.min(...a.replies.map((r) => r.chain.margin)), a.margin);
}

test("a chain found is real, and never better than perfect play", () => {
  for (const [n, seeds] of [[2, 3], [3, 3], [4, 6], [5, 5], [6, 4]]) {
    const b = newBoard(n, seeds), chain = bestChain(b, 50);
    if (!chain) continue;
    checkChain(b, chain);
    assert(chain.margin <= solve(b).hi, `${n}x${seeds}`);
  }
  // The second player's chains, running the other way.
  const b: Board = { ...newBoard(5, 5), mover: 1 };
  checkChain(b, bestChain(b, 200)!);
});

test("with no free turn there is no chain, and a turn that is too long or ends the game isn't listed", () => {
  const b: Board = { n: 3, pits: [0, 1, 0, 2, 2, 2, 0, 0], mover: 0 };
  assertEquals(bestChain(b, 10), null);
  assertEquals(wholeTurns(b, 10)!.length, 1);
  assertEquals(wholeTurns(newBoard(5, 5), 3), null);
  assertEquals(wholeTurns({ n: 2, pits: [0, 1, 3, 3, 0, 0], mover: 0 }, 10), null);
});

test("10 pits and 6 seeds: no chain wins at once, but one opening has an answer to every reply", () => {
  const b = newBoard(10, 6);
  assertEquals(bestChain(b, 1000), null);
  const a = answered(b, 500)!;
  checkAnswered(b, a);
  assert(a.margin > 0);
});

test("a proved bound is where the exact search starts", () => {
  const asked: number[] = [];
  const answer = (beta: number) => (asked.push(beta), beta <= 20 ? 20 : 19);
  assertEquals(mtd(50, (b) => (answer(b) >= b ? 20 : b - 1), 16), { lo: 20, hi: 20 });
  assertEquals(asked[0], 17, "first: anything better than 16?");
});

test("of two first turns that answer everything, the one that wins by more is kept", () => {
  for (const pits of [[3, 0, 3, 1, 0, 3, 0, 0], [1, 0, 3, 1, 3, 1, 0, 0], [1, 2, 3, 1, 3, 3, 0, 0]]) {
    const b: Board = { n: 3, pits, mover: 0 }, a = answered(b, 50)!;
    checkAnswered(b, a);
    assertEquals(a.margin, solve(b).lo);
  }
});

test("a board the second player wins has no first turn that answers everything", () => {
  assertEquals(answered(newBoard(1, 4), 100), null);
  assertEquals(answered(newBoard(3, 5), 100), null);
});

test("every saved winning chain replays to the margin it claims, within the board's bounds", () => {
  const read = (f: string) => JSON.parse(readFileSync(new URL(`../lab/results/${f}`, import.meta.url), "utf8"));
  const cells = read("solved-boards.json") as { pits: number; seeds: number; lo: number; hi: number }[];
  const proofs = read("winning-chains.json") as { pits: number; seeds: number; chain?: Chain; answered?: Answered }[];
  assert(proofs.length > 0);
  for (const p of proofs) {
    const b = newBoard(p.pits, p.seeds), cell = cells.find((c) => c.pits === p.pits && c.seeds === p.seeds)!;
    if (p.chain) checkChain(b, p.chain);
    else checkAnswered(b, p.answered!);
    const margin = p.chain?.margin ?? p.answered!.margin;
    assert(margin <= cell.lo && cell.lo <= cell.hi, `${p.pits}x${p.seeds}`);
  }
});
