import { describe, expect, it } from 'bun:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Told } from '../../web/reader/stage/told';
import { EncyclopediaOverlay } from '../../web/reader/encyclopedia-overlay';
import { AimSaid } from '../../src/presentation/aim-said';
import { Typography } from '../../src/presentation/typography';
import { Tiny } from '../support/tiny';
import { HeldActs } from '../../src/presentation/held-acts';
import { Doable } from '../../src/presentation/doable';
import { MenuTree } from '../../src/frame/menu-tree';

// The row that takes an aim up says it is a decision, in its own words, never the deed it bids (OR-8003). In the
// customs-house, Owain out on the landing, the first of the four had read "Ask Owain how many head came down"; pressed,
// it only took up the aim ("You set your mind to it."), and its note "take it up as your aim" was dropped at 390 wide.
// Pressed, it is told as taking up an aim, and which, never as the deed (the owner, 28 December: "make _what_ your
// aim?").
const world = (aim: string) => `
  Place house "the customs-house" is room.
  Place landing "the landing" is room outdoors.
  Passage door "the door" is path between house and landing.
  Company party "You" of 1 at house.
  Person owain "Owain" at landing { Role "a drover". Ancestry human. Peaceable. Pronouns he. }
  Objective head when true toward landing "${aim}".
  Goal false.`;

// With no way known to the landing, so that the taking up is a row of its own.
const shut = (aim: string) => world(aim).replace(/Passage door .*/, '');

describe('the row that takes up an aim worded as a question', () => {
  it('is said as resolving to ask, with its note, and told as an aim taken up', async () => {
    const t = await Tiny.start(shut('Ask Owain how many head came down.'), { horizon: ['probing', 'inhabitants'] });
    const take = t.glance.acts.find(a => a.command === 'follow:t__head');
    expect(take).toMatchObject({ label: 'Resolve to ask Owain how many head came down',
      note: 'take it up as your aim' });
    // No row of the four is worded as the deed while it only takes up the aim.
    expect(t.glance.acts.filter(a => a.label === 'Ask Owain how many head came down')).toEqual([]);
    await t.perform(take!.command!);
    const told = (t.leaf.exchange?.lines ?? []).map(l => l.text).join(' ');
    expect(Typography.plain(told)).toContain('You make it your aim to ask Owain how many head came down.');
    expect(told).not.toMatch(/set your mind/);
  });
  // OR-13387: "You make it your aim to ask Aiden." of a company that had been after a tuning-stone, and nothing said
  // that it was after it still.
  it('says that the aim followed until then is kept, by its own words, and says it of none let go or never taken', async () => {
    const t = await Tiny.start(world('Ask Owain how many head came down.').replace('  Goal false.', `
  Objective stone when true toward house "Find the tuning-stone in the choir.".
  Objective owed when true toward landing "Fifty coin by market day, owed to Owain.".
  Goal false.`), { horizon: ['probing', 'inhabitants'] });
    const taken = async (aim: string) => {
      await t.perform(`follow:${aim}`);
      return Typography.plain((t.leaf.exchange?.lines ?? []).map(l => l.text).join(' '));
    };
    await taken('');
    expect(await taken('t__stone')).toBe('You make it your aim to find the tuning-stone in the choir.');
    expect(await taken('t__head')).toBe('You make it your aim to ask Owain how many head came down.'
      + ' The one before it, to find the tuning-stone in the choir, is kept among your aims.');
    expect(await taken('t__owed')).toBe('You take up an aim: Fifty coin by market day.'
      + ' The one before it, to ask Owain how many head came down, is kept among your aims.');
    expect(await taken('t__stone')).toEndWith(' The one before it is kept among your aims.');
  });
  // The words the page answers by the aside, the aim lit in it (EncyclopediaOverlay.caught; the owner, 28 December:
  // "it could deep-link the text 'your aim' into the aside"); a plain client says the words alone.
  it('links "your aim" in the telling to the aside, at the aim', async () => {
    const t = await Tiny.start(world('Ask Owain how many head came down.'), { horizon: ['probing', 'inhabitants'] });
    await t.perform('follow:t__head');
    const [told] = (t.leaf.exchange?.lines ?? []).map(l => l.text);
    expect(renderToStaticMarkup(createElement(Told.Said, { text: told! })))
      .toBe('You make it <a class="wikilink" href="#your-aim">your aim</a> to ask Owain how many head came down.');
    const opened: unknown[] = [], frame = {}, app = { state: { frame }, setState: (s: unknown) => opened.push(s) };
    const pressed = { closest: (sel: string) => sel.includes(AimSaid.link) ? {} : null };
    EncyclopediaOverlay.caught(app as never, { target: pressed, preventDefault: () => undefined } as never);
    expect(opened).toEqual([{ aside: 'play', lit: frame }]);
  });
  it('is said by taking it up where the aim says how things stand, its words beside it', async () => {
    const t = await Tiny.start(shut('Fifty coin by market day, owed to Owain.'), { horizon: ['probing', 'inhabitants'] });
    const take = t.glance.acts.find(a => a.command === 'follow:t__head');
    expect(take).toMatchObject({ label: HeldActs.taking, note: 'Fifty coin by market day' });
    await t.perform(take!.command!);
    expect(Typography.plain((t.leaf.exchange?.lines ?? []).map(l => l.text).join(' ')))
      .toContain('You take up an aim: Fifty coin by market day.');
  });
  // Where its step is the way out of here, that way is the one row for both (OR-13284, HeldWay), its note the aim's
  // words, and going by it takes the aim up.
  it('is the way there, where the way out of here is its step', async () => {
    const t = await Tiny.start(world('Fifty coin by market day, owed to Owain.'), { horizon: ['probing', 'inhabitants'] });
    expect(t.glance.acts.filter(a => a.command?.startsWith('follow:'))).toEqual([]);
    const way = t.glance.acts.find(a => a.aim === 't__head');
    expect(way).toMatchObject({ label: 'To the landing', note: 'Fifty coin by market day' });
    await t.perform(way!.command!);
    expect([t.where(), t.screen.aims?.find(a => a.followed)?.id]).toEqual(['t__landing', 't__head']);
  });
  // An aim whose words bid something is said by them, the way beside: "Resolve to look for your sister" and "Set out
  // for the founder's vault" had been two presses, one after the other, for one intention.
  it('says what the aim bids and where it goes first, and is the one row for both, on every page that draws it', async () => {
    const t = await Tiny.start(`${world('Ask Owain how many head came down.').replace('toward landing', 'toward weir')}
      Place weir "the weir" is room outdoors. Passage bank "the bank" is path between landing and weir taking 5 minutes.
      Entity heard: fact "The weir is past the landing.". Initially Assert established(heard).
      Initially Assert knows(party, heard). Initially Assert leadsTo(heard, weir). Initially Assert leadsVia(heard, bank).`,
    { horizon: ['probing', 'inhabitants'] });
    const row = { label: 'Set out to ask Owain how many head came down', note: 'To the landing' };
    expect(t.glance.acts.map(a => a.choice)).toEqual(['exit:t__landing']);
    expect(t.glance.acts[0]).toMatchObject(row);
    const frame = { screen: t.screen, leaf: t.leaf } as never;
    expect(MenuTree.question(frame, { kind: 'place' }).place!.rows[0]).toMatchObject(row);
    // Every lens says the same of it, the places' own among them, for the press there takes the aim up too.
    const drawn = Object.values(MenuTree.of(frame).lenses!).flatMap(l => Object.values(l.levels).flatMap(v => v.rows))
      .filter(r => 'command' in r && r.command === t.glance.acts[0]!.command);
    expect(drawn.map(r => [r.label, r.note])).toEqual(drawn.map(() => [row.label, row.note]));
    expect(drawn.length).toBeGreaterThan(1);
    await t.perform(t.glance.acts[0]!.command!);
    expect([t.where(), t.screen.aims?.find(a => a.followed)?.id]).toEqual(['t__landing', 't__head']);
  });
  // Out by the gate with nothing followed, no row had led in again but the aim's own, and the company that wanted its
  // bed tapped a march out on the stones instead (returner-v3-3, P79 to P87; OR-12251).
  it('is never the way home, which has a row of its own on the first page of the country about the town', async () => {
    const t = await Tiny.start(`Place town "Grovewatch" is settlement. Place gate "the gate" is room within town outdoors.
      Place green "the green" is room within town outdoors. Passage lane "the lane" is path between gate and green.
      Place moor "the moor" is room outdoors. Passage road "the road" is path between gate and moor.
      Place tarn "the tarn" is room outdoors. Passage track "the track" is path between moor and tarn.
      Company party "You" of 1 at green. Goal false.
      Objective head when true toward green "Go down the well on the green.".`, { horizon: ['probing', 'inhabitants'] });
    const rows = () => t.glance.offer!.primary.map(o => o.label);
    await t.perform('go(t__lane,t__gate)');
    expect(rows()[0]).toBe('Set out down the well on the green');
    await t.perform('go(t__road,t__moor)');
    expect(rows()).toEqual(['Resolve to go down the well on the green', 'To the tarn', 'To the gate']);
    await t.perform('go(t__track,t__tarn)');
    expect(rows()).toEqual(['Set out down the well on the green', 'Back to Grovewatch']);
    await t.perform(t.glance.offer!.primary[1]!.command!);
    expect([t.where(), t.screen.aims?.find(x => x.followed)?.id]).toEqual(['t__gate', undefined]);
  });
});

