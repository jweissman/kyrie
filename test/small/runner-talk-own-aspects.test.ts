import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';
import { Runner, type Said } from '../../src/cli/runner';
import { RunnerOffer } from '../../src/cli/runner-offer';
import { MenuTree } from '../../src/frame/menu-tree';
import type { Frame } from '../../src/creation/protocol';

// A talk's rows in the runner carry their own leaves' aspects, as the page's talk drawer draws them (OR-4440): at
// Finnan's house the gold talk's first row ("Ask Finnan what work there is") had carried undertaking, payoff and
// knowledge together, the opener's whole set, because the runner found an inner row's entry by what it does and the
// opener's entry did that act. A woodwright with two things to ask: the work (gold, and the aim) and the stones (to
// know).
const house = `
  Place house "the house" is room.
  Company party "You" of 1 at house.
  Person finn "Finn" at house { Role "a woodwright". Ancestry human. Peaceable. Pronouns he. }
  Relation asked(group).
  Entity stones_known: fact "The stones lie up the ride.".
  Topic work with finn "Ask Finn what work there is" when not asked(actor) once {
    Says "'Woods,' says Finn.".
    On discuss { Assert asked(actor). Increase quantity(actor, gold) by 2. }
  }
  Topic stones with finn "Ask Finn about the stones" when not knows(actor, stones_known) once {
    Says "'Up the ride,' says Finn.".
    On discuss { Assert knows(actor, stones_known). }
  }
  Objective aim when not asked(party) toward finn "Ask Finn what work there is.".
  Goal false.`;
const sorted = (xs: readonly string[]) => [...new Set(xs)].sort();
describe("a talk's rows in the runner", () => {
  it('carry their own leaves, as the page draws them, never the opener\'s whole set', async () => {
    const t = await Tiny.start(house, { horizon: ['probing', 'inhabitants'], follow: 'aim' });
    const framed = MenuTree.framed({ screen: t.screen, leaf: t.leaf } as unknown as Frame);
    const place = MenuTree.question(framed, { kind: 'place', page: 0 })!.place!;
    // The page's leaves of each thing to say inside Finn's talk, by its words.
    const drawn = new Map((place.marks['t__finn#talk'] ?? []).map(l =>
      [l.id.split('/').at(-1)!.replace(/^0:/, ''), sorted(l.witnesses.flatMap(w => w.aspects))]));
    const r = new Runner(t.session);
    r.said();
    const talk = await r.ask(JSON.stringify({ act: 'focus:talk:t__finn' })) as Said;
    const rows = RunnerOffer.flat([...talk.offer.primary, ...talk.offer.rest]).filter(o => /^Ask Finn/.test(o.label));
    expect(rows.map(o => [o.label, sorted(o.aspects)])).toEqual([
      ['Ask Finn what work there is', ['payoff', 'undertaking']], ['Ask Finn about the stones', ['knowledge']]]);
    const stones = rows.find(o => o.does === 't__stones')!;
    await r.ask(JSON.stringify({ act: stones.id }));
    expect(t.session.checkpoint().conversation?.lines.filter(l => l.kind === 'you').map(l => l.text))
      .toContain('You ask Finn about the stones.');
    for (const o of rows) { expect(sorted(o.aspects)).toEqual(drawn.get(o.label)!); }
  });
  // Too long for its row on the place's page, it is called there by whom it is asked; under the same words in the talk
  // to her, Rökkurvíg was asked who keeps copies of the bone-house book (the first town by the runner; OR-12421).
  it('say each question in its own words, whatever the place\'s four call it', async () => {
    const long = 'Ask Finn who in all this country keeps copies of the bone-house book, and what they would want for one';
    const t = await Tiny.start(house.replaceAll('Ask Finn what work there is', long),
      { horizon: ['probing', 'inhabitants'], follow: 'aim' }), r = new Runner(t.session);
    const labels = ({ offer: o }: Said) => o.primary.map(x => x.label);
    expect(labels(r.said())).toContain('Talk to Finn');
    expect(labels(await r.ask(JSON.stringify({ act: 'focus:talk:t__finn' })) as Said)).toEqual([long, 'Ask Finn about the stones']);
  });
});
