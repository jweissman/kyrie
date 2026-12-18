import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';
import { MenuTree, type Told } from '../../src/frame/menu-tree';

// A lens that draws an act done at a way, never its going, still keeps the way out above it (OR-10270). On s0, a
// thief's life in the barrow (the quality gate's told walk, 26 December: nineteen turns from the back-stone to the
// great cave): the things lens drew "Draw out what is in the foot of the stair, and wait for it here", an act on the
// stair's way that moves no one, and LensKept had counted it the lens's own way out, so "To the cross-chamber", the
// four's way out, was on no row of the lens.
const world = `
  Place mine "the old mine" is site at 0, 0.
  Place yard "the shaft bottom" is room within mine at 0, 0 underground.
  Place haulage "the haulage" is room within mine at 1, 0 underground.
  Place drift "the drift" is room within mine at 0, 1 underground.
  Passage run "the haulage way" is passage between yard and haulage.
  Passage up "the drift way" is passage between yard and drift.
  Person pumpers "the pump's dwellers" at haulage { Role "what lives by the pump". Species rat. Numbers 2. Level 1. Temperament savage. }
  Initially Assert drawable(pumpers).
  Thing coins "scattered coins" at yard { State lying "Coins lie scattered.". State gathered "The coins are gathered.".
    Change gather "Gather up the coins" from lying to gathered. }
  Company party "You" of 1 at yard.
  Goal false.`;
describe('the things lens, drawing an act done at a way', () => {
  it('keeps a way out the four led in reach', async () => {
    const t = await Tiny.start(world, { horizon: ['inhabitants', 'canon', 'probing'],
      party: [{ name: 'Odile', raceId: 'human', classId: 'warrior' }] });
    const led = t.glance.acts ?? [], ways = led.filter(a => /^go\(/.test(a.command ?? ''));
    const asked = MenuTree.of({ screen: t.screen, leaf: t.leaf } as unknown as Told).lenses!.things!;
    const rows = Object.values(asked.levels).flatMap(l => l.rows.flatMap(r => [r.id, r.command ?? '']));
    expect(rows.some(r => r.startsWith('draw_out('))).toBe(true);
    expect(ways.length).toBeGreaterThan(0);
    expect(ways.filter(a => rows.includes(a.choice) || rows.includes(a.command!)).map(a => a.label)).not.toEqual([]);
  });
});
