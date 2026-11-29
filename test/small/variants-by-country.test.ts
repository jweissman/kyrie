import { describe, expect, it } from 'bun:test';
import { Canon } from '../../src/canon/canon';
import { Content } from '../../src/content';
import { CreatureVariants } from '../../src/creature-variants';
import { ItemCatalog } from '../../src/item-catalog';
import { Challenge } from '../../src/world/challenge';
import { Draw } from '../../src/world/land/draw';
import { Parties } from '../../src/world/parties';
import { RegionEcology } from '../../src/world/region-ecology';

// A beast bred in its country (the owner, 29 November: "is there a variant for each terrain?"): every habitat lays a
// variation of the country on what dens there by its hint (a greenwood wolf in the wood, a moor hare on the heath),
// each with what it does in a fight; and the axis of challenge (lesser, greater, dread) spans a kind's danger, a
// lesser one in the tame country and the greater and the dread only where a budget is spent on them (the deep's
// parties, by depth), so that what is fielded is as dangerous as the place asks and no more.
describe('the variations of the country', () => {
  const wolf = { species: 'wolf', count: 2, label: 'the wolves', role: 'a wolf', nature: 'wild' };
  const laid = (habitat: string, n = 60) => new Set(Array.from({ length: n }, (_, i) =>
    RegionEcology.varied(wolf, { habitat, climate: 'temperate' }, new Draw(`den${i}`)).variations ?? []).flat());
  it('lays a variation of its country on what dens in every habitat', () => {
    const country = Object.entries(CreatureVariants.variations).filter(([, v]) => ['region', 'haunt'].includes(v.axis));
    for (const habitat of Object.keys(Canon.habitats)) {
      const fits = country.filter(([, v]) => v.hint && v.hint.includes(`'${habitat}'`));
      expect(`${habitat} ${fits.length > 0}`).toBe(`${habitat} true`);
    }
    expect(laid('wood').has('woodland')).toBe(true);
    expect(laid('heath').has('woodland')).toBe(false);
    expect(laid('heath').has('moorbred')).toBe(true);
  });
  it('gives what it lays a body that fights by it', () => {
    const made = new Content('x').createCreature(ItemCatalog.canon, 'w', { raceId: 'wolf', variations: ['woodland'] }, 'w');
    expect(made.traits).toContain('leaf_shadowed');
    expect(Canon.traits.leaf_shadowed!.modifiers).toEqual({ evasion: 1 });
    expect(CreatureVariants.called('a wolf', ['woodland'])).toBe('a greenwood wolf');
  });
});

describe('the axis of challenge', () => {
  it('spans a kind\'s danger: lesser, the kind, greater, dread', () => {
    const span = ['wolf/lesser', 'wolf', 'wolf/greater', 'wolf/paragon'].map(k => Challenge.of(k));
    expect([...span].sort((a, b) => a - b)).toEqual(span);
    expect(new Set(span).size).toBe(4);
    expect(Canon.creature('wolf/paragon').name).toBe('Dread wolf');
  });
  it('lays the greater only where a budget is spent on it, and within it', () => {
    const where = { habitat: 'cave', climate: 'temperate', depth: 2 };
    const den = Array.from({ length: 200 }, (_, i) => new Draw(`d${i}`)).flatMap(d =>
      CreatureVariants.fittingFor(Canon.creature('wolf'), where, () => d.next()));
    expect(den.some(v => (CreatureVariants.variations[v]!.challenge ?? 1) > 1)).toBe(false);
    const parties = Array.from({ length: 300 }, (_, i) => Parties.compose({ habitats: ['wood', 'fells'], challenge: 3,
      draw: new Draw(`p${i}`), company: 1, depth: 2 })).filter(p => p && !p.overwhelming);
    const members = parties.flatMap(p => p!.members);
    const varied = members.filter(m => m.variations?.some(v => ['greater', 'paragon'].includes(v)));
    expect(varied.length).toBeGreaterThan(0);
    for (const p of parties) {
      const spent = p!.members.reduce((n, m) => n + m.count * Challenge.of([m.species, ...m.variations ?? []]
        .join('/'), m.level), 0);
      expect(spent).toBeLessThanOrEqual(2 * 3 / 4 + 1e-9);
    }
  });
  it('lays nothing of challenge on a party at the first level of the deep', () => {
    const parties = Array.from({ length: 100 }, (_, i) => Parties.compose({ habitats: ['wood'], challenge: 2,
      draw: new Draw(`q${i}`), company: 1, depth: 0 }));
    expect(parties.flatMap(p => p?.members ?? []).some(m => m.variations?.some(v =>
      CreatureVariants.variations[v]!.axis === 'challenge'))).toBe(false);
  });
});
