import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';
import { MenuTree } from '../../src/frame/menu-tree';
import { FourAsks } from '../../src/presentation/four-asks';
import { Doable } from '../../src/presentation/doable';
import { Runner } from '../../src/cli/runner';
import type { Frame } from '../../src/creation/protocol';

// One of the four asks at its press only the question its label says (OR-8201). A talk the offer fills the four with
// (one the glance does not lead for a word) is titled "Talk to Bran Ross", and had asked his question when pressed
// (FourAsks read the offer's reasons where the title read the glance's): in Oakhythe's taproom "Talk to Oswy Hart"
// asked about the antlers. A talk led for its question is called by it, and asks it (OR-2324).
const drover = (n: string) => `
  Person p${n.toLowerCase()} "${n} Ross" at house { Role "a drover". Ancestry human. Peaceable. Pronouns he. }
  Entity f${n.toLowerCase()}: fact "${n} knows the road.".
  Topic t${n.toLowerCase()} with p${n.toLowerCase()} "Ask ${n} Ross about the road" when true once {
    Says "'The road goes on, says ${n}.'". On discuss { Assert knows(actor, f${n.toLowerCase()}). } }`;
const house = `
  Place house "the house" is room.
  Company party "You" of 1 at house.
  ${['Ada', 'Bran', 'Cai', 'Dai', 'Eli'].map(drover).join('\n')}
  Goal false.`;
describe('one of the four, pressed', () => {
  it('asks the question its label says, and only that', async () => {
    const t = await Tiny.start(house, { horizon: ['probing', 'inhabitants'] });
    await t.perform('wait');
    const framed = MenuTree.framed({ screen: t.screen, leaf: t.leaf } as unknown as Frame);
    const q = MenuTree.question(framed, { kind: 'place', page: 0 })!.place!;
    const four = q.rows.slice(0, q.promoted).filter(r => r.opens === 'talk');
    expect(four.length).toBeGreaterThan(1);
    const asks = four.map(r => [q.depths?.[r.id]?.title ?? r.label,
      FourAsks.after({ glance: t.glance, screen: t.screen, place: q }, r.command!)] as const);
    // Each that asks says so; each called only "Talk to …" asks nothing.
    for (const [title, word] of asks) { expect([title, !!word]).toEqual([title, !/^Talk to [\w ]+$/.test(title)]); }
    expect(asks.some(([, w]) => !w)).toBe(true);
    // Led for one word and holding another that came first, it is called by the one the aim waits on, and asks that
    // (blind run v3-13: "Ask Aiden after Payn Sallow", gold for the bell he was to be given, had said nothing).
    const talk = q.rows.find(r => r.label === 'Talk to Ada Ross')!, led = { choice: talk.id, command: talk.command!, for: 't__tada',
      label: talk.label, subject: 't__pada', why: 'named', facets: ['aimed'], tier: 0, whys: ['named'], marks: [],
      aspects: ['undertaking'], words: { t__tada: 'Ask Ada Ross about the road', t__old: 'Ask Ada Ross for news' },
      inside: [{ command: 't__old', aspects: [], whys: ['opened'] }, { command: 't__tada', aspects: ['undertaking'], whys: ['named'] }] };
    const acts = [led, ...t.glance.acts.filter(x => x.choice !== talk.id)];
    const glance = { ...t.glance, acts } as unknown as typeof t.glance;
    const place = { rows: [talk], promoted: 1 };
    expect(FourAsks.after({ glance, screen: t.screen, place }, talk.command!)).toBe('t__tada');
    expect(Doable.one(glance, t.screen, talk.id, talk.command)?.called).toBe('Ask Ada Ross about the road');
    // And the runner's rows say what they do.
    const r = new Runner(t.session), said = r.said();
    for (const o of said.offer.primary.filter(x => /#talk$/.test(x.id))) {
      expect([o.label, o.does?.startsWith('talk_to(')]).toEqual([o.label, /^Talk to [\w ]+$/.test(o.label)]);
    }
  });
});
