import { describe, expect, it } from 'bun:test';
import { Battle } from '../../src/arena';
import { Content } from '../../src/content';

// The grey render of the old workings strikes twice a turn, and gathers a blow that tears, as the SRD's gray render
// rends what it has bitten (OR-12302). By one blow a turn it had cost the first-level companies of s4 under a tenth of
// their hit points however it was fought, and the page had called it slight. Read here in fights where nobody answers
// it: its first three turns against one who waits (three hit points of harm on the mean, where it had been two).
const seeds = Array.from({ length: 40 }, (_, i) => `render-${i}`);
const fight = (seed: string) => {
  const w = { ...new Content('w').character('warrior', 'w', 'fighters', 'human'), hp: 200, maxHp: 200 };
  const b = new Battle({ id: 'den', combatants: [w, new Content(seed).creature('grey_render', 'f', 'goblins', 1)],
    abilities: Content.abilities }, seed);
  const did: string[][] = [];
  let lost = 0, own = false;
  for (let turns = 0; turns < 3 && !b.state.outcome;) {
    if (b.state.actor === 'w') {
      b.step(b.legalCommands().find(c => c.ability === 'wait')!);
      own = false; turns++;
      continue;
    }
    const chosen = b.chosen();
    if (!own) { did.push([]); own = true; }
    did.at(-1)!.push(chosen.ability);
    lost += b.step(chosen).reduce((n, e) => n + (e.type === 'damage' && e.target === 'w' ? e.amount : 0), 0);
  }
  return { did, lost };
};
describe('a grey render', () => {
  it('strikes twice a turn, and gathers a blow that can be answered', () => {
    const fights = seeds.map(fight), turns = fights.flatMap(f => f.did);
    const mean = fights.reduce((n, f) => n + f.lost, 0) / fights.length;
    // A turn of one deed is one spent rearing up; every other has two.
    expect(turns.filter(t => t.length === 1 && t[0] !== 'maul')).toEqual([]);
    expect(turns.some(t => t.join() === 'maul,melee')).toBe(true);
    expect(mean).toBeGreaterThan(2.5);
  });
});
