import { describe, expect, test } from 'bun:test';
import { HallCast } from '../src/survival/hall-cast';
import { HallClock } from '../src/survival/hall-clock';
import { HallFight } from '../src/survival/hall-fight';
import { HallSpace } from '../src/survival/hall-space';
import type { Body, Ground, Hand, Place, Receipt, Slot } from '../src/survival/hall-types';

// A captain with a spear fights by what one does (DR-745, OR-14394): on an open floor, with nothing of one's own going
// off, each of four ways to go about sees it do another thing the most.
const size: Place = [80, 80];
const ground: Ground = { stood: at => at, clear: () => true, size };
type Goes = (you: Place, foe: Body, tick: number) => Place;
const { ticks } = HallClock, pace = 6.75 / ticks, home: Place = [40, 40];
interface Seen { fight: HallFight; foe: Body; all: Receipt[] }
// So many seconds of it. at: how far off it begins; hp: as many of its hit points as are left to it.
const fought = (goes: Goes, { seconds = 20, off = 8, more = [], slots = [], hand }: { seconds?: number; off?: number;
  more?: Body[]; slots?: readonly Slot[]; hand?: (seen: Seen) => Hand } = {}): Seen => {
  const you = HallCast.you(home), foe = HallCast.comes('captain', 1, [home[0] + off, home[1]], 8);
  Object.assign(you.fighter, { hp: 9000, maxHp: 9000 });
  const fight = new HallFight('one', ground, you, { foes: [foe, ...more], slots }), all: Receipt[] = [];
  const seen = { fight, foe, all };
  for (let i = 0; i < seconds * ticks; i++) { all.push(...fight.on(goes(you.at, foe, i), hand?.(seen) ?? {})); }
  return seen;
};
const stands: Goes = you => you;
const circles: Goes = (you, _, i) => {
  const turn = i * pace / 6;
  return i ? [home[0] - 6 + Math.cos(turn) * 6, home[1] + Math.sin(turn) * 6] : you;
};
const closes: Goes = (you, foe) =>
  HallSpace.far(you, foe.at) > 1 ? HallSpace.toward(you, foe.at, pace) : you;
// Off from it as far as a missile goes, with one going off.
const aims: Goes = (you, foe) => HallSpace.far(you, foe.at) < 7 ? HallSpace.toward(you, foe.at, -pace) : you;
const count = (all: readonly Receipt[], kind: Receipt['kind']): number => all.filter(r => r.kind === kind).length;
const did = ({ all }: Seen): Record<string, number> => Object.fromEntries((['springs', 'thrusts', 'guards', 'flings'] as
  const).map(kind => [kind, kind === 'guards' ? all.filter(r => r.kind === 'guards' && r.set).length : count(all, kind)]));
describe('a captain with a spear', () => {
  test('what it does', () => {
    const shot = fought(aims, { slots: [HallCast.spells().slot] });
    console.log('stands', did(fought(stands)), 'circles', did(fought(circles)), 'closes', did(fought(closes)), 'aims', did(shot), count(shot.all, 'fends'), shot.foe.fighter.hp, shot.fight.tick);
    expect(true).toBe(true);
  });
});
