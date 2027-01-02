import type { Point } from 'kyr-cartographer';
import type { Effect } from '../../effects/effect-types';
import { FireParts, type Shown } from '../../effects/spells/fire-parts';
import { Globe } from '../../effects/spells/globe';
import { GlobePlain } from '../../effects/spells/globe-plain';
import { Facet } from '../../effects/spells/facet';
import { Ward } from '../../effects/spells/ward';
import { WardPlain } from '../../effects/spells/ward-plain';
import { WardThrown } from '../../effects/spells/ward-thrown';
import { ArenaFigure, type Look } from '../arena-figure';
import type { ArenaLens } from '../arena-lens';
import type { ArenaPainter, Frame, Ring, Stood, Thing } from '../arena-painter';
import { ArenaPerson } from '../arena-person';
import { Callings } from '../figure/callings';
import { HallBehind } from './hall-behind';
import { HallBurnt } from './hall-burnt';
import { HallBoar } from './hall-boar';
import { HallCaptain } from './hall-captain';
import { HallChilled } from './hall-chilled';
import { HallDangers } from './hall-dangers';
import { HallDazed } from './hall-dazed';
import { HallFalls } from './hall-falls';
import { HallFires } from './hall-fires';
import { HallBeasts } from './hall-beasts';
import { HallFoes } from './hall-foes';
import type { HallFloor } from './hall-floor';
import { HallGlows } from './hall-glows';
import { HallHex } from './hall-hex';
import { HallHigh } from './hall-high';
import { HallHurts } from './hall-hurts';
import { HallMarks } from './hall-marks';
import { HallPale } from './hall-pale';
import { HallPictures } from './hall-pictures';
import { HallPiecesDrawn } from './hall-pieces-drawn';
import type { HallPlay } from './hall-play';
import { HallSparks } from './hall-sparks';
import { HallStones } from './hall-stones';
import { HallTaken } from './hall-taken';
import { HallUnder } from './hall-under';

// How the page is just now: its size, its canvas's, and how many points of that there are to one of the page's.
export interface Page { size: [number, number]; canvas: readonly [number, number]; points: number; seconds: number;
  still: boolean; spared?: number;
  // Whether whoever draws it has lights. Nobody else is told of the dusk, nor of any light there is in it, and for them
  // none of that is worked out (OR-14296): theirs is the way out for a slow machine.
  lit: boolean;
  // Whether it is of a film (HallReels), for which the pictures that there are do, of whatever size they are.
  small?: true }
// The pictures made for one size of square.
interface Made { unit: number; rats: HTMLCanvasElement; lines: readonly HTMLCanvasElement[] }

