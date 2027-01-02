import { describe, expect, test } from 'bun:test';
import { ArenaBook } from '../scripts/arenas/arena-book';
import { Pace } from '../src/rules/pace';
import { HallCast } from '../src/survival/hall-cast';
import { HallClock } from '../src/survival/hall-clock';
import { HallCharger } from '../src/survival/hall-charger';
import { HallDuels } from '../src/survival/hall-duels';
import { HallFight } from '../src/survival/hall-fight';
import { HallLessons } from '../src/survival/hall-lessons';
import { HallSpace } from '../src/survival/hall-space';
import type { Body, Ground, Hand, Place, Receipt, SpellId } from '../src/survival/hall-types';
import { ArenaSheets } from '../src/topology/arenas/arena-sheets';
import { HallRoom } from '../web/arenas/hall/hall-room';

// A captain with a spear answers what one does (DR-745, OR-14394): each of four ways to go about sees it do another
// thing the most; each thing is told beforehand; and each spell does something to it.
const open: Ground = { stood: at => at, clear: () => true, size: [80, 80] }, home: Place = [40, 40];
type Goes = (you: Place, foe: Body, tick: number) => Place;
type Kind = Receipt['kind'];
const { ticks } = HallClock, pace = Pace.foot / ticks;
interface Seen { fight: HallFight; foe: Body; all: Receipt[] }
interface How { seconds?: number; at?: Place; off?: Place; hp?: number; more?: Body[]; spell?: SpellId; ground?: Ground;
  hand?: Hand; each?: (seen: Seen) => void }
// So many seconds of it, late enough in a run that foes look ahead. off: how far off it begins.
const fought = (goes: Goes, { seconds = 20, at = home, off = [8, 0], hp = 60, more = [], spell, ground = open,
  hand = {}, each }: How = {}): Seen => {
  const you = HallCast.you(at), there = ground.stood([at[0] + off[0], at[1] + off[1]], 0.36);
  const foe = { ...HallCast.comes('captain', 1, there, 8), pace: 7.4 };
  Object.assign(you.fighter, { hp: 9000, maxHp: 9000 });
  Object.assign(foe.fighter, { hp, maxHp: hp });
  const own = spell === HallLessons.own, slots = own ? [HallCast.spells().slot] : [];
  const fight = new HallFight('one', ground, you, { foes: [foe, ...more], slots }), seen: Seen = { fight, foe, all: [] };
  fight.tick = 200 * ticks;
  fight.level = 12;
  if (spell) { fight.slots.holds([spell]); }
  for (let i = 0; i < seconds * ticks; i++) {
    // It does not fall.
    if (foe.fighter.hp < hp / 2) { foe.fighter.hp = hp; }
    seen.all.push(...fight.on(goes(you.at, foe, i), hand));
    each?.(seen);
  }
  return seen;
};
const stands: Goes = you => you;
const circles: Goes = (you, _, i) => {
  const turn = i * pace / 6;
  return i ? [home[0] - 6 + Math.cos(turn) * 6, home[1] + Math.sin(turn) * 6] : you;
};
const closes: Goes = (you, foe) => HallSpace.far(you, foe.at) > 1 ? HallSpace.toward(you, foe.at, pace) : you;
const count = (all: readonly Receipt[], kind: Kind): number =>
  all.filter(r => r.kind === kind && (r.kind !== 'guards' || r.set)).length;
const of = <K extends Kind>(all: readonly Receipt[], kind: K): Extract<Receipt, { kind: K }>[] =>
  all.filter((r): r is Extract<Receipt, { kind: K }> => r.kind === kind);

