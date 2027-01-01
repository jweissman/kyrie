import '../src/boot/preload';
import { describe, expect, test } from 'bun:test';
import { Virtues } from '../scripts/balance/virtues';
import { DiveRun } from '../web/arenas/dive/dive-run';
import type { Asked, Said, Turn } from '../web/arenas/dive/dive-told';

// The dive of four people (OR-14300), played with no page: what its worker would tell of it, and what is asked.
class Dives {
  // bearer: who bears whatever is found, where they are still up.
  static played(key: string, bearer: string, asks = true): Said[] {
    const said: Said[] = [], run = new DiveRun(key, s => { said.push(s); }, { asks });
    return Virtues.within(() => {
      run.begins();
      for (let last = said.at(-1)!; 'asked' in last; last = said.at(-1)!) {
        const { rows } = last.asked;
        run.takes((rows.find(r => r.id === bearer) ?? rows[0]!).id);
      }
      return said;
    });
  }
  static turns(said: readonly Said[]): Turn[] { return said.flatMap(s => 'turn' in s ? [s.turn] : []); }
  static asked(said: readonly Said[]): Asked[] { return said.flatMap(s => 'asked' in s ? [s.asked] : []); }
}

// Every act that could be done is tried where one could fall, and that is the whole of the time.
const long = 30_000;
describe('the dive of four people', () => {
  test('goes the same way again by the same key and the same answers, to an end that tells of each of them', () => {
    const said = Dives.played('d', 'cleric'), last = said.at(-1)!;
    expect(Dives.played('d', 'cleric')).toEqual(said);
    expect('ended' in last && last.ended.says).toHaveLength(4);
  }, long);
  test('asks who bears a thing between two fights, and stops in one only where somebody could fall', () => {
    const asked = Dives.asked(Dives.played('c', 'cleric'));
    expect(asked.some(a => a.of === 'danger')).toBe(true);
    expect(asked.some(a => a.of === 'find')).toBe(true);
    for (const { of, rows, title } of asked) {
      expect(rows.length).toBeLessThanOrEqual(4);
      if (of === 'danger') { expect(title).toEndWith('could fall.'); expect(rows.length).toBeGreaterThan(1); }
    }
  }, long);
  test('whoever bears the tree stands before others, and a blow meant for one of them is told as theirs', () => {
    const turns = ['b', 'c', 'd', 'e', 'f', 'g'].flatMap(key => Dives.turns(Dives.played(key, 'cleric', false)));
    const took = turns.filter(t => t.meant), stood = turns.filter(t => t.stands.some(s => s.before));
    expect(stood.length).toBeGreaterThan(0);
    expect(took.length).toBeGreaterThan(0);
    for (const t of took) { expect(t.at).not.toBe(t.meant); expect(t.says).toContain('stands before them'); }
  });
});
