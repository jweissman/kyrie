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

describe('the row that takes up an aim worded as a question', () => {
  it('is said as resolving to ask, with its note, and told as an aim taken up', async () => {
    const t = await Tiny.start(world('Ask Owain how many head came down.'), { horizon: ['probing', 'inhabitants'] });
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
    // With no way known to the landing, none is the aim's step, and the taking up is a row of its own.
    const t = await Tiny.start(world('Fifty coin by market day, owed to Owain.').replace(/Passage door .*/, ''),
      { horizon: ['probing', 'inhabitants'] });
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
