import { describe, expect, test } from 'bun:test';
import { ArenaBook } from '../scripts/arenas/arena-book';
import { HallCast } from '../src/survival/hall-cast';
import { HallCharger } from '../src/survival/hall-charger';
import { HallClock } from '../src/survival/hall-clock';
import { HallFight } from '../src/survival/hall-fight';
import { HallLessons } from '../src/survival/hall-lessons';
import { HallSpace } from '../src/survival/hall-space';
import type { Body, Ground, Place, Receipt, SpellId } from '../src/survival/hall-types';
import { ArenaSheets } from '../src/topology/arenas/arena-sheets';
import { HallRoom } from '../web/arenas/hall/hall-room';

// A great boar charges in a line, and cannot turn (DR-772, OR-14438): whoever goes out of the line is not struck, and
// has it run into a wall, which stuns it, or over the edge of a quay, where it is gone.
const open: Ground = { stood: at => at, clear: () => true, size: [80, 80] }, home: Place = [40, 40];
type Kind = Receipt['kind'];
type Goes = (you: Place, told: readonly Receipt[]) => Place;
const { ticks } = HallClock, pace = 6.75 / ticks;
interface Seen { fight: HallFight; boar: Body; all: Receipt[] }
interface How { seconds?: number; at?: Place; off?: Place; hp?: number; more?: Body[]; spell?: SpellId; ground?: Ground;
  lives?: boolean; key?: string; each?: (seen: Seen) => void }
const fought = (goes: Goes, { seconds = 12, at = home, off = [8, 0], hp = 9000, more = [], spell, ground = open,
  lives = true, key = 'one', each }: How = {}): Seen => {
  const you = HallCast.you(at), there = ground.stood([at[0] + off[0], at[1] + off[1]], 0.7);
  // As quick as it is by the time that it comes (HallTide.quickens).
  const boar = { ...HallCast.comes('boar', 1, there), pace: 8 };
  Object.assign(you.fighter, { hp, maxHp: hp });
  const own = spell === HallLessons.own, slots = own ? [HallCast.spells().slot] : [];
  const fight = new HallFight(key, ground, you, { foes: [boar, ...more], slots });
  const seen: Seen = { fight, boar, all: [] };
  [fight.tick, fight.level] = [200 * ticks, 12];
  if (spell) { fight.slots.holds([spell]); }
  for (let i = 0; i < seconds * ticks && !fight.over; i++) {
    if (lives && boar.fighter.hp > 0) { boar.fighter.hp = boar.fighter.maxHp; }
    seen.all.push(...fight.on(goes(you.at, seen.all)));
    each?.(seen);
  }
  return seen;
};
const of = <K extends Kind>(all: readonly Receipt[], kind: K): Extract<Receipt, { kind: K }>[] =>
  all.filter((r): r is Extract<Receipt, { kind: K }> => r.kind === kind);
const struck = (all: readonly Receipt[]): Receipt[] => of(all, 'harms').filter(h => h.who === 'you' && h.by === 'boar-1');
const stands: Goes = you => you;
// Straight aside from the last line that was marked, from when it is, for as long as they are in it.
const aside: Goes = (you, all) => {
  const line = of(all, 'lines').at(-1);
  if (!line || HallSpace.past(line.at, line.to, you) > line.wide + 0.9) { return you; }
  const [x, y] = HallSpace.way(line.at, line.to);
  const side = (you[0] - line.at[0]) * -y + (you[1] - line.at[1]) * x < 0 ? -1 : 1;
  return [you[0] - y * side * pace, you[1] + x * side * pace];
};
// A floor with a wall of so many squares' depth from some way across, and one with water there.
const wall: Ground = { ...open, stood: ([x, y], round) => [Math.max(x, 30 + round), y],
  clear: (a, b) => a[0] > 30 && b[0] > 30 };
const quay: Ground = { ...wall, deep: ([x]) => x < 30 ? 2 : undefined };

