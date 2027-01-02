import { describe, expect, it } from 'bun:test';
import { PackTelling } from '../src/presentation/pack-told';
import { HallPack } from '../src/survival/hall-pack';

// What the mage of the hall wears and carries (OR-14294): one Creature of the engine's, its things put on and taken off
// by the game's own acts, and the page told all it shows.
describe('the pack of the hall\'s mage', () => {
  const told = (...wears: string[]) => {
    const telling = new PackTelling(HallPack.mage()), id = (kind: string) =>
      telling.pack.things.find(i => i.definition === kind)!.id;
    const not = wears.map(kind => telling.does({ wears: id(kind) }));
    const number = (of: string) => telling.told.numbers.find(n => n.id === of)!;
    return { telling, id, not, number, at: (cell: string) => telling.told.cells.find(c => c.cell === cell)!.thing };
  };
  it('has each number read from the creature, and says what made it', () => {
    const { number } = told('ring_of_protection', 'bracers_of_defense', 'singing_stone');
    expect(number('armour')).toMatchObject({ value: '4',
      made: 'Armour class 4: 10, Dexterity +1, Bracers of Defence −5, Ring of Protection −2.' });
    expect(number('harm')).toMatchObject({ value: '2 × 1d4+2', note: 'Magic Missile, force, on each of up to 9',
      made: expect.stringContaining('Singing Stone +1') });
  });
  it('tells beforehand what the numbers would be, and so they are', () => {
    const { telling, id, number } = told(), { would } = telling.told.things[id('cloak_of_swiftness')]!;
    expect(would['']).toEqual({ armour: '10', pace: '122%' });
    telling.does({ wears: id('cloak_of_swiftness') });
    expect([number('armour').value, number('pace').value]).toEqual(['10', '122%']);
    telling.does({ doffs: id('cloak_of_swiftness') });
    expect([number('armour').value, number('pace').value]).toEqual(['11', '102%']);
  });
  it('takes off for a third ring the one that was pointed at, and the other keeps its hand', () => {
    const { telling, id, at } = told('ring_of_protection', 'ring_of_minor_protection');
    const [major, minor, fire] = ['ring_of_protection', 'ring_of_minor_protection', 'ring_of_fire_resistance'].map(id);
    expect(telling.told.things[fire!]!.off).toEqual([major!, minor!]);
    telling.does({ wears: fire!, off: major! });
    expect([at('ring'), at('ring-2')]).toEqual([fire, minor]);
  });
  it('says in the act\'s own words why a thing may not be worn, and changes nothing', () => {
    const { telling, id, not, at } = told('longsword'), sword = telling.told.things[id('longsword')]!;
    expect(not).toEqual(['The mage is not proficient with longsword']);
    expect([sword.not, sword.would]).toEqual([not[0], {}]);
    expect(at('weapon')).toBe(id('staff'));
  });
  it('says what raised the pace, and what halves it', () => {
    expect(told('boots_of_speed', 'cloak_of_swiftness').number('pace').made)
      .toBe('Pace 127%: 100, levels +2, Cloak of Swiftness +20, Boots of Speed +5.');
    const laden = new PackTelling(HallPack.mage(['greater_boots_of_speed', ...Array<string>(4).fill('plate')]));
    laden.does({ wears: laden.pack.things.find(i => i.definition === 'greater_boots_of_speed')!.id });
    expect(laden.told.numbers.find(n => n.id === 'pace')!.made)
      .toMatch(/^Pace 56%: 100, levels \+2, Greater Boots of Speed \+10, and half of that, carrying \d+ of \d+\.$/);
  });
  it('tells beforehand what a charm would do in each socket, or why it cannot, and then the spell says it', () => {
    const { telling, id } = told(), needle = id('long_needle'), spell = (n: number) => telling.told.spells[n]!;
    telling.does({ wears: 'spell:burning_hands' });
    const { at } = telling.told.things[needle]!;
    expect(at!['socket-0']).toEqual({ does: 'Magic Missile: 2 at once, each 1d4 + 1 force. '
      + 'Goes on through to the next behind.' });
    expect(at!['socket-1']!.not).toContain('there is no one shot for the Long Needle to send on');
    expect(telling.does({ wears: needle, at: 'socket-1' })).toBe(at!['socket-1']!.not!);
    expect(spell(1).charm).toBeUndefined();
    telling.does({ wears: needle });
    expect([spell(0).charm, spell(0).charms.map(c => c.says)]).toEqual([needle, ['Goes on through to the next behind.']]);
    // And so does the signature, which is the same missiles.
    expect(spell(4).charms).toEqual(spell(0).charms);
    telling.does({ doffs: needle });
    expect([spell(0).charm, telling.told.pack.includes(needle)]).toEqual([undefined, true]);
  });
  it('has the spells a mage of its level can cast, each in one slot, and the missile stays in the first', () => {
    const { telling } = told(), names = () => telling.told.spells.slice(0, 4).map(s => s.name);
    for (const spell of ['web', 'flaming_sphere', 'force_shield']) { telling.does({ wears: `spell:${spell}` }); }
    expect(names()).toEqual(['Magic Missile', 'Web', 'Flaming Sphere', 'Shield']);
    telling.does({ wears: 'spell:burning_hands', at: 'spell-1' });
    expect(names()).toEqual(['Magic Missile', 'Burning Hands', 'Flaming Sphere', 'Shield']);
    expect(telling.told.pack).toContain('spell:web');
    expect(telling.does({ doffs: 'spell:magic_missile' })).toBe('Magic Missile stays where it is');
  });
});
