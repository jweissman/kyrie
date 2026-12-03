import { describe, expect, it } from 'bun:test';
import { Content } from '../../../src/content';
import { Effects } from '../../../src/effects';
import { Fighting } from '../../../src/rules/fighting';
import { FieldUse } from '../../../src/campaign/field-use';
import { MechanicsText } from '../../../src/presentation/mechanics-text';
import traits from '../../../data/catalog/orsino/traits.json';

// The lineage gifts shown at creation do what they say (the content-wiring audit's first rank, 3 December): a human's
// Fast Learner and the Inquisitive Mind of lizardfolk and birdfolk learn a tenth faster; the catfolk's Not How I
// Remember It throws a natural 1 again. They had been listed as unsupported, shown, and done nothing.
const life = (ancestry: string) => new Content(`gift-${ancestry}`).character('warrior', 'w', 'fighters', ancestry);
type Entry = { modifiers: Record<string, unknown>; unsupported?: object };
const table = (traits as { traits: Record<string, Entry> }).traits;

describe('Character › Lineage gifts that do what they say', () => {
  it('are executable, as the catalog generates them', () => {
    for (const id of ['adaptable', 'curious', 'lucky']) { expect(table[id]!.unsupported).toBeUndefined(); }
    expect(table.adaptable!.modifiers).toEqual({ xpMultiplier: 1.1 });
    expect(table.lucky!.modifiers).toEqual({ rerollNaturalOnes: true });
  });
  it('a human, a lizardfolk and a birdfolk learn a tenth more from the same deed; a dwarf does not', () => {
    expect(FieldUse.learned(life('human'), 100)).toBe(110);
    expect(FieldUse.learned(life('lizardfolk'), 100)).toBe(110);
    expect(FieldUse.learned(life('birdfolk'), 50)).toBe(55);
    expect(FieldUse.learned(life('dwarf'), 100)).toBe(100);
  });
  it('a catfolk throws a natural 1 again, once, and its odds of landing a blow say so', () => {
    const cat = Effects.combatant(life('catfolk')), dwarf = Effects.combatant(life('dwarf'));
    expect(cat.modifiers.rerollNaturalOnes).toBe(true);
    expect(dwarf.modifiers.rerollNaturalOnes).toBeUndefined();
    const thrown = (faces: number[]) => () => faces.shift()!;
    expect(Fighting.d20(thrown([1, 14]), cat.modifiers)).toBe(14);
    expect(Fighting.d20(thrown([1, 1, 14]), cat.modifiers)).toBe(1);
    expect(Fighting.d20(thrown([1, 14]), dwarf.modifiers)).toBe(1);
    const foe = Effects.combatant(new Content('gift-foe').creature('wolf', 'f', 'goblins', 1));
    let landed = 0;
    for (let a = 1; a <= 20; a++) {
      for (let b = 1; b <= 20; b++) { if (Fighting.attack(cat, foe, thrown([a, b])).success) { landed++; } }
    }
    expect(Fighting.chance(cat, foe)).toBeCloseTo(landed / 400, 5);
    expect(Fighting.chance(cat, foe)).toBeGreaterThan(Fighting.chance({ ...cat, modifiers: {} }, foe));
  });
  it('is said plainly where its modifiers are told', () => {
    expect(MechanicsText.modifiers({ xpMultiplier: 1.1, rerollNaturalOnes: true }))
      .toEqual(['throws a natural 1 again', 'learns 10% faster']);
  });
});
