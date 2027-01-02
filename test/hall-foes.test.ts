import { describe, expect, test } from 'bun:test';
import { Pace } from '../src/rules/pace';
import { HallCast } from '../src/survival/hall-cast';
import { HallClock } from '../src/survival/hall-clock';
import { HallFight } from '../src/survival/hall-fight';
import { HallBlows } from '../src/survival/hall-blows';
import { HallShooters } from '../src/survival/hall-shooters';
import { HallSpace } from '../src/survival/hall-space';
import { HallSparks } from '../src/survival/hall-sparks';
import type { Body, FoeKind, Ground, Place, Receipt } from '../src/survival/hall-types';
import { HallFlights } from '../web/arenas/hall/hall-flights';
import { HallRats } from '../web/arenas/hall/hall-rats';
import { HallSparks as HallLit } from '../web/arenas/hall/hall-sparks';

// The foes that ask for other feet than a rat does (OR-14280): one that keeps off and has to be gone to, and one that
// is slow, goes to the sparks, and has to be gone round or brought down.
const open: Ground = { stood: at => at, clear: () => true };
const comes = (kind: FoeKind, at: Place): Body => HallCast.comes(kind, 7, at);
const begun = (foes: readonly Body[], more: { sparks?: readonly Place[]; ground?: Ground } = {}): HallFight =>
  new HallFight('one', more.ground ?? open, { ...HallCast.you([0, 0]), wards: 1000 },
    { foes, slots: [], sparks: () => more.sparks ?? [] });
const played = (fight: HallFight, seconds: number, hand: (tick: number) => Place = () => [0, 0]): Receipt[] =>
  Array.from({ length: Math.round(seconds * HallClock.ticks) }, (_, i) => fight.on(hand(i))).flat();
const of = <K extends Receipt['kind']>(all: readonly Receipt[], kind: K): Extract<Receipt, { kind: K }>[] =>
  all.filter((r): r is Extract<Receipt, { kind: K }> => r.kind === kind);
// How many blows have met whoever plays.
const met = (all: readonly Receipt[]): number => of(all, 'wards').length;

describe('a kobold with a sling', () => {
  test('comes as near as it throws from and no nearer, and goes back from whoever comes at it', () => {
    const kobold = comes('slinger', [14, 0]), fight = begun([kobold]);
    played(fight, 6);
    expect(kobold.at[0]).toBeWithin(5, 9.6);
    // Gone to, it goes back; and is come up with, as it is half as quick.
    const from = kobold.at[0];
    let x = 0;
    for (let i = 0; i < 4 * HallClock.ticks && kobold.at[0] - x > 1; i++) {
      fight.on([x += Pace.foot / HallClock.ticks, 0]);
    }
    expect([kobold.at[0] - x <= 1, kobold.at[0] > from]).toEqual([true, true]);
  });
  test('whirls for most of a second before it lets go, and the stone goes where whoever plays was then', () => {
    const fight = begun([comes('slinger', [8, 0])]), all = played(fight, 3);
    const [whirls] = of(all, 'whirls'), [throws] = of(all, 'throws');
    expect(throws!.tick - whirls!.tick).toBe(Math.round(HallShooters.of.slinger!.ready * HallClock.ticks));
    expect(throws).toMatchObject({ way: [-1, 0], what: 'stone', far: 11 });
    expect(met(all)).toBe(1);
  });
  test('misses whoever steps aside once the stone is in the air', () => {
    const fight = begun([comes('slinger', [8, 0])]);
    let since = 0;
    const all: Receipt[] = [];
    for (let i = 0; i < 90; i++) {
      since += of(all, 'throws').length ? 1 : 0;
      // A quarter of a second goes by before they stir.
      all.push(...fight.on([0, Math.min(1.5, Math.max(0, since - 8) * Pace.foot / HallClock.ticks)]));
    }
    expect([of(all, 'throws').length, met(all)]).toEqual([1, 0]);
    expect(of(all, 'breaks')).toHaveLength(1);
  });
  test('comes into what whoever plays sees before it whirls, as on a phone, which shows four squares across', () => {
    const kobold = comes('slinger', [8, 0]), fight = begun([kobold]);
    let from = Infinity;
    for (let i = 0; i < 120 && from === Infinity; i++) {
      if (of(fight.on([0, 0], { sees: [4.4, 9] }), 'whirls').length) { from = kobold.at[0]; }
    }
    expect(from).toBeWithin(3, 3.6);
  });
  test('may be one of several whose stones come at once, and the run is over by the first', () => {
    for (let key = 0; key < 8; key++) {
      const you = HallCast.you([0, 0]), foes = [1, 2, 3, 4, 5, 6].map(n => HallCast.comes('slinger', n, [8, 0]));
      const fight = new HallFight(`${key}`, open, you, { foes, slots: [] });
      const all = played(fight, 12);
      expect(of(all, 'falls').filter(f => f.who === you.fighter.id)).toHaveLength(1);
    }
  });
  test('does not throw through a wall, and a wall stops what it has thrown', () => {
    const shut: Ground = { stood: at => at, clear: () => false }, kobold = comes('slinger', [8, 0]);
    expect(of(played(begun([kobold], { ground: shut }), 3), 'whirls')).toEqual([]);
  });
});

