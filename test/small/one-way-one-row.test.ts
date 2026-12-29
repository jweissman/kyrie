import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';
import { Glance } from '../../src/presentation/glance';

// One act is one row (OR-12917). A journey stopped a step short of where it was bound had been gone on with first of
// the four, "Go on to the old corn-store", over the aim's own gold way there, "To the old corn-store".
const street = `
  Place green "the green" is room outdoors.
  Place street "the street" is room outdoors.
  Place store "the corn-store" is room outdoors.
  Passage lane "the lane" is path between green and street.
  Passage step "the step" is path between street and store.
  Company party "You" of 1 at green.
  Objective rats when not been(party, store) toward store "Go to {store}, and see to the rats.".
  Goal false.`;
describe('a journey held', () => {
  it('is gone on with first, but where its end is a step off and led to already', async () => {
    const t = (await Tiny.start(street, { horizon: [] })).follow('rats');
    const bound = { id: 't__store', name: 'the corn-store', minutes: 2 };
    const led = () => Glance.held(t.glance, { bound }, t.screen).acts.map(a => a.label);
    expect(led()).toContain('Go on to the corn-store');
    await t.perform('go(t__lane,t__street)');
    expect(led().filter(l => l.includes('the corn-store'))).toEqual(['To the corn-store']);
  });
  // Nor beside the way there where nothing leads by it: "Go on to Aiden's house", lit, over "To Aiden's house" (the
  // impatient presser's cold play of the live village, 28 December: v3-11, P146; OR-13391).
  it('is gone on to by the way itself where its end is a step off, first, though nothing else leads there', async () => {
    const t = await (await Tiny.start(street, { horizon: [] })).perform('go(t__lane,t__street)');
    const bound = { id: 't__store', name: 'the corn-store', minutes: 2 }, way = 'exit:t__store';
    const { offer } = t.glance, acts = t.glance.acts.filter(a => a.choice !== way);
    const other = [...offer!.primary.filter(o => o.choice !== way), ...offer!.primary.filter(o => o.choice === way)];
    const held = Glance.held({ ...t.glance, acts, offer: { ...offer!, primary: other } }, { bound }, t.screen);
    for (const rows of [held.acts, [...held.offer!.primary, ...held.offer!.rest]]) {
      expect(rows.filter(r => r.label.includes('the corn-store')).map(r => [r.choice, r.command, r.label]))
        .toEqual([[way, 'go(t__step,t__store)', 'To the corn-store']]);
    }
    expect([held.acts[0]!.why, held.offer!.primary[0]!.to]).toEqual(['bound', 't__store']);
    expect(held.ways).not.toContain(way);
  });
  // "Go on to the fishing-hut" beside "To the fishing-hut", by the landing and the ride (two readers, 28 December).
  it('is not gone on with beside a way led to its end from further off', async () => {
    const t = (await Tiny.start(street, { horizon: [] })).follow('rats');
    const bound = { id: 't__store', name: 'the corn-store', minutes: 2 }, [way] = t.glance.acts;
    const led = (to: string) => Glance.held({ ...t.glance, acts: [{ ...way!, label: 'To the corn-store', to }] }, { bound },
      t.screen).acts.map(a => a.label);
    expect(led('t__store')).toEqual(['To the corn-store']);
    expect(led('t__street')).toContain('Go on to the corn-store');
  });
  it('is gold where it is itself the step that the aim asks, and says why', async () => {
    const t = (await Tiny.start(street, { horizon: [] })).follow('rats'), choice = 'travel:t__store';
    const bound = { id: 't__store', name: 'the corn-store', minutes: 2 }, way = t.glance.acts[0]!;
    const held = Glance.held({ ...t.glance, acts: [{ ...way, exit: undefined, choice, command: choice }],
      continuance: { kind: 'gilded', witness: choice, said: 'Ask Hob, at the corn-store.', need: true } }, { bound }, t.screen);
    expect(held.acts.map(a => [a.choice, a.aspects, !!a.continues])).toEqual([[choice, ['undertaking'], true]]);
  });
});
