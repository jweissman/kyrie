import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';
import { PlayerView } from '../../src/presentation/player-view';
import { ModuleWriter } from 'kyr-lang';
import { PlaySession } from '../../src/session/play-session';
import { MenuTree } from '../../src/frame/menu-tree';
import type { Frame } from '../../src/creation/protocol';
import type { ReaderApp } from '../../web/reader/reader-app';
import { RowDepths } from '../../web/reader/stage/row-depths';
import { ZxPlay } from '../../web/reader/spectrum/zx-play';

// A try limit on a check (CB-05): `Resolve check(…) once.` is a try spent whatever comes of it. Failed, the plea is
// not offered again, and the world keeps that it was made (a fact, kept in a save); made of one keeper, it may still be
// made of another. Without `once` a failed check was free to retry until the dice came right.
const yard = (once: boolean) => `
  Place yard "the yard" is room outdoors.
  Person wat "Wat" at yard { Role "the gatekeeper". Ancestry human. Peaceable. Pronouns he. }
  Person hild "Hild" at yard { Role "the gatekeeper's wife". Ancestry human. Peaceable. Pronouns she. }
  Company party "You" of 1 at yard.
  Relation opened(group).
  Action plead(actor: group, keeper: group, site: place) "Plead with {keeper} to open the gate" {
    Requires able(actor) and at(actor, site) and at(keeper, site) and distinct(actor, keeper) and not opened(keeper).
    Resolve check(actor, persuasion, dc_hard)${once ? ' once' : ''}.
    On success { Assert opened(keeper). }
    Result "{keeper} grumbles, and lifts the bar.".
    Otherwise "{keeper} will not hear of it.".
  }`;
const party = [{ name: 'Aud', raceId: 'human' as const, classId: 'warrior' as const }];
const offered = (t: Tiny) => PlayerView.choices(t.campaign).map(r => r.choice.name).filter(n => /^Plead/.test(n));
// Whom a plea is offered of, by name, in order.
const pleas = (t: Tiny) => offered(t).map(n => n.split(' · ')[0]!).sort();

