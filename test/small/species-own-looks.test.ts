import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';

// A species written like another looks as its author describes it, never as its model does (OR-2429): the ravine's
// sweeping-engine, written like a rat, had been told on the page as "A brown rat of the barns, long-tailed and
// sharp-faced", its own description unused, because the rat's looks were merged over it. A kind like another with no
// description of its own still looks as its model does.
const gallery = (described: string) => `
  Place deep "the gallery" is room.
  Company party "You" of 1 at deep.
  Species engine_kind "a sweeping-engine" like rat${described}.
  Person tender "the sweeping-engine" at deep { Species engine_kind. Numbers 1. Level 1. Temperament territorial. Lair deep. }
  Goal false.`;
const machine = 'A machine of the House, all brushes and brass, that sweeps the gallery floor.';
describe('a species written like another', () => {
  it('looks as its own description says, in its entry and where it is first told', async () => {
    const t = await Tiny.start(gallery(` described "${machine}"`), { horizon: ['inhabitants'] });
    const engine = t.screen.people.find(p => p.id === 't__tender')!;
    expect(engine.entry?.looks).toBe(machine);
    expect(t.glance.life?.text).toContain('A machine of the House');
    expect(JSON.stringify([engine.entry, t.glance.life])).not.toMatch(/rat of the barns/);
  });
  it("looks as its model where it has no description of its own", async () => {
    const t = await Tiny.start(gallery(''), { horizon: ['inhabitants'] });
    expect(t.screen.people.find(p => p.id === 't__tender')!.entry?.looks).toMatch(/^A brown rat of the barns/);
  });
  // A church cat out of its grave had been told of as "A lean tabby cat on a wall-top" (OR-13290).
  it('looks dead first, where it is the dead of its kind', async () => {
    const t = await Tiny.start(gallery('').replace('Species engine_kind. Numbers', 'Species cat. Variant zombie. Numbers'),
      { horizon: ['inhabitants'] });
    const { looks } = t.screen.people.find(p => p.id === 't__tender')!.entry!;
    expect(looks).toStartWith('One of the dead, up and walking');
  });
});
