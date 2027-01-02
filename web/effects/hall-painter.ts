import { GroundHeights } from 'kyr-cartographer';
import { OwnEyes, type Eyed } from '../arenas/own-eyes';
import { ArenaCanvas } from '../arenas/arena-canvas';
import type { ArenaPainter, Cost, Frame, Picture, Stood } from '../arenas/arena-painter';
import type { Arena } from '../arenas/arena-types';
import { Blocks } from './blocks';
import { EffectPainter } from './effect-painter';
import { type Cell, EffectPlan } from './effect-plan';
import { EffectPlaces } from './effect-places';
import { corners } from './effect-shader';
import type { Effect, View } from './effect-types';
import { type Crowd, FigureSheet } from './figure-sheet';
import { FireLight } from './fire-light';
import { GlCard, type Target } from './gl-card';
import { HallFloor } from './hall-floor';
import { HallLedger } from './hall-ledger';
import { HallMaking, type Wants } from './hall-making';
import { HallMarks } from './hall-marks';
import { HallStanding } from './hall-standing';
import { HallThings } from './hall-things';
import { LitFigure } from './lit-figure';
import { PoolPainter } from './pool-painter';
import { PoolView } from './pool-view';
import { Press } from './press';
import { StoreyPainter } from './storey-painter';
import { SolidsAsked } from '../solids/solids-asked';
import { ThrownLight } from './thrown-light';

// All that is worked out once for an arena.
interface Known { fires: readonly Effect[]; mists: readonly Effect[]; pools: PoolView; floor: HallFloor;
  things: HallThings; press: Press; effects: EffectPainter; thrown: ThrownLight; wants: Wants }