describe('a check tried once', () => {
  it('is not offered again once failed, of that keeper, and is still offered of another', async () => {
    const t = await Tiny.start(yard(true), { party, horizon: [] });
    expect(pleas(t)).toEqual(['Plead with Hild to open the gate', 'Plead with Wat to open the gate']);
    // And said to be a single try where it is offered.
    expect(offered(t).every(n => / · one try$/.test(n))).toBe(true);
    t.journey.roll('fail');
    await t.play('Plead with Wat');
    expect(t.campaign.events.at(-1)!.result).toBe('failure');
    expect(pleas(t)).toEqual(['Plead with Hild to open the gate']);
    // The try is a fact of the world, and a save keeps it.
    const tried = ModuleWriter.call('t__tried_plead', 'party', 't__wat', 't__yard');
    expect(t.world.test(tried)).toBe(true);
    const kept = PlaySession.resume(JSON.parse(JSON.stringify(t.session.checkpoint())));
    expect(kept.campaign.world.test(tried)).toBe(true);
  });
  it('is spent by a success too, and without once a failure may be tried again', async () => {
    const t = await Tiny.start(yard(true), { party, horizon: [] });
    t.journey.roll('pass');
    await t.play('Plead with Hild');
    expect(pleas(t)).toEqual(['Plead with Wat to open the gate']);
    const free = await Tiny.start(yard(false), { party, horizon: [] });
    free.journey.roll('fail');
    await free.play('Plead with Wat');
    expect(pleas(free)).toContain('Plead with Wat to open the gate');
  });
  // OR-11567 (the careful reader's run of 25 December, P88): "Sit down across from Morwen" had taken a coin, said only
  // under the rows, and only of the row lit. What a press takes and that there is one try stand on the row itself.
  it('says on its row that there is one, and what a press takes, where the row\'s few words leave them out', async () => {
    const dealt = yard(true).replace(/}\s*$/, `}
      Action sit(actor: group, site: place) "Sit down across from Wat Underwood and let him deal you in, a penny a hand" {
        Requires able(actor) and at(actor, site) and quantity(actor, gold) >= 1.
        On success { Decrease quantity(actor, gold) by 1. } }
      Initially Set quantity(party, gold) to 3.`);
    const t = await Tiny.start(dealt, { party, horizon: [], pages: true });
    const frame = { screen: t.screen, leaf: t.leaf } as unknown as Frame;
    const { rows, depths } = MenuTree.question(frame, { kind: 'place' }).place!;
    const app = { state: { frame: { ...frame, question: { focus: { kind: 'place' } } } },
      props: { query: new URLSearchParams() } } as unknown as ReaderApp;
    const drawn = rows.map(c => ZxPlay.row(app, c, { depths })).filter(r => /^(?:Sit|Plead)/.test(r.label));
    // Not said again in the line under the rows, which says the rest of what a lit one weighs.
    expect(drawn.map(r => [r.label, r.price, r.say]).sort()).toEqual([
      ['Plead with Hild to open the gate', 'unlikely · one try', undefined],
      ['Plead with Wat to open the gate', 'unlikely · one try', undefined],
      ['Sit down across from Wat Underwood', '1 coin', 'And let him deal you in, a penny a hand']]);
  });
  // "Work out the missing wheel's teeth" took two hours, and only the lit row's line under the rows said so (OR-11654:
  // the careful reader's run of 25 December, P70).
  it('says on its row the hours a try that may fail takes, once, and nothing of the minutes of a short one', async () => {
    const slow = yard(false).replace(/}\s*$/, `}
      Action count(actor: group, site: place) "Work out the teeth of the wheel" { Requires able(actor) and at(actor, site).
        Time 2 hours. Resolve check(actor, lore, dc_fair). Result "Forty-two.". Otherwise "It will not come out even.". }
      Action lesson(actor: group, site: place) "Pay Hild 2 coin to teach you to read the wheel" { Requires able(actor) and at(actor, site) and quantity(actor, gold) >= 2.
        Time 1 hour. On success { Decrease quantity(actor, gold) by 2. } Result "She shows you.". }
      Initially Set quantity(party, gold) to 3.`);
    const t = await Tiny.start(slow, { party, horizon: [], pages: true });
    const frame = { screen: t.screen, leaf: t.leaf } as unknown as Frame;
    const { rows, depths } = MenuTree.question(frame, { kind: 'place' }).place!;
    const app = { state: { frame: { ...frame, question: { focus: { kind: 'place' } } } },
      props: { query: new URLSearchParams() } } as unknown as ReaderApp;
    const drawn = rows.map(c => ZxPlay.row(app, c, { depths }));
    expect(drawn.find(r => r.label.startsWith('Work'))).toMatchObject({ price: '2h · unlikely' });
    expect(drawn.find(r => r.label.startsWith('Work'))!.say ?? '').not.toMatch(/2h|unlikely/);
    expect(drawn.filter(r => r.label.startsWith('Plead')).map(r => r.price)).toEqual(['unlikely', 'unlikely']);
    // What is paid for says its hour beside its coin, where nothing of it can fail (OR-12071: a lesson's was not said).
    const all = [rows, ...Object.values(MenuTree.question(frame, { kind: 'place' }).lenses ?? {})
      .flatMap(l => Object.values(l.levels).map(v => v.rows))].flat();
    expect(all.find(r => r.label.startsWith('Pay Hild'))).toMatchObject({ costs: 2, spends: 60 });
  });
  // Half an hour is said too, and of an act of a story's own that cannot fail (OR-13181: a stove stoked and cabinets
  // gone through, half an hour each, and neither row said it); never of ten minutes.
  it('says on its row the half hour an act of a story takes, whatever comes of it', async () => {
    const act = (id: string, minutes: number) => `
      Action ${id}(actor: group, site: place) "Stoke the ${id}" { Requires able(actor) and at(actor, site).
        Time ${minutes} minutes. Result "It roars.". }`;
    const t = await Tiny.start(yard(false).replace(/}\s*$/, `}${act('stove', 30)}${act('grate', 10)}`),
      { party, horizon: [] });
    const spends = (name: string) => PlayerView.choices(t.campaign).find(r => r.choice.name === name)!.choice.spends;
    expect([spends('Stoke the stove'), spends('Stoke the grate')]).toEqual([30, undefined]);
  });
  // The same of a row made anew for a page or a lens, which had held the act's words and command alone.
  it('says what a press takes on a page and in a lens too, where the act is a thing\'s', async () => {
    const t = await Tiny.start(yard(true).replace(/}\s*$/, `}
      Thing cards "the cards" at yard is scenery { State laid "Cards are laid out on a board.". State dealt "Two hands lie dealt.". }
      Action sit "Sit down across from Wat Underwood and let him deal you in, a penny a hand" at yard {
        Requires not state(cards, dealt) and quantity(actor, gold) >= 1.
        On success { Decrease quantity(actor, gold) by 1. Assert state(cards, dealt). } }
      Initially Set quantity(party, gold) to 3.`), { party, horizon: [], pages: true });
    const q = MenuTree.question({ screen: t.screen, leaf: t.leaf } as unknown as Frame, { kind: 'place' });
    const sits = [q.place!, ...Object.values(q.lenses ?? {})].flatMap(x => Object.values(x.depths ?? {}))
      .filter(d => d.title.startsWith('Sit'));
    expect(sits.length).toBeGreaterThan(1);
    expect(sits.map(d => d.stake)).toEqual(sits.map(() => '1 coin'));
  });
  it('says one coin once, where the act\'s own words name it', async () => {
    const t = await Tiny.start(yard(true).replace(/}\s*$/, `}
      Action buy "Buy the hare for a coin" at yard {
        Requires quantity(actor, gold) >= 1. On success { Decrease quantity(actor, gold) by 1. } }
      Initially Set quantity(party, gold) to 3.`), { party, horizon: [] });
    const names = PlayerView.choices(t.campaign).map(r => r.choice.name);
    expect(names.filter(n => n.startsWith('Buy'))).toEqual(['Buy the hare for a coin']);
  });
  // OR-12069 (the blind run at 79405209, P81: a trunk's roll was found out by pressing): its odds with its one try.
  it('says how the try looks beside its one try, where the row\'s few words leave both out', async () => {
    const t = await Tiny.start(yard(true).replace('"Plead with {keeper} to open the gate"', '"Force the hasp of the gate {keeper} keeps"'),
      { party, horizon: [], pages: true });
    const { depths } = MenuTree.question({ screen: t.screen, leaf: t.leaf } as unknown as Frame, { kind: 'place' }).place!;
    const forced = Object.values(depths!).filter(d => d.title.startsWith('Force'));
    expect(forced.length).toBeGreaterThan(0);
    for (const d of forced) {
      const [, odds, once] = d.title.split(' · ');
      expect([once, d.stake]).toEqual(['one try', `${odds} · one try`]);
      // Each once: a title drawn whole says both itself.
      expect([RowDepths.beside(d, d.title), RowDepths.beside(d, d.intent)]).toEqual([undefined, d.stake]);
    }
  });
  // OR-12068 (the same run, P45: a walk of an hour and a half was found out by walking it).
  it('says the hours of a way of an hour or more on its row, lit or not, whole or in few words', async () => {
    const t = await Tiny.start(`${yard(false)}
      Place fell "the fell" is room outdoors.
      Place lane "the lane" is room outdoors.
      Passage track "the drove track" is path between yard and fell taking 90 minutes.
      Passage gate "the lane gate" is path between yard and lane taking 5 minutes.`, { party, horizon: [], pages: true });
    const q = MenuTree.question({ screen: t.screen, leaf: t.leaf } as unknown as Frame, { kind: 'place' });
    const all = [q.place!, ...Object.values(q.lenses ?? {})].flatMap(x => Object.values(x.depths ?? {}));
    const long = all.filter(d => /drove track|the fell/.test(d.title));
    const short = all.filter(d => /the lane/.test(d.title));
    expect([long.length > 0, short.length > 0]).toEqual([true, true]);
    expect(long.map(d => RowDepths.beside(d, d.title))).toEqual(long.map(() => '1h 30m'));
    expect(short.map(d => d.stake)).toEqual(short.map(() => undefined));
  });
});
