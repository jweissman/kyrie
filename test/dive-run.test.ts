import '../src/boot/preload';
import { describe, expect, test } from 'bun:test';
import { Virtues } from '../src/virtues/virtues';
import { DiveRun } from '../src/dive/dive-run';
import { DiveTale } from '../src/dive/dive-tale';
import type { Asked, Said, Turn } from '../src/dive/dive-told';

// The dive of four people (OR-14300), played with no page: what its worker would tell of it, and what is asked.
class Dives {
  // bearer: who bears whatever is found, where they are still up.
  static played(key: string, bearer: string, asks = true): Said[] {
    const said: Said[] = [], run = new DiveRun(key, s => { said.push(s); }, { asks });
    return Virtues.within(() => {
      run.begins();
      for (let last = said.at(-1)!; 'asked' in last; last = said.at(-1)!) {
        const { rows } = last.asked;
        run.takes((rows.find(r => r.id === bearer || r.id === 'tree') ?? rows[0]!).id);
      }
      return said;
    });
  }
  // A tale of a dive, told to its end: whatever is found is borne by whoever is first asked of.
  static told(key: string): { tale: DiveTale; last: () => Said; said: Said[] } {
    const said: Said[] = [], tale = new DiveTale(key, s => { said.push(s); }), last = (): Said => said.at(-1)!;
    Virtues.within(() => {
      tale.begins();
      for (let now = last(); 'asked' in now; now = last()) { tale.takes(now.asked.rows[0]!.id); }
    });
    return { tale, last, said };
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
  test('the same dive over again, with the stone borne by the same one, goes blow for blow as it went', () => {
    const was: Said[] = [], now: Said[] = [], run = new DiveRun('d', s => { was.push(s); });
    Virtues.within(() => {
      run.begins();
      for (let last = was.at(-1)!; 'asked' in last; last = was.at(-1)!) { run.takes(last.asked.rows[0]!.id); }
      new DiveRun('d', s => { now.push(s); }, { asks: false, after: { run, find: 0, to: run.found[0]!.to! } }).begins();
    });
    expect(Dives.turns(now).length).toBeGreaterThan(10);
    expect(Dives.turns(now)).toEqual(Dives.turns(was).slice(-Dives.turns(now).length));
  }, long);
  test('at its end one stone is borne by another, and the two dives are told side by side, by what was done', () => {
    const { tale, last } = Dives.told('c');
    Virtues.within(() => {
      for (const id of ['otherwise', 'stone-0']) { tale.takes(id); }
      const asked = last();
      expect('asked' in asked && asked.asked.rows.map(r => r.id)).toContain('nobody');
      expect('asked' in asked && asked.asked.rows.length).toBeLessThanOrEqual(4);
      tale.takes('nobody');
      const ended = last(), twice = 'ended' in ended ? ended.ended.twice! : undefined;
      expect(twice?.now).toBe('Left lying');
      expect(twice?.rooms.length).toBeGreaterThan(0);
      for (const { was, now } of twice!.rooms) { expect(was).toEndWith('.'); expect(now).toEndWith('.'); }
      expect(tale.tried()).toBe(true);
    });
  }, long);
});
