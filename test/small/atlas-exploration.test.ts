import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';
import { Aspects } from '../../src/presentation/aspects';
import type { Why } from '../../src/presentation/glance-types';

// Exploration means one thing: a way toward somewhere not yet been (DR-369, OR-10742). What is led for a look, a sign,
// the place's own act or the way back out is led where it always was, and bears nothing (OR-8305: sixty rows of eight
// routes had borne it and brought nothing new).
const yard = `
  Place town "Weir" is settlement at 0, 0.
  Place yard "the yard" is room within town at 0, 0 outdoors.
  Place lane "the lane" is room within town at 1, 0 outdoors.
  Passage gate "the gate" is path between yard and lane.
  Company party "You" of 1 at yard.
  Thing cart "a cart" at yard {
    State whole "A cart stands here.".
    State tipped "The cart lies on its side.".
    Change tip "Tip the cart" from whole to tipped.
  }
  Goal false.`;
const drawn = (why: Why, at: { to?: string; visited?: boolean }) =>
  Aspects.of({ whys: [why], marks: [], ...at }).includes('exploration');

describe('exploration', () => {
  it('is a way toward somewhere not yet been, or on from one been to the unseen, whatever it is led for', () => {
    const every = [...Object.keys(Aspects.by), 'own', 'sign', 'unlooked', 'out', 'retreat', 'way'] as Why[];
    // But for an hour off the tracks, no way at all, and only ever to somewhere not yet known (OR-8560).
    const by = (at: { to?: string; visited?: boolean }) => every.filter(w => w !== 'explore' && drawn(w, at)).sort();
    expect(drawn('explore', {})).toBe(true);
    expect(by({ to: 'b' })).toEqual(['deeper', 'held', 'leads', 'onward', 'unvisited']);
    expect(by({ to: 'b', visited: true })).toEqual(['leads']);
    expect(by({})).toEqual([]);
  });
  it('is on the way not taken alone, and an act led for itself bears nothing where it stands as it stood', async () => {
    const t = await Tiny.start(yard, { horizon: ['services', 'probing'] });
    const rows = [...t.glance.offer!.primary, ...t.glance.offer!.rest];
    expect(rows.filter(r => r.aspects.includes('exploration')).map(r => r.choice)).toEqual(['exit:t__lane']);
    const cart = t.glance.acts.find(a => a.command === 'change_thing(t__cart_tip)')!;
    expect([cart.whys, cart.aspects, cart.weighs]).toEqual([['own'], [], true]);
    // Among what is marked, and before what is neither led nor marked, as it had been.
    const plain = rows.findIndex(r => !r.aspects.length && !r.weighs);
    expect(rows.findIndex(r => r.choice === cart.choice)).toBeLessThan(plain);
    await t.play('the lane', 'the yard');
    expect(t.glance.acts.filter(a => a.aspects.includes('exploration')).map(a => a.choice)).toEqual([]);
  });
});
