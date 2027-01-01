import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';
import { AskedRows } from '../support/asked-rows';
import { MenuTree } from '../../src/frame/menu-tree';
import { PlaceQuestion } from '../../src/frame/place-question';
import type { Frame } from '../../src/creation/protocol';

// A wonder told of as found has its row on that page, in the green (OR-11202; the impatient presser of 24 December,
// impatient-presser-v3-5, P57 to P60: "In the rotted pack: gloves of dexterity", and four rows of ways, coins and
// "People ›". The gloves' row was on the sixth page, after a row for each thing carried that could be put in the pack,
// and the player and the judge both took it that no row took them up).
const winze = `
  Place head "the winze head" is room indoors.
  Place foot "the winze foot" is room indoors.
  Place crossing "the crossing" is room indoors.
  Place vent "the vent" is room indoors.
  Passage winze "the winze" is path between head and foot.
  Passage drift "the drift" is path between head and crossing.
  Passage rungs "the rungs" is path between head and vent.
  Company party "You" of 1 at crossing.
  Person lau "Laucian" at head { Role "a delver". Ancestry human. Peaceable. }
  Topic asked with lau "Ask Laucian who went down" when at(actor, head) once { Says "'Four of us,' says Laucian.". }
  Thing pack "a rotted pack" at head { State full "The straps have rotted through.". }
  Initially Assert receptacle(pack).
  Item found "gloves of dexterity" is gloves_of_dexterity nowhere. Initially Assert inside(found, pack).
  Item coil "a coil of rope" is rope at head.
  Goal false.`;
const at = async (place = winze) => {
  const t = await Tiny.start(place, { party: [{ name: 'Hild', raceId: 'human', classId: 'warrior' }], pages: true,
    horizon: ['belongings', 'probing'], unread: true });
  await t.play('To the winze head');
  const framed = MenuTree.framed({ screen: t.screen, leaf: t.leaf } as unknown as Frame);
  const page = (n: number) => MenuTree.question(framed, { kind: 'place', page: n }).place!;
  const first = page(0);
  return { framed, first, rest: Array.from({ length: (first.page.own ?? first.page.of) - 1 }, (_, i) => page(i + 1)) };
};
// A pack of four finds had been asked for once for each of them (OR-13261).
describe('a box of several finds', () => {
  const pack = `Place loft "the loft" is room indoors. Company party "You" of 1 at loft.
    Thing pack "a rotted pack" at loft { State full "The straps have rotted through.". }
    Initially Assert receptacle(pack).
    ${['rope', 'torch', 'dagger'].map(x => `Item ${x}1 "a ${x}" is ${x} nowhere. Initially Assert inside(${x}1, pack).`)
    .join('\n')} Goal false.`;
  it('is asked once: each taken leaves the rest asked for, and the last goes back to the place', async () => {
    const t = await Tiny.start(pack, { horizon: ['belongings', 'probing'],
      party: [{ name: 'Hild', raceId: 'human', classId: 'warrior' }] });
    const asked = () => MenuTree.question(MenuTree.framed({ screen: t.screen, leaf: t.leaf } as unknown as Frame),
      t.session.focus).place!;
    const finds = () => [...asked().rows, ...asked().others ?? []].filter(r => r.command?.startsWith('take_out('));
    await t.perform('focus:ask:t__pack#look');
    const left = [finds().length];
    while (finds().length) { await t.perform(finds()[0]!.command!); left.push(finds().length); }
    expect(left).toEqual([3, 2, 1, 0]);
    expect(t.session.focus).toEqual({ kind: 'place' });
  });
});
// A wand in a pack on a later page was in no client's list, though ten things to put in the pack were: a blind player
// was told of it and could not come to it (OR-14061, careful-reader-v3-18, turns 53 to 58).
describe('a plain find in a box on a later page', () => {
  it('is listed with what can be left there, for a client given commands', async () => {
    const plain = winze.replace('"gloves of dexterity" is gloves_of_dexterity', '"a dagger" is dagger');
    const { first } = await at(plain), listed = (first.others ?? []).map(r => r.command.split('(')[0]!);
    expect(first.rows.some(r => r.id === 't__pack#look')).toBe(false);
    expect(['take_out', 'put_in'].filter(act => !listed.includes(act))).toEqual([]);
  });
});
describe('a wonder in a box here', () => {
  it('has its row on the first page, in the colour of a find', async () => {
    const { first } = await at(), row = first.rows.find(r => /gloves of dexterity/.test(r.label));
    expect(row?.label).toBe('Take gloves of dexterity out of a rotted pack');
    expect((first.marks[row!.id] ?? []).flatMap(l => l.witnesses.flatMap(w => w.aspects))).toContain('payoff');
  });
  it('is never behind a row for putting things in, and the pages after are turned to by all they hold', async () => {
    const { framed, first, rest } = await at(), rows = rest.flatMap(p => p.rows.slice(0, -1));
    // What could be put in the pack is behind the pack's one row (BoxRow, OR-13261).
    expect(rows.filter(r => r.does === 'put_in')).toEqual([]);
    expect(AskedRows.all(framed, rows).filter(r => r.id === 't__pack#look').map(r => r.command))
      .toEqual(['focus:ask:t__pack#look']);
    const kinds = [...new Set(rest.flatMap(p => (p.groups ?? []).map(g => g.label.split(' ')[0]!.toLowerCase())))];
    expect(kinds.length).toBeGreaterThan(1);
    // By one name at every place, and in its note by every kind (OR-12258), within More ways… here (OR-13760).
    const turn = [...first.controls, first.lens!].find(r => r.id === PlaceQuestion.more)!;
    expect([turn.label, kinds.filter(k => !turn.note!.toLowerCase().includes(k))]).toEqual(['Something else…', []]);
    // Nor does the way the company came stand on them again: it is the fourth of the four.
    expect(rows.map(r => r.command)).not.toContain(first.back?.command);
  });
});
