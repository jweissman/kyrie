import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';
import { MenuTree } from '../../src/frame/menu-tree';
import { FourAsks } from '../../src/presentation/four-asks';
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
  Place house "the house" is room at 0, 0.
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
    // And the runner's rows say what they do.
    const r = new Runner(t.session), said = r.said();
    for (const o of said.offer.primary.filter(x => /#talk$/.test(x.id))) {
      expect([o.label, o.does?.startsWith('talk_to(')]).toEqual([o.label, /^Talk to [\w ]+$/.test(o.label)]);
    }
  });
});
