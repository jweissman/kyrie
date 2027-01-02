import type { Point } from 'kyr-cartographer';
import { ArenaFigure } from './arena-figure';
import type { ArenaGround } from './arena-ground';
import type { Stood } from './arena-painter';
import type { Along, Arena } from './arena-types';
import { ArenaWalk } from './arena-walk';

interface Follower { one: Along; walk: ArenaWalk; comes: boolean }

// Those who go along with whoever is walked (Arena.along, OR-14421): one behind another on the same ground that was
// walked before them, so that no wall is ever between; and out of the way of whoever turns back on them. They stop
// nobody, and are only seen: whose life it is, the life itself says.
export class ArenaCompany {
  // How far behind the one before each comes, in squares; how far apart what is remembered of the way is; how far off
  // they are before they set out again, and stand; how near one is who must be let by; and how far off they are lost,
  // and are beside one again; and hurries, how far behind they run.
  private static readonly is = { behind: 1.3, each: 0.25, sets: 0.7, stands: 0.2, near: 0.75, lost: 12,
    hurries: 2.5 } as const;
  private all: Follower[] = [];
  private of?: readonly Along[] | undefined;
  // Who of them is walked, and not whoever plays themselves.
  private as?: Along | undefined;
  // The way that was walked, the newest last.
  private trail: Point[] = [];
  constructor(private readonly arena: Arena, private readonly ground: ArenaGround, private readonly lead: ArenaWalk,
    private readonly own: () => Along['looks']) {}
  // Who is walked, as they are clothed and called.
  get played(): Along | undefined { this.told(); return this.as; }
  get moving(): boolean { return this.told().some(f => f.comes || f.walk.moving); }
  // Beside whoever they follow, who has come in, or been set down elsewhere.
  enters(): void { [this.trail, this.all, this.of] = [[], [], undefined]; }
  // Whether it is another of them that is walked from now on, by what has been told.
  turned(): boolean { const { as } = this; this.told(); return as !== this.as; }
  private told(): readonly Follower[] {
    const { arena: { along = ArenaCompany.nobody, plays }, of, as: was, all: had } = this;
    if (along === of && plays === was?.id) { return had; }
    const to = along.find(a => a.id === plays), left = this.goes(had, to?.id ?? ArenaCompany.you, was);
    this.as = to;
    this.of = along;
    const you: Along = { id: ArenaCompany.you, name: '', looks: this.own() };
    this.all = (to ? [you, ...along.filter(a => a !== to)] : along).map((one, n) => {
      const kept = [...left, ...had].find(f => f.one.id === one.id);
      if (kept) { return { ...kept, one }; }
      const walk = new ArenaWalk(this.ground, this.begins(one, n));
      walk.facing = this.lead.facing;
      return { one, walk, comes: false };
    });
    return this.all;
  }
  private static readonly nobody: readonly Along[] = [];
  private static readonly you = 'you';
  // Another of them is walked from where that one stands, and whoever was is left standing where they were.
  private goes(had: readonly Follower[], id: string, was?: Along): readonly Follower[] {
    const { lead } = this, to = had.find(f => f.one.id === id);
    if (!to) { return []; }
    const walk = new ArenaWalk(this.ground, lead.at);
    walk.facing = lead.facing;
    lead.set(to.walk.at);
    lead.facing = to.walk.facing;
    this.trail = [];
    return [{ one: was ?? { ...to.one, id: ArenaCompany.you }, walk, comes: false }];
  }
  // Where somebody is first seen: where they stood as they joined, if that is near; or else behind whoever is walked.
  private begins({ stand }: Along, n: number): Point {
    const { is } = ArenaCompany, { arena: { stands }, lead: { at, facing } } = this;
    const stood = stand === undefined ? undefined : stands?.find(s => s.id === stand)?.at;
    if (stood && ArenaCompany.far(stood, at) < is.lost) { return stood; }
    let here: Point = at;
    for (let far = 0; far < is.behind * (n + 1); far += is.each) {
      here = this.ground.stood([here[0] - Math.cos(facing) * is.each, here[1] - Math.sin(facing) * is.each]);
    }
    return here;
  }
  private static far(a: Point, b: Point): number { return Math.hypot(a[0] - b[0], a[1] - b[1]); }
  tick(): void {
    const all = this.told(), { is } = ArenaCompany, { trail, lead: { at } } = this;
    if (!all.length) { return; }
    if (!trail.length) { trail.push([...at]); }
    for (let last = trail.at(-1)!, far = ArenaCompany.far(last, at); far >= is.each; far -= is.each) {
      last = [last[0] + (at[0] - last[0]) / far * is.each, last[1] + (at[1] - last[1]) / far * is.each];
      trail.push(last);
    }
    const most = Math.ceil((is.behind * (all.length + 1) + is.lost) / is.each);
    if (trail.length > most) { trail.splice(0, trail.length - most); }
    for (const [n, f] of all.entries()) { this.follows(f, n); }
  }
  private follows(f: Follower, n: number): void {
    const { is } = ArenaCompany, { lead, trail } = this, { walk } = f;
    if (ArenaCompany.far(walk.at, lead.at) > is.lost) { walk.set(this.begins({ ...f.one, stand: '' }, n)); }
    const by = this.aside(walk.at);
    if (by) { walk.head(by); walk.tick(); return; }
    // How many steps of the way on they ought to be, and the one of those they are nearest to.
    const to = Math.max(0, trail.length - 1 - Math.round(is.behind * (n + 1) / is.each));
    let from = 0;
    for (const [i, at] of trail.entries()) {
      if (i <= to && ArenaCompany.far(at, walk.at) <= ArenaCompany.far(trail[from]!, walk.at)) { from = i; }
    }
    const left = Math.max((to - from) * is.each, ArenaCompany.far(trail[to]!, walk.at));
    f.comes = trail.length - 1 > to && left > (f.comes ? is.stands : is.sets);
    const [x, y] = trail[Math.min(to, from + 2)]!, dx = x - walk.at[0], dy = y - walk.at[1];
    const far = Math.hypot(dx, dy), pace = Math.min(1, Math.max(0.3, left));
    // They run as whoever is before them does, and to make good what they have been left behind by.
    walk.quick = lead.runs || left > is.hurries;
    walk.head(f.comes && far > 0.05 ? [dx / far * pace, dy / far * pace] : [0, 0]);
    walk.tick();
  }
  // Which way to go for whoever is walked to come by, if they come: off to the side of their way that one is on.
  private aside([x, y]: Point): Point | undefined {
    const { lead: { at, heads: [hx, hy] } } = this, dx = x - at[0], dy = y - at[1], long = Math.hypot(hx, hy);
    if (!long || Math.hypot(dx, dy) > ArenaCompany.is.near || dx * hx + dy * hy < 0) { return undefined; }
    const side = dx * -hy + dy * hx < 0 ? -1 : 1;
    return [-hy / long * side, hx / long * side];
  }
  // put: where a place is on the canvas; unit: how many of its points there are to a square; part: how much of the
  // next tick has gone by.
  stood(put: (at: Point) => [number, number], unit: number, part: number): Stood[] {
    return this.told().map(({ one: { id, looks: [of, who] }, walk }) => {
      const { at, facing, gone, pace } = walk.ahead(part), body = { of, who, facing, gone, pace };
      return { id, at, put: put(at), unit, tall: ArenaFigure.tall, wide: ArenaFigure.wide, body,
        draw: ArenaFigure.as.bind(ArenaFigure, { facing, gone, pace }) };
    });
  }
}
