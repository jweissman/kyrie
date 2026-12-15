import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';
import { MenuTree } from '../../src/frame/menu-tree';
import type { Frame } from '../../src/creation/protocol';
import { Doable } from '../../src/presentation/doable';
import { Promises } from '../../src/presentation/promises';
import { EngineRepeat } from '../../web/engine/engine-repeat';

// One with nothing to be said to them but a blow is not someone to talk to (OR-698, cold plays 1 and 4: goblins
// talked round, then talked to, held "Attack the goblins" alone, drawn twice under their talk's id). The blow stands
// at the place, done, not said.
const yard = `
  Place yard "the yard" is room at 0, 0 outdoors.
  Company party "You" of 1 at yard.
  Person gobs "the goblins" at yard { Role "goblins who have made a home of the yard". Ancestry goblin. Calling thief. Numbers 3. Level 1. Temperament wary. }
  Initially Assert tolerates(gobs, party).
  Goal false.`;
const rows = (t: Tiny) => Doable.flat(Doable.of(t.glance as never, t.screen))
  .filter(r => /gobs/.test(`${r.id} ${r.does ?? ''}`)).map(r => `${r.id} | ${r.label} | ${r.does ?? ''}`);
describe('one with nothing to be said to them but a blow', () => {
  it('is not talked to: the blow stands at the place, once', async () => {
    const t = await Tiny.start(yard, { pages: true, horizon: ['inhabitants'] });
    await t.perform('talk_to(t__gobs)');
    const said = rows(t);
    expect(said.filter(r => /#talk/.test(r))).toEqual([]);
    expect(said.filter(r => /^attack\(t__gobs\)/.test(r)).length).toBe(1);
  });
});

describe('a routed opponent', () => {
  it('is not offered as an attack target, while an active opponent still is', async () => {
    const active = await Tiny.start(yard, { pages: true, horizon: ['inhabitants'] });
    const routed = await Tiny.start(`${yard}\nInitially Assert routed(gobs).`, { pages: true, horizon: ['inhabitants'] });
    const attacks = (tiny: Tiny) => tiny.journey.choices().filter(choice => choice.command?.startsWith('attack(t__gobs'));
    expect(attacks(active).length).toBeGreaterThan(0);
    expect(attacks(routed)).toEqual([]);
    const frame = MenuTree.framed({ screen: active.screen, leaf: active.leaf } as unknown as Frame);
    const first = MenuTree.question(frame, { kind: 'place', page: 0 }).place!;
    const pages = Array.from({ length: first.page.of }, (_, page) =>
      MenuTree.question(frame, { kind: 'place', page }).place!.rows).flat();
    const attack = pages.find(choice => choice.command?.startsWith('attack(t__gobs'));
    expect(attack?.label).toMatch(/goblins/i);
    active.session.repeats.answered(attack!.command!);
    new EngineRepeat(() => active.session, () => frame).hint(frame);
    expect(frame.repeat?.command).toBe(attack!.command);
    expect(pages.find(choice => choice.command === frame.repeat?.command)?.label).toMatch(/goblins/i);
  });
  it('is not offered after yielding even if it is no longer routed', async () => {
    const yielded = await Tiny.start(`${yard}\nInitially Assert yielded(gobs, party).`, { pages: true, horizon: ['inhabitants'] });
    expect(yielded.world.related('routed').some(fact => fact.args[0] === 't__gobs')).toBe(false);
    expect(yielded.journey.choices().filter(choice => choice.command?.startsWith('attack(t__gobs'))).toEqual([]);
  });
  it('does not treat a yield to another group as a yield to the company', async () => {
    const other = await Tiny.start(`${yard}\nPerson guard "the guard" at yard { Ancestry human. Peaceable. }
      Initially Assert yielded(gobs, guard).`, { pages: true, horizon: ['inhabitants'] });
    expect(other.journey.choices().some(choice => choice.command?.startsWith('attack(t__gobs'))).toBe(true);
  });
  it('does not offer a yielded beast as an attack target', async () => {
    const drift = `Place drift "the drift" is room at 0, 0 outdoors.
      Company party "You" of 1 at drift.
      Person badger "the badger" at drift { Species badger. Temperament wary. }`;
    const active = await Tiny.start(drift, { pages: true, horizon: ['inhabitants'] });
    const yielded = await Tiny.start(`${drift}\nInitially Assert yielded(badger, party).`, { pages: true, horizon: ['inhabitants'] });
    const attacks = (tiny: Tiny) => tiny.journey.choices().filter(choice => choice.command?.startsWith('attack(t__badger'));
    expect(attacks(active).length).toBeGreaterThan(0);
    expect(yielded.world.one('yielded', 't__badger')).toBe('party');
    expect(attacks(yielded)).toEqual([]);
  });
});

// And one the company is held from while a threat warns it off is not shown as one nothing can be done toward: the
// goblins at the crossing, while a blasting charge stood across the way (OR-698, cold play 4, T51: "the goblins is
// here, and nothing can be done toward them"). What answers the charge is what is offered; the goblins wait.
const crossing = `
  Place adit "the adit" is room at 0, 0 underground.
  Place crossing "the crossing" is room at 1, 0 underground.
  Passage gallery "the gallery" is passage between adit and crossing.
  Company party "You" of 1 at adit.
  Person gobs "the goblins" at crossing { Role "goblins who have made a home of the galleries". Ancestry goblin. Calling thief. Numbers 3. Level 1. Temperament wary. }
  Person charge "a blasting charge" at crossing { Role "a charge set to keep the way". Device bomb. Level 1. Temperament obedient. Lair crossing. }
  Goal false.`;
describe('one the company is held from by a threat', () => {
  it('is held, not broken', async () => {
    const t = await Tiny.start(crossing, { pages: true, horizon: ['inhabitants', 'belongings'],
      party: [{ name: 'Ama', raceId: 'human', classId: 'warrior' }] });
    await t.perform('light_item(t__party_1__torch)');
    await t.perform('go(t__gallery,t__crossing)');
    expect(t.screen.warned?.id).toBe('t__charge');
    const gobs = t.screen.people.find(p => p.id === 't__gobs')!;
    expect(gobs.acts).toEqual([]);
    expect(gobs.held).toBe(true);
    expect(Promises.broken(t.screen)).toEqual([]);
  });
});