// The plain hall as it is told to a painter of arenas, in the same plain values as any other (Frame), so that the bare
// painter and the full one can each draw it, and neither is known to the play.
export class HallScene {
  // The floor it is all on, as whoever draws it now has it.
  floor?: HallFloor;
  // It is late in the hall, so that whatever gives light is seen (Frame.dusk).
  // In a film, which is small and seen for a moment, there is more light to see by.
  private static readonly dusk = { hall: 0.85, film: 0.3 } as const;
  // How far about whoever plays the crown is open and the roots are pale, in squares.
  private static readonly open = 7;
  private last = 0;
  private readonly look: Look;
  private readonly glows = new HallGlows();
  private readonly spark = HallPictures.sparks();
  private readonly digits = HallPictures.digits();
  private readonly hold = HallPictures.holds();
  private readonly fires = new HallFires();
  private readonly stones = new HallStones();
  private readonly boar = new HallBoar();
  private readonly dazed = new HallDazed();
  private made?: Made;
  private readonly mades = new Map<number, Made>();
  private static readonly sizes = 6;
  // play: what goes on in it; it can be given another (HallReels).
  constructor(public play: HallPlay, private readonly lens: ArenaLens) {
    const { calling } = play, one = new ArenaPerson({ [calling]: { ...ArenaPerson.nobody,
      holds: calling === 'mage' ? 'staff' : 'sword' } });
    one.becomes(calling);
    this.look = one.look;
  }
  // The pictures for the size that is seen, once the view has come to it, and for the last few that were: the films
  // of a level are each of another (HallReels).
  private pictures(points: number, small = false): Made {
    const { lens, mades } = this, unit = Math.round(lens.scale * points), had = mades.get(unit);
    if (!had && this.made && (small || !lens.resting)) { return this.made; }
    const made = had ?? { unit, rats: HallPictures.rats(unit), lines: HallPictures.lines(unit) };
    mades.set(unit, made);
    if (mades.size > HallScene.sizes) { mades.delete(mades.keys().next().value!); }
    return this.made = made;
  }
  // What the first foes and the first bolts are drawn from, handed over before there are any.
  ahead(by: ArenaPainter, points: number): void {
    const { unit, rats } = this.pictures(points), { at } = this.play.walk;
    for (const { key, picture } of [{ key: `hall/rats/${unit}`, picture: rats }, this.glows.gold(at, 1, 0),
      HallPiecesDrawn.piece(at, { up: 0, of: 'stone', shape: 0, size: 1 })]) { by.takes?.(key, picture); }
  }
  // The corners of what is seen of the floor, and as much more as what lies higher or lower may come in by.
  private static readonly more = { sides: 1, ends: 3.2 } as const;
  private seen(size: readonly [number, number]): readonly [number, number, number, number] {
    const { lens, play: { ground: { high } } } = this, { more: { sides, ends } } = HallScene;
    const [l, t] = lens.square([0, 0]), [r, b] = lens.square([size[0], size[1]]);
    return high ? [l - sides, t - ends, r + sides, b + ends] : [l, t, r, b];
  }
  private put(at: Point, points: number): [number, number] {
    const [x, y] = this.lens.view(at);
    return [this.lens.put(x) * points, this.lens.put(y) * points];
  }
  private stood(points: number): Stood[] {
    const { play: { walk, swing, arm, aim }, lens, look } = this, unit = lens.scale * points;
    const { wields } = this.play, how = { facing: walk.facing + wields.spun, gone: walk.gone, pace: walk.pace, swing };
    const [a, b] = this.play.shield.pushed, at: Point = [walk.at[0] + a, walk.at[1] + b];
    const { balls: { casts: cast }, jets } = this.play;
    const bearing = { ...how, look, ...arm && { casts: { aim, up: arm } } };
    return [{ id: 'walker', at, put: this.put([at[0], at[1] - walk.up], points), unit, tall: ArenaFigure.tall,
      wide: ArenaFigure.wide, draw: ArenaFigure.as.bind(ArenaFigure, bearing),
        body: { of: this.play.calling, ...how, cast, wields: wields.now,
        looses: this.play.flings, spreads: jets.held, aims: jets.aim - walk.facing },
      pale: 0.35 * this.play.feel.part('hurt'), seen: 1 }];
  }
  // part: how much of them is seen.
  private static faintly(this: void, { part, ...bearing }: Parameters<typeof ArenaFigure.as>[0] & { part: number },
    ...[on, put, size]: Parameters<Stood['draw']>): void {
    on.save();
    on.globalAlpha = part;
    ArenaFigure.as(bearing, on, put, size);
    on.restore();
  }
  // All who look like them, paler than they are (HallSelves).
  private alike(points: number): Stood[] {
    const { play: { selves }, lens, look } = this, unit = lens.scale * points;
    return selves.all.map(({ id, at, facing, gone, pace, as }) => {
      const how = { facing, gone, pace }, part = as === 'likeness' ? 0.5 : as === 'image' ? 0.7 : 0.8;
      return { id, at, put: this.put(at, points), unit, tall: ArenaFigure.tall, wide: ArenaFigure.wide,
        draw: HallScene.faintly.bind(undefined, { ...how, look, part }), body: { of: this.play.calling, ...how },
          pale: 0.18 };
    });
  }
  private sparks({ size, lit: glows, still }: Page): Thing[] {
    const { play: { sparks: { stirs } } } = this, out: Thing[] = [], [l, t, r, b] = this.seen(size);
    for (const lit of stirs) {
      const { at, at: [x, y] } = lit;
      if (x < l || x > r || y < t || y > b) { continue; }
      out.push(glows ? this.glows.gold(at, HallSparks.size(lit), still ? 0.18 : HallSparks.up(lit))
        : this.small(at, HallSparks.size(lit)));
    }
    return out;
  }
  // Those that lie still, each the same thing in every frame, the furthest from the eye first.
  private lying({ size, lit: glows }: Page): Thing[] {
    const { play: { sparks } } = this, [l, t, r, b] = this.seen(size), all = sparks.lying([l, t], [r, b]);
    return glows ? all.map(lit => lit.rests ??= this.glows.gold(lit.at, HallSparks.size(lit), 0.18))
      : all.map(lit => this.small(lit.at, HallSparks.size(lit)));
  }
  // Small as it comes, and so more points to a square.
  private small(at: Point, size: number): Thing {
    const { size: [w, h], unit, foot } = HallPictures.spark;
    return { key: 'hall/spark', picture: this.spark, cut: [0, 0, w, h], shade: [w, 0, w, h], foot,
      unit: unit / Math.max(0.1, size), at, up: 0.18, wide: 0.15 };
  }
  // Two that are each in order already, as one that is; of those in one row, what lies still is the first.
  private static merged(some: readonly (Stood | Thing)[], lying: readonly Thing[]): (Stood | Thing)[] {
    const out: (Stood | Thing)[] = [];
    let i = 0;
    for (const one of some) {
      while (i < lying.length && lying[i]!.at[1] <= one.at[1]) { out.push(lying[i++]!); }
      out.push(one);
    }
    while (i < lying.length) { out.push(lying[i++]!); }
    return out;
  }
  // What they have lost of late, over whoever stands by them. It stands where they do, a hair nearer the eye, and is
  // put aside on its picture alone, or a wall beside them would hide it.
  private hurts(): Thing[] {
    const { digits: picture, play: { hurts: { all }, walk: { at: [x, y] } } } = this;
    const { size: [w, h], unit, foot: [middle, line], none } = HallPictures.digit;
    return all.flatMap(hurt => hurt.digits.map((n, i) => {
      const aside = hurt.aside + (i - (hurt.digits.length - 1) / 2) * 0.3;
      return { key: 'hall/digits', picture, cut: [n * w, hurt.wound ? h : 0, w, h], shade: [...none],
        foot: [middle - aside * unit, line], unit, at: [x, y + 0.02], up: HallHurts.up(hurt),
        wide: 0.2, says: true } satisfies Thing;
    }));
  }
  private rats({ size, still, lit }: Page, { unit, rats: picture }: Made): Thing[] {
    const { play: { rats: { all } } } = this, { ways, steps, whole } = HallPictures.rat, out: Thing[] = [];
    const one = picture.width / ways, [l, t, r, b] = this.seen(size);
    for (const [n, rat] of all) {
      const burnt = lit ? HallFalls.burnt(rat) : 0, { large = 1 } = rat;
      if (burnt === 1) { continue; }
      const at = HallFalls.at(rat, still), x = HallPictures.way(rat.facing);
      if (rat.kind !== 'rat' || at[0] < l - 1 || at[0] > r + 1 || at[1] < t - 1 || at[1] > b + 1) { continue; }
      const step = Math.floor(rat.gone / whole * steps) % steps;
      const y = rat.dead !== undefined ? steps : rat.crouches ? steps + 1 : step;
      out.push({ key: `hall/rats/${unit}`, picture, cut: [x * one, y * one, one, one], shade: [0, 0, 1, 1],
        foot: [one / 2, one / 2], unit: unit / large * (rat.crouches ? 1.15 : 1), at, up: HallFalls.up(rat, still),
        wide: 0.5 * large,
        body: { ...HallBeasts.rat(rat, still), ...HallFalls.thrown(n, rat, still), tall: 0.25 * large },
        burnt: HallFalls.ash(rat, burnt),
        pale: HallPale.struck(rat, still, lit), seen: HallPale.of(rat, this.play.walk.at) });
      if (rat.held && !lit && rat.dead === undefined) { out.push(this.holds(at)); }
    }
    return out;
  }
  // The other foes in view, and the threads about those that a web holds.
  private foes({ points, size, still, lit }: Page): (Stood | Thing)[] {
    const { lens, play: { rats: { all } } } = this, [l, t, r, b] = this.seen(size);
    return [...all]
      .filter(([, { kind, at: [x, y] }]) => kind !== 'rat' && x > l - 2 && x < r + 2 && y > t - 1 && y < b + 4)
      .filter(([, rat]) => !(lit && HallFalls.burnt(rat) === 1))
      .flatMap(([n, rat]) => {
        const at = HallFalls.at(rat, still), held = rat.held && !lit && rat.dead === undefined;
        const unit = lens.scale * points, [x, y] = this.put(at, points);
        const one = HallFoes.stood(rat, { id: `${rat.kind}-${n}`, at, put: [x, y - HallFalls.up(rat, still) * unit],
          unit, pale: HallPale.struck(rat, still, lit), seen: HallPale.of(rat, this.play.walk.at),
          burnt: lit ? HallFalls.ash(rat, HallFalls.burnt(rat)) : 0 }, still);
        if (one.body) { Object.assign(one.body, HallFalls.thrown(n, rat, still)); }
        return [one, ...held ? [this.holds(at, rat.kind === 'ogre' ? 2.6 : rat.kind === 'boar' ? 2 : 1.3)] : [],
          ...lit && rat.dead === undefined
            ? HallBeasts.gathered(rat, at).map(g => this.glows.gold(g.at, 0.6, g.up)) : []];
      });
  }
  private holds([x, y]: Point, size = 1): Thing {
    const { size: [w, h], unit, foot, none } = HallPictures.hold;
    return { key: 'hall/hold', picture: this.hold, cut: [0, 0, w, h], shade: [...none], foot, unit: unit / size,
      at: [x, y + 0.01], up: 0.08 * size ** 3, wide: 0.4 };
  }
  // What the staff, the signature and the dangers throw on the floor.
  private lights({ still }: Page): { marks: Effect[] } {
    const { play: { walk: { at }, rats, ready } } = this;
    return { marks: [HallMarks.staff(at), ...ready >= 1 ? [HallMarks.held(at, ready >= 2)] : [],
        ...HallDangers.marks(rats.all, still), ...HallBoar.marks(rats.all, still),
        ...this.play.wields.marks(still), ...this.play.feel.marks(at)] };
  }
  // The missiles and the blows, the fire that is thrown, and what it has come upon; for a painter of effects alone, and
  // only while there is any.
  private burns({ size, still }: Page): Shown | undefined {
    const { play, play: { balls, rats, walk: { at, facing, floor } } } = this, view = this.seen(size);
    const burning = { ...FireParts.nothing, under: play.scorched.pieces(view),
      among: HallBurnt.pieces(rats.all, still, view), lights: HallBurnt.lights(rats.all, still) };
    const own = FireParts.all([play.wields.shown(at, facing, still), play.jets.shown(rats.all, still),
      ...play.globe.shown(at, still).map(g => Globe.at(g)), ...play.shield.shown(at, still).map(w => Ward.at(w)),
      play.novas.shown(still), play.aura.shown(at, play.guarded, rats, still)]);
    const all = FireParts.all([HallTaken.shown(play, still), HallHigh.level(own, floor),
      balls.shown(at, facing, still), burning, { ...HallChilled.pieces(rats.all, still, view), lights: [] },
      HallCaptain.shown(rats.all, still), play.casts.shown(rats, still), play.selves.shown(still),
      play.hexes.shown(rats.all, still),
      ...play.shield.given.thrown(still).map(t => WardThrown.at(t)), ...play.stones.hung.facets().map(f => Facet.at(f)),
      play.ropes.shown(rats.all, at, still),
      play.rollings.shown(play.spells, still),
      ...play.webs.any ? [play.webs.shown(rats.all, still, view)] : []]);
    if (!(all.under.length || all.among.length || all.over.length || all.lights.length)) { return undefined; }
    return play.room.arena.storeyed ? HallBehind.of(all, play.ground.stopped.bind(play.ground)) : all;
  }
  // A globe, the side of it behind whoever plays and the one before them; and the spells of foes.
  private globes({ points, still }: Page): Stood[] {
    const { play: { globe, hexes, walk: { at } }, lens } = this, unit = lens.scale * points;
    return [...globe.shown(at, still).flatMap(one => [-1, 1].map((side): Stood => ({ id: `${one.key}/${side}`,
      at: [at[0], at[1] + side * one.far], put: this.put(at, points), unit, tall: one.far * 2.4, wide: one.far * 2.2,
      draw: GlobePlain.draw.bind(undefined, [one, side]) }))),
    ...[...hexes.all.values()].filter(h => h.over === undefined).map((h): Stood => ({ id: h.key, at: h.at,
      put: this.put(h.at, points), unit, tall: 1, wide: 0.5,
      draw: HallHex.plain.bind(undefined, HallHex.colour(h.ability)) }))];
  }
  // The panes of a shield of force, and what they throw back, for a painter without effects, each in its own place
  // among those who stand there.
  private shields({ points, still }: Page): Stood[] {
    const { play: { shield, walk, stones }, lens } = this, unit = lens.scale * points;
    return [...shield.shown(walk.at, still).map((ward): Stood => {
      const at = Ward.place(ward);
      return { id: ward.key, at, put: this.put(at, points), unit, tall: 1.8, wide: 0.9,
        draw: WardPlain.draw.bind(undefined, ward) };
    }), ...shield.given.thrown(still).flatMap((one): Stood[] => {
      const at = WardThrown.where(one)?.at;
      return at ? [{ id: one.key, at, put: this.put(at, points), unit, tall: 1.6, wide: 1.6,
        draw: WardThrown.plain.bind(undefined, one) }] : [];
    }), ...stones.hung.facets().map((one): Stood => ({ id: one.key, at: one.at, put: this.put(one.at, points), unit,
      tall: 1.2, wide: 0.8, draw: Facet.plain.bind(undefined, one) }))];
  }
  frame(page: Page): Frame {
    const { size, canvas, points, seconds, still, spared, lit } = page, { at } = this.play.walk;
    const ms = Math.max(0, seconds - this.last) * 1000;
    this.last = seconds;
    const { play, play: { rats } } = this, by = [at, ...HallUnder.near(rats, at)];
    const up = this.play.walk.floor;
    const floor = this.floor?.laid({ size, points, by, ms, up }) ?? { tiles: [], over: [], things: [] };
    const { jar, place } = floor;
    const { play: { walk, swing, ready }, lens } = this, made = this.pictures(points, page.small);
    const who = this.stood(points), lights = lit ? this.lights(page) : undefined;
    const spells = lit ? this.burns(page) : undefined;
    const hand = { put: this.put.bind(this), points, unit: lens.scale * points, still };
    const stones = [...this.stones.aims(rats, at), ...this.stones.things(play.stones, walk, lit)];
    const some = [...this.rats(page, made), ...this.sparks(page), ...who,
      ...lit ? [] : [...this.glows.things(play.bolts, still),
        ...this.glows.orbits(play.orbits.seen(at, still))], ...this.foes(page), ...stones,
      ...play.spears.things(rats.all), ...this.boar.things(rats.all, still), ...this.dazed.things(rats.all, still),
      ...play.spears.stood(rats.all, hand), ...lit ? [] : play.spears.held(rats.all, hand),
      ...play.found.things(), ...play.pieces.things(this.seen(size), !jar),
      ...lit ? [] : play.found.places.map(p => this.glows.gold(p, 4, 0)),
      ...lit ? [] : [...this.shields(page), ...this.globes(page)], ...this.alike(points),
      ...this.glows.shares(at, play.selves),
      ...this.fires.things(play.spells, at, lit), ...floor.things]
      .sort((a, b) => a.at[1] - b.at[1]), things = HallScene.merged(some, this.lying(page));
    if (ready >= 1 && !lit) { things.unshift(this.glows.held(walk.at)); }
    for (const lost of this.hurts()) { things.push(lost); }
    // A place that is walked has its own light; any other is in the dusk.
    const loose = [...place?.loose ?? [], ...jar ? play.pieces.lying(jar) : []];
    return HallHigh.of({ view: lens, points, seconds, still, spared, size, who, canvas,
      ...place ? { ...place, loose } : (lights && { dusk: HallScene.dusk[page.small ? 'film' : 'hall'] }),
      arena: play.room.arena, opens: { at, reach: HallScene.open, line: Callings.line(play.calling) },
      tiles: [...floor.tiles, ...this.fires.tiles(play.spells, lit), ...this.stones.tiles(rats)],
      over: [...floor.over, ...HallUnder.lines(rats, this.floor, made, [lens.square([0, 0]), lens.square(size)]),
        ...this.stones.over(rats, at => this.floor?.hides?.(at) ?? false)],
      things, marks: lights && [...play.found.marks(), ...lights.marks,
        ...spells?.lights ?? []],
      ...spells && { spells: { ...spells, thins: { at, up: 0.6 } } },
      rings: [...this.rings(ready, still), ...lit ? [] : [...play.novas.rings(still), ...play.balls.rings(),
        ...play.casts.rings(), ...play.selves.rings()]], holes: [],
      ...swing && { swing: { at: walk.at, facing: walk.facing, part: swing } } });
  }
  // The one about whoever plays is the signature's alone, and fills as it does.
  // It swells a little as gold comes to them.
  private rings(ready: number, still: boolean): Ring[] {
    const { walk: { at, goal }, feel } = this.play, swells = still ? 0 : feel.part('gold');
    return [{ at, wide: 0.66 + 0.07 * swells, through: 0.6, part: ready, thick: 2.4 + swells },
      ...feel.rings(at, still), ...goal ? [{ at: goal, wide: 0.3 }] : []];
  }
}
