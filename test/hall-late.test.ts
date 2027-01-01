import { describe, expect, test } from 'bun:test';
import { HallKept, type Kept } from '../src/survival/hall-kept';
import { HallRun } from '../src/survival/hall-run';
import { HallRoom } from '../web/arenas/hall/hall-room';
import late from '../scripts/survival/hall-late.json';

// A run taken up where another stood (OR-14344), by which whatever is seen or felt late in one is judged and measured.
describe('the hall late in a run', () => {
  const room = HallRoom.room(), kept = late as unknown as Kept;
  const begun = (more: Partial<Kept> = {}): { run: HallRun; told: ReturnType<HallRun['resumes']> } => {
    const run = new HallRun('late', HallRoom.ground(room), room);
    return { run, told: run.resumes({ ...kept, at: room.start, ...more }) };
  };
  test('it stands as that one stood, and all that lies there is told', () => {
    const { run, told } = begun(), again = HallKept.of(run);
    expect([again.tick, again.level, again.got]).toEqual([kept.tick, kept.level, kept.got]);
    expect(again.foes).toEqual(kept.foes);
    expect([...again.spells].sort()).toEqual([...kept.spells].sort());
    expect([...again.found].sort()).toEqual([...kept.found].sort());
    expect(told.filter(r => r.kind === 'leaves').length).toBe(kept.gold.length);
    expect(told.filter(r => r.kind === 'lies').length).toBe(kept.things.length);
    expect(run.offers).toBeUndefined();
  });
  test('it goes on from there, and whoever is to be looked at for long is not brought down', () => {
    const { run } = begun({ whole: true });
    for (let i = 0; i < 90; i++) { run.on(room.start); }
    expect(run.fight.tick).toBe(kept.tick + 90);
    expect(run.over).toBe(false);
    const names = run.fight.foes.map(f => f.fighter.id);
    expect(new Set(names).size).toBe(names.length);
  });
});
