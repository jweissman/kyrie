import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';
import { ChoiceList, type Choice } from '../../src/presentation/choice-list';
import { RowSign } from '../../src/presentation/row-sign';
import { TerminalSigns } from '../../src/cli/terminal-signs';

// A clear way to heal and to rest, each marked (the owner's play of 6 December, R2: "a cross for healing, a moon for
// hostels, caves and covered places"; OR-7898): the engine sets the sign on the act's row, a render hint every client
// draws (the page and the Spectrum a glyph, the terminal a character, plain where it has no unicode). Neutral ink,
// never a tone: the row's tone is what it was.
const kyr = `
  Place town "Hythe" is settlement.
  Place green "the green" is room within town at 0, 0 outdoors.
  Place shrine "the shrine" is room within town at 1, 0.
  Place wood "the wood" is room at 2, 0 outdoors.
  Passage door "the shrine door" is door between green and shrine.
  Passage road "the road to the wood" is road between green and wood taking 10 minutes.
  Initially Assert restful(shrine).
  Person ruth "Ruth Coll" at green {
    Role "herbwife". Ancestry human. Peaceable. Pronouns she. Offers healing "stitching and a poultice" for 2 coin.
  }
  Company party "You" of 1 at green.
  Initially Set quantity(party, gold) to 10. Initially Set quantity(party, rations) to 4.
  Goal false.`;
const flat = (cs: readonly Choice[]): Choice[] => cs.flatMap(c => [c, ...flat(c.children ?? [])]);
const signed = (t: Tiny) => flat(ChoiceList.explore(t.screen).flatMap(s => s.choices))
  .filter(c => c.sign).map(c => `${c.sign}: ${c.command?.split('(')[0]}`);
describe('a row\'s sign', () => {
  it('marks a healer\'s care with the cross, a rest and a camp with the moon, and nothing else', async () => {
    const t = await Tiny.start(kyr, { horizon: ['care', 'needs', 'services', 'belongings'],
      party: [{ name: 'Wenna', raceId: 'human', classId: 'warrior' }] });
    expect(signed(t)).toContain('heal: take_healing');
    expect(signed(t).every(s => /^(heal: take_healing)$/.test(s))).toBe(true);
    await t.perform('go(t__door,t__shrine)');
    expect(signed(t)).toContain('rest: rest');
    await t.perform('go(t__door,t__green)');
    await t.perform('go(t__road,t__wood)');
    expect(signed(t)).toContain('rest: camp');
  });
  it('reads a spell of mending, a healing dose, and nothing of a ward', () => {
    expect(RowSign.of('field_spell(party,m1,cure_wounds,m2,here)')).toBe('heal');
    expect(RowSign.of('field_spell(party,m1,shield_of_faith,m2,here)')).toBeUndefined();
    expect(RowSign.of('use_item(party,x__potion,healing_potion,m1,m1)')).toBe('heal');
    expect(RowSign.of('use_item(party,x__fire,alchemist_fire,m1,m1)')).toBeUndefined();
    expect(RowSign.of('take_lodging(party,host,bed,inn)')).toBe('rest');
  });
  it('is drawn by the terminal as the emblem\'s character, or a plain one', () => {
    expect(TerminalSigns.sign('heal', true)).toBe('✚ ');
    expect(TerminalSigns.sign('rest', true)).toBe('☾ ');
    expect(TerminalSigns.sign('rest', false)).toBe('z ');
    expect(TerminalSigns.sign(undefined, true)).toBe('');
  });
});