// An arena drawn whole by the graphics card on one canvas (OR-14180, DR-692): its tiles; the sky's light and the
// fires', cut by what stands; shadows, still water and mist on the floor; whoever stands there among the flames; and
// the crown of a tree over them. Nothing is copied from canvas to canvas but the small one that figures are drawn on.
export class HallPainter implements ArenaPainter {
  readonly name = 'hall';
  readonly canvas = document.createElement('canvas');
  readonly bitmaps = true;
  readonly spares = HallLedger.gives.length;
  // How much of the sky's light is left: the floors are painted by the whole of it, and within walls there is less.
  private static readonly sky = [0.745, 0.753, 0.796] as const;
  // And what there is where no fire is seen to burn, which is as the tiles are painted.
  private static readonly day = [0.94, 0.95, 0.98, 1] as const;
  private static readonly none: readonly Effect[] = [];
  // The same once it has grown dark.
  private static readonly night = [0.16, 0.19, 0.34] as const;
  // How many of the canvas's points there are to one of the light's, and of the mist's.
  private static readonly coarse = 4;
  private readonly card = new GlCard(this.canvas, corners, ['place', 'shape', 'turn', 'own', 'stands']);
  private readonly water = new PoolPainter(this.card);
  private readonly standing = new HallStanding(this.card, new HallMarks(this.card), this.water);
  // The net of light, as the site's build made it (scripts/light-net.ts); a page without it goes on without.
  private net?: WebGLTexture;
  private asked = false;
  private readonly making: HallMaking;
  private readonly pictures = new Map<string, WebGLTexture>();
  private readonly known = new Map<Arena, Known>();
  // The storeys about the one that is stood on, where a place has any.
  private readonly storeys = new StoreyPainter({ card: this.card, shown: this.shown.bind(this), lit: this.of.bind(this),
    field: this.unlit.bind(this) });
  // A place that is made of solids is drawn by these, in the place of its floors, once its light is there.
  private readonly solids = new SolidsAsked(this.card);
  private readonly sheet: FigureSheet;
  private field?: Target;
  private low?: Target;
  // crowd: whoever draws bodies in the round with the card, where anybody does.
  constructor(crowd?: (gl: WebGL2RenderingContext) => Crowd) {
    this.sheet = new FigureSheet(this.card, crowd?.(this.card.gl));
    this.making = new HallMaking(this.card, this.sheet);
  }
  // The canvas is sized too: a card stands an eighth of a second over that, if it was another size before.
  async ahead({ arena, canvas, ...who }: Parameters<ArenaPainter['ahead'] & object>[0], wait: () => Promise<unknown>,
    idle: () => boolean): Promise<void> {
    await wait();
    if (!this.canvas.isConnected) { ArenaCanvas.sized(this.canvas, canvas); }
    await wait();
    const { wants } = this.of(arena);
    this.storeys.ahead(arena);
    if (wants.rest.length > 1) { void this.netted(); }
    await Promise.all([this.solids.ahead({ arena, canvas, ...who }, wait), this.making.ahead(wants, wait, idle, who)]);
  }
  private async netted(): Promise<void> {
    if (this.asked || location.protocol === 'file:') { return; }
    this.asked = true;
    try {
      const file = await fetch('made/net.webp');
      if (file.ok) { this.net = this.card.tile(await createImageBitmap(await file.blob())); }
    } catch (e) { console.error('There is no net of light', e); }
  }
  rounds(arena: Arena, kind: string): boolean { return this.solids.has(arena, kind); }
  through(): boolean { return this.card.through(); }
  timed(on: boolean): void { this.card.clock.turned(on); }
  // How many effects were done without in the last frame.
  private spared = 0;
  costs(): Cost[] { return HallLedger.costs(this.card.clock, this.spared); }
  drop(): void { this.card.gl.getExtension('WEBGL_lose_context')?.loseContext(); }
  dropped(key: string): void {
    const was = this.pictures.get(key);
    if (was) { this.card.gl.deleteTexture(was); this.pictures.delete(key); }
  }
  paint(frame: Frame): boolean {
    const { card, card: { gl, clock } } = this, view = this.seen(frame), { seconds, quiet } = frame;
    const spared = quiet ? HallLedger.gives.length : frame.spared ?? 0;
    const { mists, floor, pools, press, things, effects, thrown, wants, fires: kept } = this.of(frame.arena);
    const has = this.making.ready(wants, frame.part), sky = quiet ? HallPainter.day : HallPainter.left(frame.dusk);
    const fires = HallPainter.burning(quiet ? HallPainter.none : kept, frame);
    this.spared = spared;
    clock.at('light');
    gl.enable(gl.BLEND); gl.disable(gl.DEPTH_TEST);
    this.field = this.unlit(this.field, view);
    effects.lights(EffectPlan.lights(fires, view, seconds));
    this.storeys.lights(frame);
    clock.at('mist');
    const low = HallLedger.gone('mist', spared) || !has.flames ? undefined
      : this.misted(EffectPlan.cells(mists, view, seconds), frame, view);
    const net = quiet ? undefined : this.net;
    const solid = frame.storeys && this.solids.light(frame.arena, frame.storeys.up);
    const light = solid ?? (frame.storeys && this.storeys.light(frame, fires));
    const hall = { view, field: this.field.picture, sky, fires, seconds, net, deep: HallPainter.deep(frame.arena),
      ...light && { light }, ...solid && { edges: solid.edges }, ...frame.opens && { opens: frame.opens } };
    clock.at('under');
    card.onto(undefined, this.standing.ground);
    if (frame.storeys && !solid) { this.storeys.under(frame, hall); }
    clock.at('floor');
    if (solid) { this.built(frame); } else if (frame.storeys) {
      this.storeys.floor(frame, hall);
      clock.at('sky');
      floor.stand(hall);
      clock.at('built');
      this.storeys.own(frame, hall);
      gl.depthMask(false);
    } else {
      floor.tiles(frame.tiles, hall);
      clock.at('sky');
      floor.light(hall);
    }
    if (solid && OwnEyes.told) { this.eyed(frame, OwnEyes.told); clock.done(); return true; }
    clock.at('net');
    if (net && has.thrown) { thrown.draw(hall, net); }
    clock.at('flames');
    this.water.net = has.net ? net : undefined;
    this.standing.draw(solid ? { ...frame, holes: [] } : frame, hall, { floor, things, press, pools, effects, has,
      mist: low?.picture, flames: has.flames ? EffectPlan.cells(frame.storeys
        ? StoreyPainter.seen(fires, frame.storeys.own, frame.storeys) : fires, view, seconds, HallLedger.gone('smoke', spared)) : [] });
    clock.at('crown');
    gl.disable(gl.DEPTH_TEST); floor.tiles(frame.over, hall, 0.35);
    if (solid) { this.solids.before(); } else if (frame.storeys) {
      clock.at('over');
      this.storeys.over(frame, hall);
    }
    clock.at('birds');
    if (frame.aloft?.length) { things.things(frame.aloft, hall); }
    clock.done();
    return !wants.ready || !frame.still && (fires.length > 0 || !!low || !!solid || pools.pools.all.length > 0);
  }
  // A place of solids, lit by whatever burns or shines in it.
  private built(frame: Frame): void {
    this.solids.paint(frame, HallPainter.burning(HallPainter.none, frame));
    this.card.gl.depthMask(false);
  }
  // Whoever is there, as they are seen from the eyes of one of them, who sees nothing of their own but on the way in.
  private eyed({ storeys, arena, arena: { storeyed }, who, canvas, seconds, outlined }: Frame, eyed: Eyed): void {
    const lit = this.solids.light(arena, storeys!.up);
    const light = HallPainter.shone.bind(HallPainter, lit, { seconds, told: outlined?.name });
    const { solids, ground } = storeyed!, { at: from } = solids!, { up } = storeys!, { card: { gl } } = this;
    const [x, y, z] = eyed.head;
    gl.enable(gl.DEPTH_TEST); gl.disable(gl.BLEND);
    this.sheet.stand(who.filter(({ id, at }) => id !== 'walker' || Math.hypot(at[0] - from[0] - x!, at[1] - from[1] - y!, z! - up - 1.5) > 2.5),
      { from, up, canvas, seconds, eyed, light, ...ground && { ground: new GroundHeights(ground) } });
    gl.enable(gl.BLEND); gl.disable(gl.DEPTH_TEST);
  }
  // How bright it is where somebody stands, and who is pointed at is lighter (told).
  private static shone(from: Pick<LitFigure, 'lit'> | undefined, { seconds, told }: { seconds: number; told?: string | undefined },
    { id, at, tall }: Stood): number {
    const { bright = 1, dim } = from?.lit({ at, tall, seconds }, []) ?? { dim: 0 };
    return bright * (1 - dim) * (id === told ? 1.4 : 1);
  }
  // The sky's light, and how much that of the fires counts for: they are as bright as ever, whatever it is that they
  // are laid over is darker, and so they are taken so many times more of it.
  private static left(dusk = 0): number[] {
    const { sky, night } = HallPainter, left = sky.map((n, i) => n + (night[i]! - n) * dusk);
    return [...left, sky[1] / left[1]!];
  }
  // The fires of the place, and whatever spells are seen there: they light it alike.
  private static burning(fires: readonly Effect[], { things, marks = [] }: Frame): readonly Effect[] {
    const loose = things.flatMap(t => 'mark' in t && t.mark ? [t.mark] : []);
    return loose.length || marks.length ? [...fires, ...loose, ...marks] : fires;
  }
  // How far off what stands on the floor is, by how far down it: 0.8 at its head, and -0.8 at its foot.
  private static deep({ box: [, top, , high] }: Arena): (y: number) => number {
    return HallPainter.far.bind(undefined, top, high);
  }
  private static far(this: void, top: number, high: number, y: number): number {
    return 0.8 - 1.6 * Math.min(1, Math.max(0, (y - top) / high));
  }
  // The canvas and every picture of the frame made ready; and how the arena is seen on it.
  private seen(frame: Frame): View {
    const { canvas, card } = this, { view, points, canvas: [wide, tall] } = frame;
    card.held();
    const part = frame.part && canvas.width >= wide && canvas.height >= tall;
    card.part = part ? [wide, tall] : undefined;
    if (!part) { ArenaCanvas.sized(canvas, [wide, tall]); }
    const { storeys: of } = frame, storeys = of ? [...of.under, of.own, ...of.over].map(s => s.tiles) : [];
    for (const all of [frame.tiles, frame.over, frame.things, frame.aloft ?? [], ...storeys]) {
      for (const t of all) { if ('key' in t) { this.takes(t.key, t.picture); } }
    }
    const [x, y] = view.view([0, 0]);
    return { x: x * points, y: y * points, scale: view.scale * points, wide, tall };
  }
  takes(key: string, of: Picture): void {
    if (!this.pictures.has(key)) { this.pictures.set(key, this.card.picture(of)); }
  }
  async comes(key: string, of: Picture, wait: () => Promise<unknown>): Promise<void> {
    if (this.pictures.has(key)) { return; }
    const made = await this.card.spread(of, wait);
    if (this.pictures.has(key)) { this.card.gl.deleteTexture(made); } else { this.pictures.set(key, made); }
  }
  private unlit(was: Target | undefined, view: View): Target { return this.coarse(was, view, [0, 0, 0, 1]); }
  private coarse(was: Target | undefined, { wide, tall }: View,
    ink: readonly [number, number, number, number]): Target {
    const { card } = this, { coarse } = HallPainter;
    const to = card.target(was, Math.ceil(wide / coarse), Math.ceil(tall / coarse));
    card.onto(to, ink);
    return to;
  }
  // Mist has no edge to lose, and is drawn small.
  private misted(cells: readonly Cell[], { who, arena }: Frame, view: View): Target | undefined {
    if (!cells.length) { return undefined; }
    this.low = this.coarse(this.low, view, [0, 0, 0, 0]);
    this.of(arena).effects.cells(cells, () => 0, who.map(w => w.at));
    return this.low;
  }
  private shown(key: string): WebGLTexture { return this.pictures.get(key)!; }
  // Worked out the first time it is come to, and kept: the page stands some 30 ms over it.
  private of(arena: Arena): Known {
    const known = this.known.get(arena);
    if (known) { return known; }
    const blocks = Blocks.of(arena.pointed ?? []), fires = EffectPlaces.of(arena.fires), { card } = this,
      light = new FireLight(blocks);
    const pools = new PoolView(arena.water ?? [], blocks, fires);
    const shown = this.shown.bind(this), made = { fires, pools, press: new Press(blocks),
      wants: HallMaking.wants(arena, pools.beyond), mists: EffectPlaces.mists(arena.pointed),
      floor: new HallFloor(card, blocks, { shown, deep: HallPainter.deep(arena), far: HallStanding.deeps.floor }),
      things: new HallThings(card, this.sheet, new LitFigure(blocks, light), shown),
      effects: new EffectPainter(card, light),
      thrown: new ThrownLight(card, { water: arena.water ?? [], overhead: arena.overhead ?? [], blocks,
        deep: HallPainter.deep(arena), far: HallStanding.deeps.floor }) };
    this.known.set(arena, made);
    return made;
  }
}
