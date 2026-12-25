/**
 * Looks for winning chains (chains.ts) on every board the full solver left open, and raises the
 * bounds in lab/results/solved-boards.json with what they prove. The lines themselves go to
 * lab/results/winning-chains.json, and tests/chains_test.ts replays every one.
 *
 *   node lab/solve/prove.ts [--width 60000] [--boards 10x6,8x7]
 *
 * Then `npm run solve -- --budget ...` carries on from the raised bounds towards exact answers.
 */
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { constants, setPriority } from "node:os";
import { answered, type Answered, bestChain, type Chain } from "./chains.ts";
import type { Cell } from "./grid.ts";
import { newBoard } from "./solver.ts";

export type Proof = { pits: number; seeds: number } & ({ chain: Chain } | { answered: Answered });

const CELLS = "lab/results/solved-boards.json", PROOFS = "lab/results/winning-chains.json";
const args = process.argv.slice(2);
const flag = (name: string) => (args.includes(`--${name}`) ? args[args.indexOf(`--${name}`) + 1] : undefined);
const width = Number(flag("width") ?? 60_000), only = flag("boards")?.split(",");

setPriority(constants.priority.PRIORITY_BELOW_NORMAL);
const cells: Cell[] = JSON.parse(readFileSync(CELLS, "utf8"));
const proofs: Proof[] = existsSync(PROOFS) ? JSON.parse(readFileSync(PROOFS, "utf8")) : [];
const marginOf = (p: Proof) => ("chain" in p ? p.chain.margin : p.answered.margin);
for (const c of cells) {
  const name = `${c.pits}x${c.seeds}`;
  if (only ? !only.includes(name) : c.lo === c.hi) continue;
  const board = newBoard(c.pits, c.seeds), chain = bestChain(board, width);
  const twoTurns = chain && chain.margin > 0 ? null : answered(board, Math.min(width, 20_000));
  const found = chain && chain.margin > 0 ? { chain } : twoTurns ? { answered: twoTurns } : null;
  if (!found) {
    console.log(`${name}: no winning chain found`);
    continue;
  }
  const proof: Proof = { pits: c.pits, seeds: c.seeds, ...found };
  const old = proofs.findIndex((p) => p.pits === c.pits && p.seeds === c.seeds);
  if (old < 0) proofs.push(proof);
  else if (marginOf(proof) > marginOf(proofs[old])) proofs[old] = proof;
  c.lo = Math.max(c.lo, marginOf(proof));
  proofs.sort((a, b) => a.pits - b.pits || a.seeds - b.seeds);
  writeFileSync(CELLS, JSON.stringify(cells, null, 1));
  writeFileSync(PROOFS, JSON.stringify(proofs));
  console.log(`${name}: the first player wins by at least ${marginOf(proof)} of ${2 * c.pits * c.seeds}`);
}
