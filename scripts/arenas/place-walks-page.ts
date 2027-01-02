/// <reference lib="dom" />
import type { ArenaPage } from '../../web/arenas/arena-page';
import type { ArenaPainters } from '../../web/arenas/arena-painters';
import type { Cost, Frame } from '../../web/arenas/arena-painter';
import type { ArenaPlay } from '../../web/arenas/arena-play';
import type { Pool } from '../../web/arenas/arena-types';
import type { ArenaView } from '../../web/arenas/arena-view';
import { PlacePath } from './place-path';

type Point = readonly [number, number];
type Box = readonly [number, number, number, number];
// One frame of a walk: how long since the last; how long the page's thread and the card were at it, in milliseconds,
// and of that the painting of it; what was drawn; what was alive in sight; and how many effects were done without.
export interface Walked { gap: number; page: number; paint: number; card?: number; draws: number; triangles: number;
  people: number; things: number; fires: number; water: number; spared: number }
interface Castle { view: Pick<ArenaView, 'lens' | 'stands' | 'wake'> & { painters: ArenaPainters }; play?: ArenaPlay;
  shown?: { kind: string } }
type Draw = (this: WebGL2RenderingContext, ...told: number[]) => void;
type Timer = { TIME_ELAPSED_EXT: number; GPU_DISJOINT_EXT: number };

