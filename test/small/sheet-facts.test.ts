import { describe, expect, it } from 'bun:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import type { MemberRow, Screen } from '../../src/presentation/screen-types';
import type { DoesRow } from '../../src/presentation/does-rows';
import { SheetFacts } from '../../src/frame/sheet-facts';
import { CharacterSheet } from '../../src/frame/character-sheet';
import { CharacterPage } from '../../web/reader/character-page';
import { ZxSides } from '../../web/reader/spectrum/zx-sides';

// A character's sheet says the same of them in both dresses (OR-11909: the Spectrum, the site's own dress, had drawn
// the qualities, the skills and one number, and nobody there could read their armour class, how many spells were left,
// what a perk or a sign lets them do, or what a point of Dexterity would change).
class Averil {
  static readonly spell = { id: 'burning_hands', name: 'burning hands', kind: 'spell', level: 1, dice: '1d4 fire', average: 2.5,
    cost: 'a first-level slot', left: 2, dc: 15, from: 'book', text: 'Fire.' } as DoesRow;
  static readonly member = { id: 'averil', name: 'Averil', line: 'elf mage', level: 1, hp: 3, maxHp: 6, mana: 0, maxMana: 0, acts: [],
    conditions: ['weary'], boons: ['lit by a torch'], background: 'Sage', experience: 40,
    development: { left: 1, options: [{ kind: 'quality', id: 'dexterity', name: 'Dexterity', text: '15 → 16',
      changes: ['Armour class 6 → 5'], opens: ['the narrow stair'], command: 'raise_quality(averil, dexterity)' }] },
    sheet: { qualities: [], skills: [{ id: 'lore', name: 'Lore', text: '', from: '', check: 5, sure: true },
      { id: 'light', name: 'A lit torch', text: '', from: '', means: true }],
    saves: [{ label: 'x', value: '', line: 'CON save +2', against: 'poison' }],
    fighting: [{ label: 'To evade', value: '18 or more avoids a hit' }, { label: 'Armour', value: '7' }],
    battle: { armour: 7, worn: 'clothing' }, worn: [], burden: { said: '' },
    does: [Averil.spell, { ...Averil.spell, id: 'sandstorm', name: 'sandstorm', level: 3, yet: true }],
    spellcasting: { dc: 13, levels: [{ level: 1, ready: 1, spent: 1, slots: [
      { id: 'a', name: 'Burning Hands', ready: true }, { id: 'b', name: 'Sleep', ready: false }] }] },
    perks: [{ name: 'Fence', lets: 'Sells what others will not buy.' }],
    specialty: { name: 'Evoker', about: 'You call fire.', of: 'evocation', prayers: false },
    born: { sign: 'The Fox', gifts: ['Sly: hard to follow.'] }, heart: { name: 'inventor', line: 'You can mend a lock.' },
    persona: { told: 'Averil keeps a dagger close.', like: '', words: [] } } } as unknown as MemberRow;
}

describe('A character\'s sheet, in both dresses', () => {
  const m = Averil.member, said = SheetFacts.read(m).map(f => SheetFacts.line(f));
  it('says all of them once, in sentences', () => {
    expect(said).toEqual(['Armour class 7, clothing.',
      'Knows lore (never fails).', 'Holds a lit torch.', 'Saves: CON save +2, against poison.',
      'To evade: 18 or more avoids a hit.', 'Spells resisted at DC 13.',
      'First level: 1 of 2 ready: Burning Hands; Sleep, spent.', 'Not yet: sandstorm (third level).',
      'Fence. Sells what others will not buy.', 'Evoker. You call fire. Averil\'s first spells are of evocation.',
      'Born under the Fox. Sly: hard to follow.', 'An inventor at heart. Can mend a lock.',
      'Once a sage.', 'Averil keeps a dagger close.']);
    expect(ZxSides.known(m, 'read').map(l => l.text)).toEqual(said);
    expect(ZxSides.known(m, 'quality:dexterity')).toEqual([]);
  });
  it('says how they stand, what holds them and what helps them, and what follows for the fallen', () => {
    expect(ZxSides.who(m)[0]!.text).toBe('elf mage, weary, lit by a torch');
    expect(SheetFacts.stands({ ...m, conditions: [], boons: [], fallen: 'dead by dawn' })).toBe('elf mage, dead by dawn');
  });
  it('gives an act its figures on the page of its rule, its own difficulty only where the spells\' is another', () => {
    expect(ZxSides.known(m, 'act:burning_hands').map(l => l.text))
      .toEqual(['1d4 fire, 2.5 on average, DC 15, a first-level slot, 2 left today.']);
    expect(SheetFacts.act(Averil.spell, 15)).not.toContain('DC');
  });
  it('says on the row that spends a development what it would change and open', () => {
    const rows = CharacterSheet.character({ party: [m], items: [], unplaced: [] } as unknown as Screen)
      .find(s => s.id === 'development')!.choices;
    expect(rows.map(r => r.about)).toEqual(['15 → 16. Armour class 6 → 5. Opens the narrow stair.']);
    const painted = renderToStaticMarkup(createElement(CharacterPage.Development, { member: m }));
    for (const s of ['15 → 16', 'Armour class 6 → 5', 'Opens the narrow stair']) { expect(painted).toContain(s); }
  });
  it('sets its first words apart on the painted page, from the same telling', () => {
    expect(renderToStaticMarkup(createElement(CharacterPage.Build, { member: m })))
      .toContain('<b>Born under the Fox.</b> Sly: hard to follow.');
  });
});
