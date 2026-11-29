import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';
import { Doable } from '../../src/presentation/doable';
import { Grave } from '../../src/presentation/grave';

// A choice made from the engine's rows where a client's menu holds none (a lens's act, one of the four) asks what the
// scene's own choice asks before it is done (OR-2821: the founder's statue, test/fixtures/probes/grave, was broken at
// one touch from the things lens, Doable.choice having made the act without its Grave).
const square = `
  Place square "the square" is room at 0, 0 outdoors.
  Company party "You" of 1 at square.
  Thing statue "the founder's statue" at square {
    State whole "The founder's statue stands in the square.". State broken "The statue lies in pieces.". }
  Action break_statue(actor: group, site: place) "Break the founder's statue" {
    Grave "broken, it stays broken".
    Requires able(actor) and at(actor, site) and at(actor, square) and state(statue, whole).
    On success { Assert state(statue, broken). }
    Result "It goes over, and breaks.".
  }
  Goal false.`;
describe('a grave act made from the engine\'s rows', () => {
  it('asks before it is done, as the scene\'s own choice does', async () => {
    const t = await Tiny.start(square, { horizon: ['probing'] });
    const rows = Doable.flat(Doable.of(t.glance, t.screen)), row = rows.find(r => /Break/.test(r.label));
    expect(row?.does).toBeTruthy();
    const made = Doable.choice(t.glance, t.screen, row!.id, { label: row!.label, command: row!.does });
    expect(made?.grave).toBe('broken, it stays broken');
    expect(Grave.said(made!)).toContain('It cannot be undone.');
  });
});