// The page's part of the measure of a walked place (scripts/arenas/place-walks.ts). It changes nothing that is drawn.
class PlaceWalksPage {
  private all: Walked[] = [];
  private draws = 0;
  private triangles = 0;
  private last = 0;
  private painted?: Frame;
  private painting = 0;
  private gl?: WebGL2RenderingContext;
  private timer?: Timer | null;
  private waiting: { query: WebGLQuery; of: Walked }[] = [];
  private readonly met = new WeakSet<object>();
  private readonly asks = window.requestAnimationFrame.bind(window);
  constructor() {
    const { prototype: of } = WebGL2RenderingContext;
    // Which of what a draw is told is how many corners, and how many of the same there are.
    for (const [name, corners, many] of [['drawArrays', 2], ['drawElements', 1], ['drawArraysInstanced', 2, 3],
      ['drawElementsInstanced', 1, 4]] as const) { this.counts(of, name, [corners, many]); }
    window.requestAnimationFrame = this.asked.bind(this);
  }
  private asked(does: FrameRequestCallback): number { return this.asks(this.frame.bind(this, does)); }
  private counts(of: WebGL2RenderingContext, name: keyof WebGL2RenderingContext,
    which: readonly [number, number?]): void {
    const own = of as unknown as Record<string, Draw>, draw = own[name]!;
    own[name] = new Proxy(draw, { apply: this.drawn.bind(this, which) });
  }
  private drawn([corners, many]: readonly [number, number?], draw: Draw, gl: WebGL2RenderingContext,
    told: number[]): void {
    const each = told[corners]!, faces = told[0] === gl.TRIANGLES ? each / 3 : Math.max(0, each - 2);
    this.gl = gl;
    this.draws++;
    this.triangles += faces * (many === undefined ? 1 : told[many]!);
    Reflect.apply(draw, gl, told);
  }
  private static get castle(): Castle | undefined {
    return (window as unknown as { kyrieArenasPage?: ArenaPage }).kyrieArenasPage as unknown as Castle | undefined;
  }
  // Whatever the page does in a frame, as it asks for one thing in each.
  private frame(does: FrameRequestCallback, now: number): void {
    this.wraps();
    const began = performance.now(), query = this.begins(), painted = this.painted;
    [this.draws, this.triangles] = [0, 0];
    does(now);
    if (query) { this.gl!.endQuery(this.timer!.TIME_ELAPSED_EXT); }
    if (this.painted === painted || !this.painted) { if (query) { this.gl!.deleteQuery(query); } return; }
    const one: Walked = { gap: now - this.last, page: performance.now() - began, paint: this.painting,
      draws: this.draws,
      triangles: Math.round(this.triangles), ...PlaceWalksPage.alive(this.painted) };
    this.last = now;
    this.all.push(one);
    if (query) { this.waiting.push({ query, of: one }); }
    this.hears();
  }
  // Each part of the picture told by the painter's own clock from now on, in place of the card's whole time: a card
  // times one thing at once.
  private parted = false;
  parts(): void { this.parted = true; PlaceWalksPage.castle!.view.painters.now.timed?.(true); }
  get costs(): readonly Cost[] { return PlaceWalksPage.castle!.view.painters.now.costs?.() ?? []; }
  private begins(): WebGLQuery | undefined {
    const { gl } = this;
    if (!gl || this.parted) { return undefined; }
    if (this.timer === undefined) { this.timer = gl.getExtension('EXT_disjoint_timer_query_webgl2') as Timer | null; }
    if (!this.timer) { return undefined; }
    const query = gl.createQuery();
    gl.beginQuery(this.timer.TIME_ELAPSED_EXT, query);
    return query;
  }
  // What the card has said since of the frames before.
  private hears(): void {
    const { gl, waiting, timer } = this;
    while (gl && waiting[0] && gl.getQueryParameter(waiting[0].query, gl.QUERY_RESULT_AVAILABLE)) {
      const { query, of } = waiting.shift()!;
      if (!gl.getParameter(timer!.GPU_DISJOINT_EXT)) {
        of.card = Number(gl.getQueryParameter(query, gl.QUERY_RESULT)) / 1e6;
      }
      gl.deleteQuery(query);
    }
  }
  private wraps(): void {
    const painters = PlaceWalksPage.castle?.view.painters;
    if (!painters || this.met.has(painters)) { return; }
    this.met.add(painters);
    painters.paint = this.paint.bind(this, painters.paint.bind(painters));
  }
  private paint(paints: ArenaPainters['paint'], frame: Frame): boolean | undefined {
    const began = performance.now();
    this.painted = frame;
    try { return paints(frame); } finally { this.painting = performance.now() - began; }
  }
  private static alive(frame: Frame): Pick<Walked, 'people' | 'things' | 'fires' | 'water' | 'spared'> {
    const { arena, things, size: [wide, tall], view } = frame, [x, y] = view.view([0, 0]);
    const [l, t] = [-x / view.scale, -y / view.scale];
    const sight = [l, t, l + wide / view.scale, t + tall / view.scale] as const;
    const people = things.filter(one => 'draw' in one && PlaceWalksPage.in(sight, one.at)).length;
    return { people, things: things.length - people, spared: frame.spared ?? 0,
      fires: (arena.fires ?? []).filter(f => PlaceWalksPage.in(sight, f.at, f.reach)).length,
      water: (arena.water ?? []).filter(pool => PlaceWalksPage.meets(sight, pool)).length };
  }
  private static in([l, t, r, b]: Box, [x, y]: Point, far = 0): boolean {
    return x > l - far && x < r + far && y > t - far && y < b + far;
  }
  // A pool is in sight where the box about its edge is.
  private static meets([l, t, r, b]: Box, { at }: Pool): boolean {
    const [xs, ys] = [at.map(p => p[0]), at.map(p => p[1])];
    return Math.min(...xs) < r && Math.max(...xs) > l && Math.min(...ys) < b && Math.max(...ys) > t;
  }
  // So many stops of it, and how many squares there are to walk on.
  path(many: number): { squares: number; stops: Point[] } {
    const { ground, walk } = PlaceWalksPage.castle!.play as unknown as { ground: { off(at: Point, w: number): Point };
      walk: ArenaPlay['walk'] };
    const squares = PlacePath.squares(walk.at, at => {
      const [x, y] = ground.off(at, 0.42);
      return Math.hypot(x - at[0], y - at[1]) < 0.5;
    });
    return { squares: squares.length, stops: PlacePath.stops(squares, many) };
  }
  stands(at: Point): void {
    const { play, view } = PlaceWalksPage.castle!;
    play!.walk.set([...at]);
    view.stands();
  }
  // Where nothing burns or flows no frame is asked for until somebody goes.
  goes(to: Point): void {
    const { play, view } = PlaceWalksPage.castle!;
    play!.to(to);
    view.wake();
  }
  // What was walked since this was last asked, but the first frame, which counts the time it was not asked for.
  says(): Walked[] { const all = this.all.slice(1); this.all = []; return all; }
  get there(): string {
    const { castle } = PlaceWalksPage;
    return castle?.view.painters.now.ahead && this.painted ? castle.shown?.kind ?? '' : '';
  }
}
Object.assign(window, { kyriePlaceWalks: new PlaceWalksPage() });