describe('a great boar', () => {
  test('marks its line half a second before it runs, and runs along that and no other', () => {
    const { all } = fought(aside), lines = of(all, 'lines'), runs = of(all, 'rushes');
    expect(runs.length).toBeGreaterThan(1);
    for (const run of runs) {
      const line = lines.findLast(l => l.tick <= run.tick)!;
      expect((run.tick - line.tick) / ticks).toBeGreaterThanOrEqual(0.5);
      expect(HallSpace.past(line.at, line.to, run.to)).toBeLessThan(0.05);
    }
    // It is never off it, and never goes back.
    let line: { at: Place; to: Place } | undefined, off = 0, was = Infinity, back = 0;
    fought(aside, { each: ({ boar, all: told }) => {
      const last = told.findLast(r => r.kind === 'rushes' || r.kind === 'lowers'), { fighter: { hp }, at } = boar;
      if (last?.kind !== 'rushes' || !hp || was < 0.01) { [line, was] = [undefined, last?.kind === 'rushes' ? was : Infinity]; return; }
      line = last;
      const left = HallSpace.far(at, line.to);
      if (left > was + 0.01) { back++; }
      [off, was] = [Math.max(off, HallSpace.past(line.at, line.to, at)), left];
    } });
    expect([off < 0.05, back]).toEqual([true, 0]);
  });
  test('strikes whoever stands in it once in a run, and nobody who goes out of it', () => {
    const stood = fought(stands), went = fought(aside);
    expect(struck(stood.all).length).toBeGreaterThan(1);
    expect(struck(stood.all).length).toBeLessThanOrEqual(of(stood.all, 'rushes').length);
    expect([of(went.all, 'rushes').length > 1, struck(went.all)]).toEqual([true, []]);
  });
  test('is stunned by a wall, and everything tells twice on it then, and half until its first run is over', () => {
    const at: Place = [34, 40], { all } = fought(aside, { at, ground: wall, seconds: 2.2 }), [met] = of(all, 'crashes');
    expect(met!.at[0]).toBeLessThan(31);
    expect(of(all, 'harms').filter(h => h.who === 'boar-1' && h.with === 'thrown').length).toBe(1);
    const sum = { open: [0, 0], fierce: [0, 0] }, seen = new Set<string>();
    fought(aside, { at, ground: wall, seconds: 60, spell: 'magic_missile', each: ({ boar: { fighter }, all: told }) => {
      const now = told.at(-1)?.tick, last = told.findLast(r => ['lowers', 'lines', 'rushes', 'crashes'].includes(r.kind));
      const how = fighter.equipment.body!.defenses?.map(d => 'amount' in d ? d.amount : 0).join() ?? '';
      if (last) { seen.add(`${last.kind} ${how}`); }
      if (how !== '-1' && how !== '0.5') { return; }
      for (const h of of(told, 'harms').filter(r => r.tick === now && r.with === 'magic_missile')) {
        const to = sum[how === '-1' ? 'open' : 'fierce'];
        to[0]! += h.harm; to[1]!++;
      }
    } });
    expect(Math.min(sum.open[1]!, sum.fierce[1]!)).toBeGreaterThan(5);
    expect(sum.open[0]! / sum.open[1]!).toBeGreaterThan(3 * sum.fierce[0]! / sum.fierce[1]!);
    // Each only as long as it lasts, and then it has its own hide again.
    for (const one of ['lowers 0.5', 'lines 0.5', 'rushes 0.5', 'crashes -1', 'crashes ', 'rushes ']) {
      expect([one, seen.has(one)]).toEqual([one, true]);
    }
    expect([...seen].filter(one => one === 'lowers -1' || one === 'rushes -1')).toEqual([]);
  });
  test('goes over the edge of a quay if nobody is there to stop it, and what it leaves lies on the quay', () => {
    const { all, fight, boar } = fought(aside, { at: [34, 40], ground: quay, seconds: 4 });
    const [gone] = of(all, 'sinks'), [fell] = of(all, 'falls');
    expect([gone?.who, fell?.who, fight.foes.length]).toEqual(['boar-1', 'boar-1', 0]);
    expect(gone!.at[0]).toBeLessThan(30);
    expect(boar.at[0]).toBeGreaterThan(30);
    expect(of(all, 'crashes')).toEqual([]);
  });
  test('bowls the lesser aside who are in its way, and is not stopped by them', () => {
    const rats = [3, 4, 5, 6].map(n => HallCast.foe(n, [40 + n, 40.1]));
    const { all } = fought(stands, { more: rats, seconds: 2 }), thrown = new Set(of(all, 'flies').map(f => f.who));
    expect(thrown.size).toBeGreaterThanOrEqual(3);
    expect(of(all, 'swings').some(s => s.who === 'boar-1')).toBe(true);
  });
  // As one does with a rat: round and round, while the spells see to it.
  const rounds = (): Goes => {
    let turn = 0;
    return ([x, y]) => { turn += pace / 5; return [x + Math.cos(turn) * pace, y + Math.sin(turn) * pace]; };
  };
  test('in ten fights it has the better of whoever takes it for a rat, and never of one who goes aside', () => {
    const ends = (goes: () => Goes): number[] => Array.from({ length: 10 }, (_, n) => {
      const turn = n * 2 * Math.PI / 10, hp = HallCast.hp(HallCharger.comes.level);
      const { fight: { player: { fighter } } } = fought(goes(), { hp, key: `run-${n}`, seconds: 20, off: [Math.cos(turn) * 8, Math.sin(turn) * 8] });
      return fighter.hp / fighter.maxHp;
    });
    for (const rat of [rounds, (): Goes => stands]) { expect(Math.max(...ends(rat))).toBeLessThan(0.3); }
    expect(Math.min(...ends(() => aside))).toBe(1);
  });
  test('is the hardier the later it comes, and no more than the books let it grow', () => {
    const hp = [1, 10, 15, 20].map(level => HallCast.comes('boar', 1, home, level).fighter.maxHp);
    expect(hp).toEqual([52, 52, 89, 119]);
  });
  test('no first blow of it fells anybody', () => {
    for (let n = 0; n < 20; n++) {
      let first: number | undefined;
      fought(stands, { hp: 12, off: [6 + n / 10, n / 5], seconds: 3,
        each: ({ fight: { player: { fighter } } }) => { if (fighter.hp < 12) { first ??= fighter.hp; } } });
      expect(first).toBeGreaterThan(0);
    }
  });
  const places = ['hall-of-the-tree', 'harbour-bay', 'wending-cross'];
  test.each(places)('ends its run where it can stand, or in the water: %s', kind => {
    const sheet = HallRoom.sheet(kind, k => ArenaSheets.sheet(ArenaBook.all.laid(k, 'one')));
    const ground = HallRoom.ground(sheet), at = ground.stood(sheet.start, 0.7);
    for (let i = 0; i < 32; i++) {
      const turn = i * Math.PI / 16, way: Place = [Math.cos(turn), Math.sin(turn)];
      const { to, ends } = HallCharger.course(ground, { at, round: 0.7 }, way, 17);
      const dry = ends === 'edge' || (!ground.stopped?.(to) && HallSpace.far(ground.stood(to, 0.7), to) < 0.15);
      expect([i, dry]).toEqual([i, true]);
    }
  });
  const marks: Partial<Record<SpellId, Kind>> = { force_shield: 'turned', web: 'touches', gust_of_wind: 'flies', ray_of_frost: 'chills', cone_of_cold: 'chills' };
  // It is no spell, and no arrow. Grease slows it, and it is too heavy to be thrown by a note, which puts it back.
  const none: readonly SpellId[] = ['invulnerability', 'protection_from_arrows', 'grease', 'shatter'];
  test.each(['grease', 'shatter'] as const)('%s slows it, or puts it back', spell => {
    let much = 0;
    fought(stands, { spell, seconds: 20, each: ({ boar: { slips = 1, flung } }) => {
      if (slips < 1 || flung) { much++; }
    } });
    expect([spell, much > 0]).toEqual([spell, true]);
  });
  test.each((Object.keys(HallLessons.all) as SpellId[]).filter(s => !none.includes(s)))('%s does something to it', spell => {
    const kind = marks[spell] ?? 'harms', { all } = fought(stands, { spell, seconds: 30 });
    const on = all.filter(r => r.kind === kind && (kind === 'turned' || ('who' in r && r.who === 'boar-1')));
    expect([spell, on.length > 0]).toEqual([spell, true]);
  });
});
