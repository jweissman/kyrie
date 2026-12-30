import { describe, expect, it } from 'bun:test';
import { SheetCensus } from '../../scripts/sheet-census';
import { Content } from '../../src/content';
import { ItemCatalog } from '../../src/item-catalog';
import { Checks } from '../../src/rules/checks';
import { CombatProjection } from '../../src/combat-projection';
import { Effects } from '../../src/effects';
import { CharacterSheets } from '../../src/presentation/character-sheet';

// The sheet census (scripts/sheet-census.ts; the owner, 1 December: "character sheets out"): (a) every difference in
// the engine that makes a difference also makes one on the character sheet; (b) everything on the sheet is read by
// something. Both counted over one small life varied an input at a time, each count held by its ratchet
// (ratchets.json), which only falls.
describe('the sheet census', () => {
  const census = SheetCensus.census(), now = SheetCensus.count(census), held = SheetCensus.held();
  it('hides no more differences the rules make than it did (a), nor shows more that nothing reads (b)', () => {
    expect(census.inputs).toBeGreaterThan(400);
    expect(now.hidden).toBeLessThanOrEqual(held.hidden);
    expect(now.dead).toBeLessThanOrEqual(held.dead);
    expect(now.unread).toBeLessThanOrEqual(held.unread);
  });
  it('shows penalties to blows, sight and missile cover', () => {
    const hidden = census.hidden.flatMap(h => h.readings);
    for (const key of ['missChance', 'weaponPenalty', 'noMissiles', 'rangedConcealment', 'seeInvisible']) {
      expect(hidden).not.toContain('mod:' + key);
    }
  });
  it('shows the penalty a stun gives to combat rolls', () => {
    const stunned = SheetCensus.vary(SheetCensus.subject(), { kind: 'condition', id: 'stun' });
    expect(SheetCensus.rows(stunned)['fighting:Combat rolls']).toBe('-2 on the d20');
  });
  it('shows lost actions and lost spellcasting on the sheet', () => {
    const hidden = census.hidden.filter(h => h.readings.some(r => ['mod:noActions', 'mod:noSpellcasting'].includes(r)));
    expect(hidden).toEqual([]);
    const changed = SheetCensus.vary(SheetCensus.subject(), { kind: 'condition', id: 'sheep_form' });
    expect(SheetCensus.rows(changed)['fighting:Restrictions']).toBe('cannot act, cannot cast spells');
  });
  it('shows on the sheet a perk\'s initiative, a save of one kind, a blow\'s bonus and the armour class itself', () => {
    const hidden = new Map(census.hidden.map(h => [h.input, h.readings]));
    for (const input of ['perk tactician', 'perk far_seeing', 'perk single_mind', 'quality dexterity']) {
      const shown = (hidden.get(input) ?? []).filter(r => /^(initiative|ac|save:(charm|insanity))$/.test(r));
      expect({ input, hidden: shown }).toEqual({ input, hidden: [] });
    }
  });
});

describe('a quality a perk raises (OR-6099)', () => {
  it('is read by a field check as by a fight, and counted once', () => {
    const catalog = ItemCatalog.canon, made = new Content('or-6099').createCreature(catalog, 'mage',
      { raceId: 'human', classId: 'mage' });
    const plain = { ...made, base: { ...made.base, intelligence: 11 } };
    const studious = { ...plain, traits: [...plain.traits ?? [], 'quick_study'] };
    expect(catalog.quality(studious, 'intelligence')).toBe(12);
    expect(Checks.total(catalog, studious, 'lore')).toBe(Checks.total(catalog, plain, 'lore') + 1);
    expect(Effects.scores(CombatProjection.fighter(catalog, studious, 'fighters')).intelligence).toBe(12);
    // And the sheet's check figure for the quality is the one the check reads.
    CharacterSheets.keeping = false;
    try {
      expect(CharacterSheets.sheet(catalog, studious).qualities.find(q => q.id === 'intelligence')!.check).toBe(1);
    } finally { CharacterSheets.keeping = true; }
  });
});
