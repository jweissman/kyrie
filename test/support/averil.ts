import type { MemberRow } from '../../src/presentation/screen-types';
import type { DoesRow } from '../../src/presentation/does-rows';

// A character's sheet says the same of them in both dresses (OR-11909: the Spectrum, the site's own dress, had drawn
// the qualities, the skills and one number, and nobody there could read their armour class, how many spells were left,
// what a perk or a sign lets them do, or what a point of Dexterity would change).
export class Averil {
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
