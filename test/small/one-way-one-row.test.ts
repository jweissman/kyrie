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
  // "Go on to the fishing-hut" beside "To the fishing-hut", by the landing and the ride (two readers, 28 December).
  it('is not gone on with beside a way led to its end from further off', async () => {
    const t = (await Tiny.start(street, { horizon: [] })).follow('rats');
    const bound = { id: 't__store', name: 'the corn-store', minutes: 2 }, [way] = t.glance.acts;
    const led = (to: string) => Glance.held({ ...t.glance, acts: [{ ...way!, label: 'To the corn-store', to }] }, { bound },
      t.screen).acts.map(a => a.label);
    expect(led('t__store')).toEqual(['To the corn-store']);
    expect(led('t__street')).toContain('Go on to the corn-store');
  });
});
