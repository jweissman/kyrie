import { describe, expect, test } from 'bun:test';
import { PackTelling, type PackTold } from '../src/presentation/pack-told';
import { charmNames, slotNames } from '../src/rules/charms';
import { HallCast } from '../src/survival/hall-cast';
import { HallClock } from '../src/survival/hall-clock';
import { HallHeld } from '../src/survival/hall-held';
import { HallLessons } from '../src/survival/hall-lessons';
import { HallRun } from '../src/survival/hall-run';
import type { Body, Ground, Place, Receipt } from '../src/survival/hall-types';
import { PackMarks } from '../web/arenas/pack/pack-marks';

// What is in each slot, as the page of one's things shows it (OR-14389): the numbers of it are the rules' own.
const open: Ground = { stood: at => at, clear: () => true };
const straw = (n: number, at: Place): Body => {
  const foe = HallCast.foe(900 + n, at);
  return { ...foe, pace: 0, to: 'stays', fighter: { ...foe.fighter, hp: 9000, maxHp: 9000 } };
};
const at = (level: number): HallRun => {
  const run = new HallRun('held', open, { start: [0, 0], doors: [[30, 0]] });
  run.resumes({ tick: 600, at: [0, 0], level, got: 0, spells: [], found: [], foes: [], gold: [], things: [] });
  return run;
};
const told = (run: HallRun): PackTold['spells'] => new PackTelling(run.pack).told.spells;
const loosed = (all: readonly Receipt[]): number => all.filter(r => r.kind === 'looses').length;

describe('what stands in the five slots', () => {
  test('so many go off at once as the page says, at any level, and by the signature too', () => {
    for (const level of [1, 3, 5, 9, 16]) {
      const run = at(level), all = Array.from({ length: 12 }, (_, i): Place => [3 * Math.cos(i / 2), 3 * Math.sin(i / 2)]);
      for (const [n, to] of all.entries()) { run.fight.enters(straw(n, to)); }
      const first = Array.from({ length: HallClock.ticks }, () => loosed(run.fight.on([0, 0]))).find(n => n > 0);
      const [missile] = HallHeld.of(run.pack), signature = HallHeld.of(run.pack).at(-1)!;
      expect([level, missile!.many]).toEqual([level, first!]);
      expect(told(run)[0]!.many).toBe(first! > 1 ? `${first!} at once` : 'One at a time');
      const signed = run.fight.on([0, 0], { signs: [1, 0] });
      expect(signed.filter(r => r.kind === 'looses' && r.toward)).toHaveLength(signature.many);
      expect(told(run).at(-1)!.many).toBe(`${signature.many} at once`);
    }
  });
  test('there is a row for each, and one that has nothing is told to be empty', () => {
    const rows = told(at(1));
    expect(rows.map(r => r.slot)).toEqual([...slotNames]);
    expect(rows.map(r => r.name)).toEqual(['Magic Missile', undefined, undefined, undefined, 'Magic Missile']);
    expect(rows.map(r => r.charms)).toEqual([[], [], [], [], []]);
  });
  test('every charm is said on what it is on, in the words of the card that it was chosen by', () => {
    const run = at(6), self = HallLessons.charms.fork!;
    run.resumes({ tick: 600, at: [0, 0], level: 6, got: 0, spells: ['burning_hands'], found: [], foes: [], gold: [], things: [],
      charms: { slots: { aura: 'fork', signature: 'fork' }, grafts: { magic_missile: ['fork', 'fork'], burning_hands: ['fork'] } } });
    const [missile, area, aura, reaction, signature] = told(run);
    expect(missile!.charms.map(c => c.says)).toEqual([self.on.magic_missile!, self.on.magic_missile!]);
    expect([missile!.room, area!.room]).toEqual([0, 1]);
    expect([area!.many, area!.charms[0]!.says]).toEqual(['2 at once', self.on.burning_hands!]);
    expect([aura!.name, aura!.charms]).toEqual([undefined, [{ of: 'fork', name: 'Fork', says: self.alone.aura! }]]);
    expect(reaction!.charms).toEqual([]);
    expect(signature!.charms.map(c => c.name)).toEqual(['Fork']);
  });
  test('whatever was chosen at a level is there at once', () => {
    const run = new HallRun('chosen', open, { start: [0, 0], doors: [[30, 0]] }), names: string[] = [];
    Object.assign(run.fight.player.fighter, { hp: 9000, maxHp: 9000 });
    for (let tick = 0; tick < 4000 && names.length < 3; tick++) {
      if (!run.offers) { Object.assign(run, { got: run.standing.needs }); run.on([0, 0]); continue; }
      const { offers } = run, { slot, name } = HallLessons.told(offers)[0]!, { spells, charm, slots } = offers;
      run.on([0, 0], { takes: 0 });
      const rows = told(run), row = charm ? rows.find(r => r.slot === slots![0]!.slot)! : rows.find(r => r.of === spells[0])!;
      expect(charm ? [row.label, row.charms.at(-1)!.of] : row.name).toEqual(charm ? [slot!, charm] : name);
      names.push(charm ?? spells[0]!);
    }
    expect(names).toHaveLength(3);
  });
  test('each spell of the hall and each charm has a picture of its own', () => {
    const all = [...HallLessons.ids, ...charmNames, 'magic_missile', 'signature', 'set', 'room', 'none', 'you'];
    expect(all.filter(id => !PackMarks.has(id))).toEqual([]);
  });
});