// OR-14334: what is shot is an arrow or a stone, and is told of until it is at rest.
describe('whoever has a short bow', () => {
  const box: Ground = { stood: at => at, clear: (from, to) => (from[0] > -1) === (to[0] > -1) };
  test('draws it for as long as is told before the arrow goes, and it hurts as a small bow of the books does', () => {
    for (const kind of ['archer', 'trapper'] as const) {
      const foe = comes(kind, [8, 0]), all = played(begun([foe]), 3), { ready } = HallShooters.of[kind]!;
      const [draws] = of(all, 'draws'), [throws] = of(all, 'throws');
      expect(throws!.tick - draws!.tick).toBe(Math.round(ready * HallClock.ticks));
      expect([throws!.what, foe.fighter.equipment!.weapon!.id, foe.fighter.equipment!.weapon!.damage])
        .toEqual(['arrow', 'shortbow/small', '1d3']);
    }
  });
  test('leaves its arrow in the floor behind one who stepped aside, or in a wall, or in whoever it harmed', () => {
    const aside = (tick: number): Place => [0, tick > 29 ? 3 : 0], ends = (at: Place, ground = open): string[] => {
      const fight = new HallFight('one', ground, HallCast.you([0, 0]), { foes: [comes('archer', at)], slots: [] });
      return of(played(fight, 1.7, aside), 'breaks').map(b => b.in);
    };
    expect([ends([8, 0]), ends([8, 0], box)]).toEqual([['floor'], ['wall']]);
    const you = HallCast.you([0, 0]), foes = [comes('archer', [8, 0])];
    const all = played(new HallFight('one', open, you, { foes, slots: [] }), 20);
    const harmed = of(all, 'harms').filter(h => h.who === you.fighter.id).length;
    expect(harmed).toBeGreaterThan(0);
    expect(of(all, 'breaks').filter(b => b.in === 'body')).toHaveLength(harmed);
  });
});

describe('a dead ogre', () => {
  test('goes to where the most sparks lie, and not to whoever keeps away', () => {
    const ogre = comes('ogre', [20, 0]), heap: Place[] = [[20, 9], [20.5, 9], [21, 9.5], [20, 10]];
    played(begun([ogre], { sparks: [...heap, [12, 0]] }), 6);
    expect(HallSpace.far(ogre.at, [20.4, 9.4])).toBeLessThan(1.5);
  });
  test('has its club up for a moment, and whoever has gone aside by then is not struck', () => {
    const { up, wide } = HallBlows.of.ogre!, stays = played(begun([comes('ogre', [2.4, 0])]), 1.5);
    const [raised] = of(stays, 'raises'), [fallen] = of(stays, 'smites');
    expect(fallen!.tick - raised!.tick).toBe(up * HallClock.ticks);
    expect([raised!.at, raised!.wide, met(stays)]).toEqual([fallen!.at, wide, 1]);
    const goes = played(begun([comes('ogre', [2.4, 0])]), 1.5, tick => [-Math.max(0, tick - 4) * Pace.foot / 30, 0]);
    expect([of(goes, 'smites').length, met(goes)]).toEqual([1, 0]);
  });
  test('has its club up for nine tenths of a second at the least', () => {
    expect(HallBlows.of.ogre!.up).toBeGreaterThanOrEqual(0.9);
    const told = played(begun([HallCast.comes('ogre', 7, [2.4, 0])]), 9);
    const [up] = of(told, 'raises'), [down] = of(told, 'smites');
    expect(down!.tick - up!.tick).toBeGreaterThanOrEqual(0.9 * HallClock.ticks);
  });
  test('is put aside by no rat, nor by whoever walks into it', () => {
    const ogre = comes('ogre', [4, 0]), rats = Array.from({ length: 6 }, (_, i) => HallCast.foe(i, [4 + i / 9, 1]));
    ogre.to = 'stays';
    const fight = begun([{ ...ogre, pace: 1e-6 }, ...rats]);
    played(fight, 1, () => [3.6, 0]);
    expect(HallSpace.far(fight.foes[0]!.at, [4, 0])).toBeLessThan(0.05);
  });
  test('gathers the sparks that lie about it, and leaves them all again where it falls', () => {
    const said: string[] = [], sparks = new HallSparks(open, what => { said.push(what.kind); });
    const ogre = comes('ogre', [0, 0]);
    for (const at of [[1, 0], [0, 2], [-3, 0], [9, 9]] as const) { sparks.leaves(at); }
    for (let i = 0; i < 40; i++) { sparks.gathers([ogre]); }
    expect([sparks.had(ogre), sparks.lying.length, said.filter(s => s === 'comes').length]).toEqual([3, 1, 3]);
    // One on its way lies where it is, if the ogre falls before it is there.
    sparks.leaves([2, 0]);
    sparks.gathers([ogre]);
    sparks.gathers([]);
    expect(sparks.lying.every(s => !s.to)).toBe(true);
  });
});

