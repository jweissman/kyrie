import { describe, expect, it } from 'bun:test';
import { Battle } from '../../../src/battle';
import { Content } from '../../../src/content';
import { CreatureStore } from '../../../src/creature-store';
import type { Creature } from '../../../src/creature';
import { ItemCatalog } from '../../../src/item-catalog';
import { DangerSense } from '../../../src/presentation/danger-sense';
import { DeepPurposes, type DeepGroup } from '../../../src/world/deep/deep-purposes';
import type { Terms } from '../../../src/model';

// Feature pins: see test/features/choice/consequence.pin.test.ts. Conflict › The barrow's first band costs (OR-8129,
// the owner, 9 December: "Combat is quite trivial so we should make sure things are accurate, and maybe increase the
// CR for the existing combats"; doc/architecture/mission-22/beta/fight-budget.md). On a fragment of the rules, no
// world: each band the barrow's first level is written to hold (data/generation/deep/barrow.json, depth 0), at the
// first level, fought to its end by a first-level company of two, both sides by the game's tactics, with the terms its
// temper gives it (Environment.terms: the savage fight to the end, the wary are quick to run), 48 seeded trials a band.
// Two companies: two warriors (the strongest pair a new life makes: the warrior and the ledge's hire) and a warrior
// and a thief (the fragile). The bats, who run before they bite, are no fight and are not counted. Measured 24
// December, the mean share of the company's hit points a fight takes, the strong pair's and the fragile pair's: before
// (Orsino's five rats of two hit points, three wary beetles, three of the mound's dead), the rats 14 and 17 per cent,
// the beetles 8 and 10, the dead 16 and 35; now (the SRD's dire rats, giant fire beetles and human zombies: three of
// rat/midden, two of beetle/fire, mindless and standing, two of zombie/mound), the rats 18 and 22, the beetles 13 and
// 22, the dead 15 and 47, the robbers (three human thieves, as they were) 28 and 45: about a quarter, the DMG's budget
// for a fight at the company's level, and the fragile pair beaten by the dead in 11 of 32, said hard before it.
const trials = 32;
const catalog = ItemCatalog.canon;
const pairs: Record<string, readonly ['warrior', 'warrior' | 'thief']> = { strong: ['warrior', 'warrior'],
  fragile: ['warrior', 'thief'] };
const company = (pair: keyof typeof pairs, seed: string): Creature[] => pairs[pair]!.map((classId, i) =>
  new Content(`${seed}c${i}`).createCreature(catalog, `c${i}`, { classId, raceId: 'human' }));
const band = (g: DeepGroup, seed: string): Creature[] => Array.from({ length: g.count }, (_, i) =>
  new Content(`${seed}f${i}`).createCreature(catalog, `f${i}`, g.species ? { raceId: g.species, level: 1 }
    : { raceId: g.ancestry as never, classId: g.calling as never, level: 1 }));
// As Environment.terms gives them: the savage fight to the end; any other may lose heart, the wary quickly.
const terms = (g: DeepGroup): Terms | undefined => g.temperament === 'savage' ? undefined
  : { morale: true, ...g.temperament === 'wary' ? { skittish: true } : {} };
// The fight as the game sets one up (Battle.encounter), the company on one side and the band on the other.
const battle = (g: DeepGroup, pair: keyof typeof pairs, seed: string): Battle => {
  const ours = company(pair, seed), foes = band(g, seed), t = terms(g);
  return Battle.encounter(new CreatureStore(catalog, [...ours, ...foes]), [...ours.map(c => ({ creatureId: c.id,
    team: 'fighters' as const })), ...foes.map(c => ({ creatureId: c.id, team: 'goblins' as const }))],
  { seed, maxTurns: 200, ...t ? { terms: t } : {} });
};
// The share of the company's hit points one fight to its end takes, both sides by the game's own choice.
const lost = (g: DeepGroup, pair: keyof typeof pairs, seed: string): number => {
  const b = battle(g, pair, seed), ours = b.state.combatants.filter(f => f.team === 'fighters');
  const whole = ours.reduce((n, f) => n + f.maxHp, 0);
  while (!b.state.outcome) { b.step(b.chosen()); }
  const left = b.state.combatants.filter(f => f.team === 'fighters').reduce((n, f) => n + Math.max(0, f.hp), 0);
  return 1 - left / whole;
};
const fought = (g: DeepGroup, pair: keyof typeof pairs) => {
  const xs = Array.from({ length: trials }, (_, t) => lost(g, pair, `${g.label}:${t}`));
  return { mean: xs.reduce((a, b) => a + b, 0) / trials, beaten: xs.filter(x => x >= 1).length,
    said: DangerSense.of(battle(g, pair, `${g.label}:said`)).danger };
};
const middle = (xs: number[]) => xs.toSorted((a, b) => a - b)[Math.floor(xs.length / 2)]!;
const first = DeepPurposes.all.bone!.dwellers.find(r => r.depth === 0)!.groups;
const fights = first.filter(g => g.label !== 'the bats');

describe('Conflict › The barrow\'s first band costs', () => {
  const cost = new Map(fights.map(g => [g.label, { strong: fought(g, 'strong'), fragile: fought(g, 'fragile') }]));
  it('is the SRD\'s dire rats, giant fire beetles and human zombies, not Orsino\'s', () => {
    expect(first.filter(g => g.species).map(g => g.species)).toEqual(['rat/midden', 'bat', 'beetle/fire', 'zombie/mound']);
  });
  it('costs a first-level company about a quarter of its hit points a fight, and every band costs something', () => {
    const cheap = [...cost].filter(([, c]) => c.strong.mean < 0.1 || c.fragile.mean < 0.15).map(([l]) => l);
    expect(cheap).toEqual([]);
    const budget = [...cost].map(([l, c]) => [l, (c.strong.mean + c.fragile.mean) / 2] as const);
    expect(budget.filter(([, m]) => m < 0.15 || m > 0.45).map(([l]) => l)).toEqual([]);
    expect(middle(budget.map(([, m]) => m))).toBeGreaterThanOrEqual(0.2);
  });
  it('says hard or worse of a band that beats the fragile pair one time in four, and fair only of one that seldom does', () => {
    const fragile = [...cost].map(([l, c]) => [l, c.fragile] as const);
    expect(fragile.filter(([, f]) => f.beaten * 4 >= trials && ['slight', 'fair'].includes(f.said)).map(([l]) => l))
      .toEqual([]);
    expect(fragile.filter(([, f]) => f.said === 'fair' && f.beaten * 10 > trials).map(([l]) => l)).toEqual([]);
  });
});
