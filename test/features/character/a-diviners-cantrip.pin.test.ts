import { describe, expect, it } from 'bun:test';
import { Content } from '../../../src/content';
import { Traits } from '../../../src/ports/traits';
import { SpellSelection } from '../../../src/rules/spell-selection';
import { Advancement } from '../../../src/rules/advancement';
import { ItemCatalog } from '../../../src/item-catalog';
import abilities from '../../../data/catalog/orsino/abilities.json';
import conditions from '../../../data/catalog/orsino/conditions.json';

// Focus and its kin carry a slot bonus Orsino declares and never executes (the content-wiring audit's third and fourth
// ranks, 3 December): it had held back six spells and techniques whose every other part Kyr runs, a diviner's only
// cantrip among them, so a diviner began with none. Kyr omits the slot bonus, as Orsino in effect does; the feat that
// is nothing but it, Focused Casting, is then no choice, and is not offered.
type Entry = { unsupported?: object; omits?: Record<string, string> };
const spells = (abilities as { abilities: Record<string, Entry> }).abilities;
type Status = Entry & { modifiers: Record<string, unknown> };
const statuses = (conditions as { conditions: Record<string, Status> }).conditions;

describe('Character › A diviner\'s cantrip', () => {
  it('the foretellings, Divine Power and Chant are executable; focus keeps all it does but the slots', () => {
    for (const id of ['minor_foretelling', 'foretelling', 'greater_augury', 'foresight', 'divine_power', 'chant']) {
      expect([id, spells[id]!.unsupported]).toEqual([id, undefined]);
    }
    expect(statuses.focus!.omits!.bonusSpellSlots).toContain('never executes');
    expect(statuses.focus!.modifiers).toMatchObject({ toHit: 2, bonusSpellDC: 2, saves: { magic: 3 } });
  });
  it('a diviner begins knowing Minor Foretelling', () => {
    expect(SpellSelection.plan(Traits.of('diviner')!).cantrips)
      .toEqual(['count_the_teeth', 'detect_magic', 'minor_foretelling', 'read_magic']);
  });
  it('a mage is not offered Focused Casting, which would do nothing', () => {
    const c = new Content('focused').createCreature(ItemCatalog.canon, 'm', { raceId: 'human', classId: 'mage' });
    expect(Advancement.inert(Traits.of('mana_focusing')!)).toBe(true);
    expect(Advancement.offered(c)).not.toContain('mana_focusing');
  });
});
