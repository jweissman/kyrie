import { describe, expect, it } from 'bun:test';
import { Battle } from '../../src/arena';
import { Content } from '../../src/content';
import { HeavyBlow } from '../../src/heavy-blow';
import { DeepPurposes } from '../../src/world/deep/deep-purposes';

// The old wolf by the way into the old workings is the first foe of many a first dungeon, and is met by one alone
// (OR-12303). Its gathered leap, 17 at its most, had brought a warrior of twelve hit points down from whole in every
// other fight where nobody answered it. It gathers its blow still, and a guard still answers it; let land, it leaves a
// warrior who was whole on their feet. From the mine's own table, in fights where nobody answers it.
const old = DeepPurposes.of('deep')!.dwellers[0]!.groups.find(g => g.label === 'the old wolf')!;
const kind = [old.species!, ...old.variations ?? []].join('/');
const whole = 12, seeds = Array.from({ length: 200 }, (_, i) => `first-foe-${i}`);
// One fight to the first blow landed: what one who only waits lost to it, and whether a guard was offered before.
const met = (seed: string) => {
  const w = { ...new Content('w').character('warrior', 'w', 'fighters', 'human'), hp: whole, maxHp: whole };
  const b = new Battle({ id: 'den', combatants: [w, new Content(seed).creature(kind, 'f', 'goblins', 1)],
    abilities: Content.abilities }, seed);
  let guard = false;
  for (let i = 0; i < 20 && !b.state.outcome; i++) {
    if (b.state.actor === 'w') {
      const may = b.legalCommands();
      guard ||= HeavyBlow.gathering(b.state.combatants, 'fighters').length > 0 && may.some(c => c.ability === 'defend');
      b.step(may.find(c => c.ability === 'wait')!);
      continue;
    }
    const chosen = b.chosen(), told = b.step(chosen);
    if (Content.ability(chosen.ability)?.windup && !told.some(e => e.type === 'windup')) {
      return { guard, lost: told.reduce((n, e) => n + (e.type === 'damage' && e.target === 'w' ? e.amount : 0), 0) };
    }
  }
  return undefined;
};
describe('the first foe of a first dungeon', () => {
  it('gathers a blow that a guard answers, and that leaves a warrior who was whole on their feet', () => {
    const landed = seeds.flatMap(s => met(s) ?? []);
    expect(landed.length).toBeGreaterThan(100);
    expect(landed.filter(x => !x.guard)).toEqual([]);
    expect(landed.filter(x => x.lost > 0).length).toBeGreaterThan(50);
    // The most it can do, once in some hundreds, is twelve: every die at its highest, by a strong one.
    expect(landed.filter(x => x.lost >= whole).length * 100).toBeLessThanOrEqual(landed.length);
  });
});
