import { describe, expect, it } from 'bun:test';
import { availableParallelism } from 'node:os';
import { EconomyLoop } from '../scripts/economy-loop';
import { FreshSeeds } from '../src/world/fresh-seeds';

// Something worth saving for (OR-5443; doc/design/economy-1201.md (archived: docs-prune-2026-12-28)): the Company's old
// hand, at the board's fire from the first return, says her price (300 coin, TownReturn.fee), and is taken on only once
// the purse holds it.
// The careful player makes five expeditions with the hire, and without it those from where she is taken on (what came
// before is one life's: OR-13824), on every life of s0 to s20 begun in the reference game's town (elsewhere no
// expeditions are made: QuantityStaging.begins): a sample fixed in advance, and never chosen again for what it reads.
// The claims are of the lives that take her on, together:
// the trips after bring home more with her than without, the company falls on no more of them, and the coin is spent
// where without her it piles up. Never of one life, whose two or three trips are its dice: until 25 December four lives
// were read here (s5, s9, s10 and s13, before them s1, s5 and s9), and each time a walk of the first town moved by an
// act, one of them no longer qualified.
// (Read on 25 December: seventeen of the twenty-one begin in the reference town, nine take her on, and the trips after
// bring those nine 2,226 coin with her against 1,206 alone.)
// Played each week and by no night (test/lanes.json), a process to a life, as many at once as the machine has hands
// for.
// Each night test/small/expedition-hands holds that she is taken on once the purse has her price, and not before.
// Keep the town's actual asking price pinned independently of the buyer's budget.
const price = 300;
const seeds = Array.from({ length: 21 }, (_, i) => `s${i}`).filter(s => FreshSeeds.referenced(s));
type Life = Awaited<ReturnType<typeof EconomyLoop.hire>> & { seed: string };
const life = async (seed: string): Promise<Life> => {
  const run = Bun.spawn(['bun', 'scripts/economy-loop.ts', '--hire', seed, String(price)], { stdout: 'pipe', stderr: 'inherit' });
  const said = (await new Response(run.stdout).text()).split('\n').find(l => l.startsWith('hire: '));
  if (!said) { throw new Error(`${seed} told nothing of its trips (exit ${await run.exited})`); }
  return { seed, ...JSON.parse(said.slice(6)) as Omit<Life, 'seed'> };
};
const all = async (): Promise<Life[]> => {
  const left = [...seeds], done: Life[] = [];
  const hand = async () => { for (let s = left.shift(); s; s = left.shift()) { done.push(await life(s)); } };
  await Promise.all(Array.from({ length: Math.min(3, availableParallelism()) }, hand));
  return done.sort((a, b) => seeds.indexOf(a.seed) - seeds.indexOf(b.seed));
};
// The trip she is taken on at: the one that pays her price, and the traveller's six coins beside it where one waits at
// the house, who comes along in both lives (QuantityHands).
const from = (l: Life) => l.hired.findIndex(r => (r.spent.hand ?? 0) >= price);
const sum = (ns: number[]) => ns.reduce((n, x) => n + x, 0);
const brought = (rs: Life['hired']) => sum(rs.map(r => EconomyLoop.total(r.earned)));
let bought: Life[] = [];
describe('something in the first town worth saving for', () => {
  it('is saved for, bought, and changes the expedition after', async () => {
    bought = (await all()).filter(l => from(l) >= 0);
    console.log(bought.map(l => `${l.seed}: taken on at trip ${from(l) + 1}; after, ${brought(l.hired.slice(from(l)))} `
      + `coin with her, ${brought(l.alone.slice(from(l)))} alone`).join('\n'));
    // Within the reach of a good many lives, not of one lucky one: a quarter of them at the least.
    expect(bought.length).toBeGreaterThan(5);
    // Saved for, not earned in one: the middling trip before her hire brings home less than half her price.
    const before = bought.flatMap(l => l.hired.slice(0, from(l)).map(r => EconomyLoop.total(r.earned)));
    expect(before.sort((x, y) => x - y)[Math.floor(before.length / 2)]!).toBeLessThan(price / 2);
    // And worth it: from her hire on, the trips bring home more than alone, and the company falls on no more of them.
    const [hers, alone] = [bought.flatMap(l => l.hired.slice(from(l))), bought.flatMap(l => l.alone.slice(from(l)))];
    expect(brought(hers)).toBeGreaterThan(brought(alone));
    expect(hers.filter(r => r.fell).length).toBeLessThanOrEqual(alone.filter(r => r.fell).length);
  }, 3_600_000);
  // Its flatness read against the hire (OR-6800): with something to want, the purse is spent, where without it the coin
  // piles up. When each rung of the town's wares comes within reach, and that no trip buys one out, the world gate
  // reads over eleven lives (scripts/quantity/ladder.ts).
  it('spends what would otherwise pile up (OR-6800)', () => {
    const [hired, alone] = [bought.map(l => EconomyLoop.flat(l.hired)), bought.map(l => EconomyLoop.flat(l.alone))];
    expect(bought.length).toBeGreaterThan(0);
    expect(sum(hired.map(f => f.piled))).toBeLessThan(sum(alone.map(f => f.piled)));
    expect(sum(hired.map(f => f.spent))).toBeGreaterThan(sum(alone.map(f => f.spent)));
  });
});