describe('the other foes on the page', () => {
  const told = (rats: HallRats, ...foes: readonly Body[]): void => {
    rats.told(Float32Array.from(foes.flatMap(HallRats.telling)));
  };
  test('each is told by its kind, and is seen to whirl, to lift its club and to let it fall', () => {
    const rats = new HallRats(), ogre = { ...comes('ogre', [3, 0]) }, kobold = HallCast.comes('slinger', 8, [8, 0]);
    told(rats, ogre, kobold);
    expect([...rats.all.values()].map(r => r.kind)).toEqual(['ogre', 'slinger']);
    rats.does({ kind: 'whirls', who: 'slinger-8' });
    rats.does({ kind: 'raises', who: 'ogre-7', at: [1, 0], wide: 1.25 });
    rats.on(200, [0, 0]);
    expect([rats.all.get(8)!.whirls, rats.all.get(7)!.raised]).toEqual([200,
      { at: [1, 0], wide: 1.25, since: 200, up: 900 }]);
    rats.does({ kind: 'throws', stone: 1, who: 'slinger-8', at: [8, 0], way: [-1, 0], what: 'stone', far: 11 });
    rats.does({ kind: 'smites', who: 'ogre-7', at: [1, 0] });
    expect([rats.all.get(8)!.whirls, rats.all.get(7)!.raised]).toEqual([undefined, undefined]);
    rats.on(HallRats.smites + 1, [0, 0]);
    expect(rats.all.get(7)!.smote).toBeUndefined();
  });
  test('a spark goes to the foe that gathers it, and lies where it is if that falls first', () => {
    const sparks = new HallLit(), had: string[] = [];
    const on = (at?: Place): void => {
      sparks.on(100, [30, 30], { where: () => at, had: id => { had.push(id); }, yours: () => undefined });
    };
    for (const spark of [1, 2]) {
      sparks.told({ kind: 'leaves', spark, at: [spark, 0] });
      sparks.told({ kind: 'comes', spark, to: 'ogre-7' });
    }
    for (let i = 0; i < 2; i++) { on([0, 0]); }
    on();
    on([0, 0]);
    expect([had, [...sparks.all.keys()], sparks.all.get(2)!.at[0]]).toEqual([['ogre-7'], [2], 1]);
  });
  test('a stone is seen to go as the rules have it, and to end where they say', () => {
    const all = new HallFlights();
    all.told({ kind: 'throws', stone: 3, who: 'slinger-8', at: [8, 0], way: [-1, 0], what: 'stone', far: 11 });
    for (let i = 0; i < 30; i++) { all.on(1000 / 60); }
    expect(all.all.get(3)!.at[0]).toBeCloseTo(1.5);
    all.told({ kind: 'breaks', stone: 3, at: [1, 0], in: 'floor' });
    for (let i = 0; i < 6; i++) { all.on(1000 / 60); }
    expect(all.all.size).toBe(0);
  });
  test('an arrow goes up and comes down, and is left in what it met for a while', () => {
    const arcs = [0, 4, 10].map(gone => HallFlights.arc({ gone, far: 10 }));
    expect([arcs[1]!.up > arcs[0]!.up, arcs[2]!.up, arcs[0]!.climbs > 0, arcs[2]!.climbs < 0]).toEqual([true, 0, true,
      true]);
    for (const [where, up] of [['floor', 0], ['body', 0.3]] as const) {
      const all = new HallFlights(), lasts = HallFlights.lasts.arrow[where];
      all.told({ kind: 'throws', stone: 1, who: 'archer-8', at: [8, 0], way: [-1, 0], what: 'arrow', far: 10 });
      all.told({ kind: 'breaks', stone: 1, at: [0, 0], in: where });
      for (let i = 0; i < 40; i++) { all.on(1000 / 60); }
      const [down] = all.down;
      expect([all.all.size, down!.in, down!.up >= up, down!.turned === undefined]).toEqual([0, where, true,
        where === 'floor']);
      all.on(lasts);
      expect(all.down).toEqual([]);
    }
  });
});