describe('a captain with a spear', () => {
  test('leaps at who stands, throws at who keeps off, and puts its shield up before who closes and strikes', () => {
    const seen = { stands: fought(stands), circles: fought(circles),
      closes: fought(closes, { hand: { strikes: true } }) };
    const most = (kind: Kind): string => Object.entries(seen).map(([who, { all }]) => [who, count(all, kind)] as const)
      .toSorted((a, b) => b[1] - a[1])[0]![0];
    expect({ springs: most('springs'), flings: most('flings'), guards: most('guards') })
      .toEqual({ springs: 'stands', flings: 'circles', guards: 'closes' });
    expect(count(seen.stands.all, 'flings') + count(seen.stands.all, 'guards')).toBe(0);
  });
  test('tells each of them half a second beforehand or longer, and harms nobody otherwise', () => {
    const tells = { springs: 'lasts', thrusts: 'up', aims: 'up' } as const;
    for (const goes of [stands, circles, closes]) {
      const { all } = fought(goes), told = all.filter(r => r.kind in tells);
      expect(told.length).toBeGreaterThan(0);
      for (const r of told) { expect((r as unknown as Record<string, number>)[tells[r.kind as 'aims']]).toBeGreaterThanOrEqual(0.5); }
      const blows = of(all, 'harms').filter(h => h.who === 'you' && h.by.startsWith('captain'));
      const late = blows.filter(({ tick }) => !told.some(r => tick - r.tick >= 0.5 * ticks - 1
        && tick - r.tick < 2 * ticks));
      expect(late).toEqual([]);
    }
  });
  test('whoever goes off to a side as it is told is neither leapt on nor run through', () => {
    const { all } = fought((you, foe) => {
      const [x, y] = HallSpace.way(foe.at, you);
      return [you[0] - y * pace, you[1] + x * pace];
    });
    expect(count(all, 'thrusts') + count(all, 'springs')).toBeGreaterThan(0);
    const met = of(all, 'harms').filter(h => h.who === 'you' && h.by.startsWith('captain')).length;
    expect(met / (count(all, 'thrusts') + count(all, 'springs') + count(all, 'flings'))).toBeLessThan(0.34);
  });
  test('no blow and no bolt goes through its shield from before it', () => {
    let up = false, had = 0, lost = 0;
    const { all } = fought(closes, { spell: 'magic_missile', hand: { strikes: true }, each: ({ foe, all: told }) => {
      const last = of(told, 'guards').at(-1);
      if (up && last?.set) { lost += Math.max(0, had - foe.fighter.hp); }
      [up, had] = [!!last?.set, foe.fighter.hp];
    } });
    expect(count(all, 'fends')).toBeGreaterThan(0);
    expect([count(all, 'guards') > 0, lost]).toEqual([true, 0]);
  });
  test('a leap ends where it can be stood, on the quay and the terraces as on the green', () => {
    for (const kind of ['hall-of-the-tree', 'harbour-bay', 'kings-court', 'wending-cross']) {
      const room = HallRoom.sheet(kind, k => ArenaSheets.sheet(ArenaBook.all.laid(k, 'one')));
      const ground = HallRoom.ground(room), [x, y] = room.start;
      let leaps = 0;
      for (const [n, off] of ([[7, 0], [-7, 0], [0, 7], [0, -7]] as const).entries()) {
        const at = ground.stood([x + off[1] / 2, y + off[0] / 2], 0.42);
        const { all } = fought(stands, { at, off: [...off], ground, seconds: 8 });
        for (const { to } of of(all, 'springs')) {
          leaps++;
          const stood = HallSpace.far(ground.stood(to, 0.36), to) < 0.03;
          expect([kind, n, stood, !!ground.stopped?.(to)]).toEqual([kind, n, true, false]);
        }
      }
      expect([kind, leaps > 0]).toEqual([kind, true]);
    }
  });
  test('the lesser make room for the two of them, and come on again once it is down', () => {
    const rats = [0, 1, 2, 3].map(n => HallCast.foe(n + 2, [home[0] - 8, home[1] + n])), near: number[] = [];
    const { fight, foe } = fought(stands, { more: rats, seconds: 8, each: ({ fight: { player } }) => {
      near.push(Math.min(...rats.map(r => HallSpace.far(r.at, player.at))));
    } });
    expect(Math.min(...near)).toBeGreaterThan(3.5);
    foe.fighter.hp = 0;
    for (let i = 0; i < 4 * ticks; i++) { fight.on(home); }
    expect(Math.min(...rats.map(r => HallSpace.far(r.at, home)))).toBeLessThan(1.5);
  });
  test('its spear stops in the air before a ward against arrows, and does no harm', () => {
    const spears = ({ all }: Seen): number => of(all, 'harms').filter(h => h.who === 'you' && h.by.startsWith('captain')
      && of(all, 'sticks').some(s => s.tick === h.tick)).length;
    expect(spears(fought(circles))).toBeGreaterThan(0);
    const warded = fought(circles, { spell: 'protection_from_arrows' });
    expect([count(warded.all, 'sticks') > 0, spears(warded)]).toEqual([true, 0]);
  });
  // What is seen of each spell on it, or of what it does to whoever has the spell.
  const marks: Partial<Record<SpellId, Kind>> = { force_shield: 'turned', web: 'touches', invulnerability: 'dies',
    protection_from_arrows: 'sticks', grease: 'flies', gust_of_wind: 'flies', shatter: 'flies', ray_of_frost: 'chills',
    cone_of_cold: 'chills' };
  test.each(Object.keys(HallLessons.all) as SpellId[])('%s does something to it', spell => {
    // A spear, a ball of fire and grease all want some way between the two of them.
    const far = ['fireball', 'grease', 'protection_from_arrows'].includes(spell),
      goes = far ? circles : stands, kind = marks[spell] ?? 'harms';
    const { all } = fought(goes, { spell, hp: 400, seconds: spell === 'grease' ? 60 : 20 });
    const on = all.filter(r => r.kind === kind && (kind === 'turned' || kind === 'dies' || !('who' in r) || r.who !== 'you'));
    expect([spell, on.length > 0]).toEqual([spell, true]);
  });
  test('comes one at a time, never before the eighth level, and again a while after the last is down', () => {
    const duels = new HallDuels(), { level, first, again } = HallDuels.is;
    expect(level).toBeGreaterThanOrEqual(8);
    const until = (from: number, here: number, at: number = level): number => {
      for (let t = from; t < from + 200 * ticks; t++) { if (duels.comes(t, at, here)) { return (t - from) / ticks; } }
      return Infinity;
    };
    expect(until(0, 0, level - 1)).toBe(Infinity);
    expect(until(9000, 0)).toBe(first);
    expect(until(9000 + first * ticks, 1)).toBe(Infinity);
    expect(until(9000 + (first + 200) * ticks, 0)).toBeCloseTo(again, 0);
  });
  test('is there as often where a boar comes too, and never does the boar come beside it', () => {
    const count = (boars: boolean): { captains: number; boars: number } => {
      const own = new HallDuels(), charges = new HallDuels(HallCharger.comes), came = { captains: 0, boars: 0 };
      // Until when each is there, if each lasts for ten seconds.
      let [captain, boar] = [0, 0];
      for (let t = 1; t < 300 * ticks; t++) {
        if (own.comes(t, 20, Number(t < captain))) { captain = t + 10 * ticks; came.captains++; }
        if (boars && charges.comes(t, 20, Number(t < boar), Number(t < captain))) {
          expect(t).toBeGreaterThanOrEqual(captain);
          boar = t + 10 * ticks;
          came.boars++;
        }
      }
      return came;
    };
    expect(count(true).captains).toBe(count(false).captains);
    expect(count(true).boars).toBeGreaterThanOrEqual(5);
  });
});