// An aim to ask someone here, said by its title ("Ask Owain"), folds into the talk that asks it ("Ask Owain about the
// drove"): in Oakhythe's taproom "Resolve to ask Finnan" had stood beside "Ask Finnan about the old woods", two rows
// for one intention, the aim's words cut at its first comma and matched to a row only where they were the same
// (OR-8069).
const asked = `
  Place house "the customs-house" is room.
  Company party "You" of 1 at house.
  Person owain "Owain" at house { Role "a drover". Ancestry human. Peaceable. Pronouns he. }
  Entity drove_known: fact "The drove came down by the pens.".
  Topic drove_asked with owain "Ask Owain about the drove" when not knows(actor, drove_known) once {
    Says "'It came down by the pens,' says Owain.".
    On discuss { Assert knows(actor, drove_known). }
  }
  Objective head when not knows(party, drove_known) toward owain "Ask Owain, the drover at the house, about the drove: the head came down by him.".
  Goal false.`;
describe('the aim to ask someone here', () => {
  it('is one row with the talk that asks it, which takes the aim up', async () => {
    const t = await Tiny.start(asked, { horizon: ['probing', 'inhabitants'] });
    expect(t.glance.acts.filter(a => a.command?.startsWith('follow:'))).toEqual([]);
    const row = t.glance.acts.find(a => a.aim === 't__head');
    expect([row?.command, row?.for]).toEqual(['talk_to(t__owain)', 't__drove_asked']);
    const drawn = Doable.of(t.glance, t.screen).filter(x => !x.within).map(x => x.label);
    expect(drawn.filter(l => /Owain/.test(l))).toHaveLength(1);
  });
});
