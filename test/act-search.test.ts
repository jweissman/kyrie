import { describe, expect, it } from 'bun:test';
import { ActPrice, type Price } from '../src/presentation/act-price';
import { ActSearch } from '../src/presentation/act-search';
import { Undertakings } from '../src/presentation/undertakings';
import { Tiny } from './support/tiny';

// The search back from what an aim wants (DR-704, OR-14208), which leads nobody yet: what it says of a page, as the
// place it first goes to and what is done there, or why it goes nowhere.
const said = (t: Tiny) => {
  const c = t.campaign, { step, first, price, stopped } = ActSearch.of(c, c.world.one('at', 'party')!, Undertakings.followed(c)!);
  return { to: first, ...step, price, stopped: stopped.map(s => s.kind) };
};
// A barrow of three rooms about its hall. more: what each page has besides.
const barrow = (more: string, dwellers = '') => `
  Place yard "the yard" is room outdoors.
  Place barrow "the barrow" is site.
  Place hall "the hall" is room within barrow indoors.
  Place near "the near cell" is room within barrow indoors.
  Place far "the far cell" is room within barrow indoors.
  Passage track "the track" is path between yard and hall taking 60 minutes.
  Passage one "the low door" is path between hall and near.
  Passage two "the long way" is path between hall and far taking 30 minutes.
  Relation rung(group). ${dwellers}
  Company party "You" of 1 at yard.
  ${more}
  Goal false.`;
const wolves = (room: string) => `Person pack "the pack" at ${room} { Role "wolves". Species wolf. Numbers 6. Level 5. Lair ${room}. }`;
const bell = (room: string) => `Action ring(actor: group, site: place) "Ring the bell" {
    Requires able(actor) and at(actor, site) and at(actor, ${room}) and not rung(actor). On success { Assert rung(actor). } }
  Objective hear when not rung(party) toward ${room} "Ring the bell in {${room}}.".`;
const horizon = ['needs', 'inhabitants', 'conflict'];
describe('the search back from an aim', () => {
  it('holds its prices in an order, and never weighs one against another', () => {
    const all: Price[] = [[0, 0, 0, 900], [0, 0, 1, 1], [0, 1, 0, 1], [1, 0, 0, 1]];
    for (const [i, a] of all.entries()) {
      for (const [j, b] of all.entries()) { expect(ActPrice.less(a, b)).toBe(i < j); }
    }
    expect(ActPrice.least(all.toReversed(), p => p)).toEqual([0, 0, 0, 900]);
  });
  it('goes to where the act is done by the way known, and there does it', async () => {
    const t = (await Tiny.start(barrow(bell('hall')), { horizon })).follow('hear');
    expect(said(t)).toMatchObject({ to: 't__hall', at: 't__hall', act: 't__ring', stopped: [] });
    await t.perform('go(t__track,t__hall)');
    expect(said(t)).toMatchObject({ to: undefined, at: 't__hall', act: 't__ring', stopped: [] });
  });
  it('says the step that would end the company, and that it would', async () => {
    const t = (await Tiny.start(barrow(bell('far'), wolves('far')), { horizon })).follow('hear');
    await t.perform('go(t__track,t__hall)');
    const { price, stopped } = said(t);
    expect([price![0], stopped.at(-1)]).toEqual([1, 'deadly']);
  });
  it('goes the long way known before a nearer room that only may hold it, and round a fight by a room unseen', async () => {
    const known = (await Tiny.start(barrow(bell('far')), { horizon })).follow('hear');
    await known.perform('go(t__track,t__hall)');
    expect(said(known)).toMatchObject({ to: 't__far', act: 't__ring', price: [0, 0, 0, 30] });
    const past = barrow(bell('far'), wolves('mid')).replace('path between hall and far', 'path between mid and far')
      .replace('  Relation rung', `  Place mid "the long gallery" is room within barrow indoors.
  Passage three "the gallery door" is path between hall and mid.
  Relation rung`);
    const t = (await Tiny.start(past, { horizon })).follow('hear');
    await t.perform('go(t__track,t__hall)');
    expect(said(t)).toMatchObject({ to: 't__near', hope: true });
  });
  it('says what nothing known brings, and why', async () => {
    const t = (await Tiny.start(barrow(bell('far')).replace('Passage two "the long way" is path between hall and far taking 30 minutes.',
      'Entity slot: fact "There is a slot.". Passage two "the slot" is path between hall and far hidden until slot.'),
    { horizon })).follow('hear');
    for (const go of ['track,t__hall', 'one,t__near', 'one,t__hall']) { await t.perform(`go(t__${go})`); }
    expect(said(t)).toMatchObject({ to: undefined, stopped: ['no way'] });
  });
});
