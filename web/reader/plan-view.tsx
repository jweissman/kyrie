import { memo } from 'react';
import type { Chart, Screen } from '../../src/presentation/screen-types';
import { Typography } from '../../src/presentation/typography';

// toward: which way a way out goes from the place it leaves, for its name to be set on past it.
interface Point { x: number; y: number; toward?: [number, number] }
// lines: the name, a long one in two; y: where the first of them stands.
interface Label { x: number; y: number; anchor: 'start' | 'middle' | 'end'; lines: string[] }

// Inside somewhere (a site, its levels), the Map is the plan of where you are, not the country (the navigation
// review's NVR-15 and NVR-16: the screen built a plan of each level that nothing drew, and the map showed the first
// town): the rooms known on this level where they lie, the ways between them (a way not yet walked drawn broken), the
// ways out of the level as short arrows toward where they go, up or down, the rooms not yet been to hollow, and you.
// Names are set where they do not run into one another; one that cannot be set is left to the room's own page.
export class PlanView {
  static readonly width = 520;
  // Whether there is a plan to show: below ground, with rooms known there (above ground, the Map is the country's,
  // and the world map is offered there).
  static inside(screen: Screen): boolean {
    return !!screen.place.underground && !!screen.chart?.places.some(p => !p.external);
  }
  static View({ screen }: { screen: Screen }) {
    const chart = screen.chart!, level = chart.level ?? screen.path.at(-1)?.name ?? screen.place.name;
    return (
      <section className="plan" data-region="plan" aria-label="The plan">
        <p className="where">The plan</p>
        <h1 className="place">{Typography.curl(level.charAt(0).toUpperCase() + level.slice(1))}</h1>
        {chart.levels && chart.levels.length > 1 && <ol className="levels" aria-label="The levels you have been on">
          {chart.levels.map(l => <li key={l.name} {...l.here ? { 'aria-current': 'location' as const } : {}}>
            {Typography.curl(l.name)}</li>)}</ol>}
        <PlanView.Drawn chart={chart} />
      </section>
    );
  }
  static readonly Drawn = memo(PlanView.drawn);
  private static drawn({ chart }: { chart: Chart }) {
    const inside = chart.places.filter(p => !p.external), xs = inside.map(p => p.x), ys = inside.map(p => p.y);
    const [minX, minY, maxX, maxY] = [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
    // A cell of the plan is as wide as the page allows, so the names are set at a size that can be read.
    const span = Math.max(1, maxX - minX, (maxY - minY) * 1.3), c = Math.min(150, (PlanView.width - 220) / span);
    const at = new Map(inside.map(p => [p.id, { x: (p.x - minX) * c, y: (p.y - minY) * c }]));
    PlanView.exits(chart, at, c);
    // As wide as its names need, so that none runs off the page.
    const pts = [...at.values()], names = PlanView.names(chart, at), labels = [...names.values()];
    const xs0 = [...labels.map(l => PlanView.left(l)), ...pts.map(p => p.x - 20)];
    const xs1 = [...labels.map(l => PlanView.left(l) + PlanView.wide(l)), ...pts.map(p => p.x + 20)];
    const [x0, y0] = [Math.min(...xs0), Math.min(...pts.map(p => p.y)) - 40];
    const [x1, y1] = [Math.max(...xs1), Math.max(...pts.map(p => p.y)) + 44];
    return (
      <svg className="plan-drawn" viewBox={`${x0} ${y0} ${x1 - x0} ${y1 - y0}`} role="img"
        aria-label="The rooms and ways you know on this level">
        {chart.edges.map(e => PlanView.trail(chart, at, e))}
        {chart.places.map(p => PlanView.spot(p, at.get(p.id), names.get(p.id)))}
      </svg>
    );
  }
  private static trail(chart: Chart, at: Map<string, Point>, e: Chart['edges'][number]) {
    const a = at.get(e.from), b = at.get(e.to);
    if (!a || !b) { return null; }
    const beyond = chart.places.find(p => p.id === e.to || p.id === e.from)?.external;
    const kind = `trail ${e.status}${e.explored ? '' : ' unexplored'}${beyond ? ' out' : ''}`;
    return <path key={e.id + e.from + e.to} className={kind} d={PlanView.curve(a, b)} />;
  }
  private static spot(p: Chart['places'][number], pt: Point | undefined, label: Label | undefined) {
    if (!pt) { return null; }
    return (
      <g key={p.id} className={`spot${p.here ? ' here' : ''}${p.visited ? ' been' : ''}${p.external ? ' out' : ''}`}
        data-place={p.id} {...p.here ? { 'aria-current': 'location' as const } : {}}>
        <title>{p.name}</title>
        {p.external ? <path d={`M${pt.x - 5},${pt.y - 5} l5,5 l-5,5`} />
          : <circle cx={pt.x} cy={pt.y} r={p.here ? 7 : 4.5} />}
        {p.here && <circle className="ring" cx={pt.x} cy={pt.y} r={13} />}
        {label && <text x={label.x} y={label.y} textAnchor={label.anchor}>{label.lines.map((l, i) =>
          <tspan key={i} x={label.x} dy={i ? PlanView.line : 0}>{l}</tspan>)}</text>}
      </g>
    );
  }
  // A way out is drawn a short way off from the place it leaves, toward where it goes; several from one place fan out,
  // every other one longer, so that their names have room.
  private static exits(chart: Chart, at: Map<string, Point>, c: number) {
    const from = new Map<string, number>();
    for (const e of chart.edges) {
      const out = chart.places.find(p => p.external && (p.id === e.to || p.id === e.from));
      const inside = out && at.get(out.id === e.to ? e.from : e.to);
      if (!out || !inside || at.has(out.id)) { continue; }
      const origin = chart.places.find(p => p.id === (out.id === e.to ? e.from : e.to))!;
      const n = from.get(origin.id) ?? 0;
      const angle = Math.atan2(out.y - origin.y, out.x - origin.x) + (n % 2 ? 1 : -1) * Math.ceil(n / 2) * 0.55;
      from.set(origin.id, n + 1);
      const r = Math.max(70, c * 0.7) * (n % 2 ? 1.4 : 1);
      const toward: [number, number] = [Math.cos(angle), Math.sin(angle)];
      at.set(out.id, { x: inside.x + toward[0] * r, y: inside.y + toward[1] * r, toward });
    }
  }
  private static curve(a: Point, b: Point): string {
    const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2, dx = b.x - a.x, dy = b.y - a.y;
    return `M${a.x},${a.y} Q${mx - dy * 0.12},${my + dx * 0.12} ${b.x},${b.y}`;
  }
  // Every name where it is set: clear of the rooms and the ways' ends where it can be, unless setting them so leaves more
  // of them out than setting them clear of one another alone.
  private static names(chart: Chart, at: Map<string, Point>): Map<string, Label> {
    const [clear, close] = [[...at.values()], []].map(pts => {
      const names = new Map<string, Label>();
      for (const p of chart.places) {
        const pt = at.get(p.id), name = `${p.rise ? `${p.rise} to ` : ''}${p.name}`;
        const label = pt && PlanView.place(pt, name, [...names.values()], pts);
        if (label) { names.set(p.id, label); }
      }
      return names;
    });
    return close!.size > clear!.size ? close! : clear!;
  }
  // The first of below, above, right and left where the name runs into no other; for a way out, first on past its end,
  // to the side sooner than above or below; and, where none of those is free, at a corner of it. One that lies over no
  // room and no way's end is taken before any that does.
  private static place(p: Point, name: string, labels: Label[], pts: Point[]): Label | undefined {
    const lines = PlanView.lines(name.replace(/^(the|a|an) /i, '')), up = (lines.length - 1) * PlanView.line;
    const tries: Label[] = [{ x: p.x, y: p.y + 24, anchor: 'middle', lines },
      { x: p.x, y: p.y - 14 - up, anchor: 'middle', lines },
      { x: p.x + 14, y: p.y + 5 - up / 2, anchor: 'start', lines },
      { x: p.x - 14, y: p.y + 5 - up / 2, anchor: 'end', lines }];
    const corners: Label[] = [[1, 1], [-1, 1], [1, -1], [-1, -1]].map(([h, v]) => ({ x: p.x + 8 * h!,
      y: p.y + (v! > 0 ? 20 : -12 - up), anchor: h! > 0 ? 'start' : 'end', lines }));
    const [tx, ty] = p.toward ?? [0, 0], past = [ty * 0.6, -ty * 0.6, tx, -tx];
    const order = p.toward ? [2, 3, 0, 1].sort((a, b) => past[b]! - past[a]!).map(i => tries[i]!) : tries;
    const free = [...order, ...corners].filter(t => !labels.some(o => PlanView.overlap(t, o)));
    return free.find(t => !pts.some(o => o !== p && PlanView.over(t, o))) ?? free[0];
  }
  static readonly line = 15;
  // A name in one line, or a long one in two, parted at the space nearest its middle.
  private static lines(name: string): string[] {
    const spaces = [...name.matchAll(/ /g)].map(m => m.index), mid = name.length / 2;
    if (name.length <= 22 || !spaces.length) { return [name]; }
    const at = spaces.reduce((a, b) => Math.abs(b - mid) < Math.abs(a - mid) ? b : a);
    return [name.slice(0, at), name.slice(at + 1)];
  }
  // How wide a name is, about, as it is drawn.
  private static wide(l: Label): number { return Math.max(...l.lines.map(t => t.length)) * 7.2; }
  private static overlap(a: Label, b: Label): boolean {
    const [ax, bx] = [PlanView.left(a), PlanView.left(b)];
    return a.y - 16 < b.y + (b.lines.length - 1) * PlanView.line && b.y - 16 < a.y + (a.lines.length - 1) * PlanView.line
      && ax < bx + PlanView.wide(b) && bx < ax + PlanView.wide(a);
  }
  private static over(l: Label, p: Point): boolean {
    const x = PlanView.left(l), foot = l.y + (l.lines.length - 1) * PlanView.line;
    return p.x > x - 5 && p.x < x + PlanView.wide(l) + 5 && p.y > l.y - 16 && p.y < foot + 8;
  }
  private static left(l: Label): number {
    return l.anchor === 'middle' ? l.x - PlanView.wide(l) / 2 : l.anchor === 'end' ? l.x - PlanView.wide(l) : l.x;
  }
}
