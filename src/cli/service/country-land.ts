import type { RegionChart } from '../../presentation/screen-types';
import { BoardTones } from '../../../web/reader/board/board-tones';
import { HexLand, type Mark, type Pt, type Tile } from '../../../web/reader/hex-land';

type Grown = Pt & { id: string; s: number };

// The land of the country's map that is handed over (OR-14007): the hexes the company knows, each in its land's
// colours (BoardTones, the board's own) with what grows or stands on it, standing up from the dark as the board's
// tiles do; the ring past them, faint, in tones that say nothing of what it is; the rivers and the roads through them;
// and the towns, their roofs about a tower. It is drawn from the region's rows and nothing else (HexLand).
export class CountryLand {
  private static readonly wet = new Set(['sea', 'lake']);
  private static readonly mist = ['#1a1f1f', '#1d1f1c', '#181d20', '#1e201f'];
  // What stands on each land: how many, how large, and which.
  private static readonly growth: Record<string, [number, number, string[]]> = { wood: [11, 1, ['tree', 'tree2', 'fir']],
    fen: [7, 1, ['reed', 'reed', 'pool']], meadow: [4, .8, ['grass', 'grass', 'tree']], heath: [6, .9, ['heather', 'grass',
      'heather']], fell: [2, 1, ['hill']], peak: [1, 1.15, ['peak']], sea: [3, 1, ['wave']], lake: [2, .8, ['wave']] };
  private static readonly elsewhere: Record<string, Record<string, string[]>> = { frost: { wood: ['snowfir'],
    meadow: ['grass'], heath: ['rock', 'grass'], fell: ['snowhill'] }, desert: { wood: ['palm'], meadow: ['rock', 'grass'],
    heath: ['dune'], fell: ['mesa'], peak: ['mesa'] } };
  // The six sides of a hex by the step to the hex across it, in even rows and odd, and the corners each lies between.
  private static readonly sides = [[1, 0, 1, 0], [0, 1, 1, 1], [-1, 1, 0, 1], [-1, 0, -1, 0], [-1, -1, 0, -1],
    [0, -1, 1, -1]];
  // A number as the drawing has it.
  static n(v: number): string { return v.toFixed(1); }
  private readonly land: NonNullable<RegionChart['land']>;
  private readonly known: ReadonlySet<number>;
  private readonly rivers: Pt[][];
  private readonly roads: Pt[][];
  // Where nothing grows: on a road or a river, in a town, under a sign.
  private readonly clear: [Pt, number][];
  constructor(private readonly region: RegionChart, private readonly drawn: ReturnType<typeof HexLand.draw>,
    signs: readonly Pt[]) {
    this.land = region.land!; this.known = new Set(this.land.known);
    const W = this.land.width, dry = new Set(this.land.known.filter(c => !CountryLand.wet.has(this.cover(c))));
    // A river ends at the shore it comes to.
    this.rivers = this.land.rivers.flatMap(r => HexLand.runs(r, dry, W))
      .map(r => r.map((p, i) => this.wander(p, i, r)));
    this.roads = Object.values(this.land.roads).flatMap(r => HexLand.runs(r, this.known, W));
    const ways = [...this.rivers, ...this.roads].flatMap(r => CountryLand.along(r));
    this.clear = [...ways.map(p => [p, 6] as [Pt, number]),
      ...this.towns().map(t => [t, 21] as [Pt, number]), ...signs.map(p => [p, 11] as [Pt, number])];
  }
  svg(): string {
    const { tiles, edge } = this.drawn, rows = [...tiles].sort((a, b) => a.y - b.y || a.x - b.x);
    return `<rect x="-2000" y="-2000" width="6000" height="6000" fill="url(#unknown)"/><g>${edge.map(t => `<path d="${this.hex(t, 29)}" fill="${
      CountryLand.mist[Math.floor(HexLand.hash(t.i, 5) * 4)]}"/>`).join('')}</g>`
      + `<g filter="url(#lit)">${rows.map(t => this.side(t)).join('')}</g><g>${rows.map(t => this.top(t)).join('')}</g>`
      + `<g fill="none" stroke-linecap="round">${rows.map(t => this.shore(t)).join('')}</g>${this.ways()}`
      + `<g>${rows.flatMap(t => this.grown(t)).sort((a, b) => a.y - b.y).map(g => CountryLand.use(g)).join('')}</g>`
      + `<g>${this.towns().map(t => this.town(t)).join('')}</g>`;
  }
  // The towns whose land is known: one only heard of is a name and no more (CountryNames).
  private towns(): Mark[] {
    return this.drawn.marks.filter(m => m.town && m.state !== 'heard' && this.known.has(this.cell(m)));
  }
  private cover(cell: number): string { return HexLand.covers[this.land.cover[cell] ?? '.'] ?? 'meadow'; }
  private cell(m: Pt): number {
    const row = Math.round((m.y - HexLand.R) / (HexLand.R * 1.5));
    return row * this.land.width + Math.round((m.x - HexLand.W / 2 - (row % 2) * HexLand.W / 2) / HexLand.W);
  }
  private static corner(c: Pt, k: number, r: number): Pt {
    const a = Math.PI / 180 * (60 * k - 30);
    return { x: c.x + r * Math.cos(a), y: c.y + r * Math.sin(a) };
  }
  private hex(c: Pt, r: number): string {
    return `M${[0, 1, 2, 3, 4, 5].map(k => CountryLand.corner(c, k, r)).map(p => `${CountryLand.n(p.x)} ${CountryLand.n(p.y)}`).join('L')}Z`;
  }
  // The land across each side of a hex that is known, or nothing said of it.
  private across(t: Tile, side: number): string | undefined {
    const W = this.land.width, x = t.i % W, y = Math.floor(t.i / W), [ex, ey, ox, oy] = CountryLand.sides[side]!;
    const nx = x + (y % 2 ? ox! : ex!), ny = y + (y % 2 ? oy! : ey!), i = ny * W + nx;
    return nx >= 0 && ny >= 0 && nx < W && ny < this.land.height && this.known.has(i)
      ? this.cover(i) : undefined;
  }
  private side(t: Tile): string {
    const low = [1, 2].filter(s => this.across(t, s) === undefined);
    return low.map(s => {
      const [a, b] = [s, s + 1].map(k => CountryLand.corner(t, k, 30)) as [Pt, Pt], wet = CountryLand.wet.has(t.cover);
      return `<path d="M${CountryLand.n(a.x)} ${CountryLand.n(a.y)}L${CountryLand.n(b.x)} ${CountryLand.n(b.y)}v10L${CountryLand.n(a.x)} ${CountryLand.n(a.y + 10)}Z" fill="${
        wet ? ['#1d3242', '#16283a'][s - 1] : ['#3b2e21', '#4d3c2b'][s - 1]}"/>`;
    }).join('') || `<path d="${this.hex(t, 30)}"/>`;
  }
  private top(t: Tile): string {
    const lie = HexLand.hash(t.i, 11), wet = CountryLand.wet.has(t.cover);
    const [low, high] = wet ? ['#173449', '#21485f'] : BoardTones.of(this.region.terrain, this.land.cover[t.i] ?? '.');
    const tone = CountryLand.mix(low, high, .25 + lie * .4), d = this.hex(t, 30.3);
    return `<path d="${d}" fill="${tone}"/><path d="${d}" fill="url(#${wet ? 'deep' : 'slope'})"/>`;
  }
  // The sand where the water meets the land, and the line of the surf inside it; and between two lands, the change.
  private shore(t: Tile): string {
    const wet = CountryLand.wet.has(t.cover);
    return [0, 1, 2, 3, 4, 5].flatMap(s => {
      const next = this.across(t, s);
      if (next === undefined || CountryLand.wet.has(next) === wet || !wet) { return []; }
      const line = [30, 27.2, 24].map(r => {
        const [a, b] = [s, s + 1].map(k => CountryLand.corner(t, k, r)) as [Pt, Pt];
        return `M${CountryLand.n(a.x)} ${CountryLand.n(a.y)}L${CountryLand.n(b.x)} ${CountryLand.n(b.y)}`;
      });
      return [`<path d="${line[0]}" stroke="#9a8a62" stroke-width="3.4"/><path d="${line[1]}" stroke="#7fa3ad" stroke-opacity=".5"/>`
        + `<path d="${line[2]}" stroke="#7fa3ad" stroke-opacity=".2"/>`];
    }).join('');
  }
  // A river's points set a little off the middles of its hexes, the same for each, so that it winds and a road beside
  // it is not laid along it.
  private wander(p: Pt, i: number, run: readonly Pt[]): Pt {
    if (i === 0 || i === run.length - 1) { return p; }
    return { x: p.x + (HexLand.hash(p.x, 21) - .5) * 17, y: p.y + (HexLand.hash(p.y, p.x) - .2) * 13 };
  }
  private static line(runs: readonly Pt[][], stroke: string, width: number, seen = 1): string {
    return runs.length ? `<path d="${runs.map(r => HexLand.curve(r)).join('')}" stroke="${stroke}" stroke-width="${width}"${
      seen < 1 ? ` stroke-opacity="${seen}"` : ''}/>` : '';
  }
  private ways(): string {
    return `<g fill="none" stroke-linecap="round" stroke-linejoin="round">${CountryLand.line(this.rivers, '#2c2a1e', 8.4)}${
      CountryLand.line(this.rivers, '#2f6078', 5.2)}${CountryLand.line(this.rivers, '#7fb0c0', 1.1, .45)}${
      CountryLand.line(this.roads, '#2a2116', 5.6, .75)}${CountryLand.line(this.roads, '#c2a877', 2.7)}</g>`;
  }
  private static along(run: readonly Pt[]): Pt[] {
    return run.slice(1).flatMap((b, i) => [0, .2, .4, .6, .8, 1].map(k => ({ x: run[i]!.x + (b.x - run[i]!.x) * k,
      y: run[i]!.y + (b.y - run[i]!.y) * k })));
  }
  // What stands on a hex: set about it by turns and by chance, always the same for the same hex, and clear of its ways.
  private grown(t: Tile): Grown[] {
    const [count, size, usual] = CountryLand.growth[t.cover] ?? CountryLand.growth.meadow!;
    const { terrain = '' } = this.region;
    const ids = CountryLand.elsewhere[terrain]?.[t.cover] ?? usual, one = count === 1;
    return Array.from({ length: count }, (_, k): Grown => {
      const turn = k * 2.399 + HexLand.hash(t.i, 3) * 6, far = one ? 0 : Math.sqrt((k + .5) / count) * 23;
      return { id: ids[k % ids.length]!, x: t.x + Math.cos(turn) * far,
        y: t.y + Math.sin(turn) * far * .92 + (one ? 9 : 3), s: size * (.8 + HexLand.hash(t.i, k + 40) * .45) };
    }).filter(g => this.clear.every(([p, r]) => Math.hypot(p.x - g.x, p.y - g.y + 2) > r));
  }
  private static use(g: Grown): string {
    return `<use href="#${g.id}" transform="translate(${CountryLand.n(g.x)} ${CountryLand.n(g.y)}) scale(${g.s.toFixed(2)})"/>`;
  }
  // A town: its roofs close about a tower, more of them where more roads meet, as the board has it.
  private town(t: Mark): string {
    const cell = this.cell(t), roads = Object.values(this.land.roads).filter(r => r.includes(cell)).length;
    const n = Math.min(12, 6 + roads), houses = Array.from({ length: n }, (_, i): Grown => {
      const turn = i * 2.399 + HexLand.hash(cell, 1) * 6, far = 9 + Math.sqrt((i + .4) / n) * 13;
      return { id: `house${i % 3}`, x: t.x + Math.cos(turn) * far, y: t.y + 3 + Math.sin(turn) * far * .8,
        s: 1.25 + HexLand.hash(cell, i + 9) * .4 };
    });
    const all = [...houses, { id: 'church', x: t.x, y: t.y + 6, s: 1.35 }].sort((a, b) => a.y - b.y);
    return `<circle cx="${CountryLand.n(t.x)}" cy="${CountryLand.n(t.y)}" r="40" fill="url(#lamps)"/>${all.map(h => CountryLand.use(h)).join('')}`;
  }
  static mix(a: string, b: string, k: number): string {
    const [p, q] = [a, b].map(c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16))) as [number[], number[]];
    return `#${p.map((v, i) => Math.round(v + (q[i]! - v) * k).toString(16).padStart(2, '0')).join('')}`;
  }
  // What the land is drawn with, each thing standing on its own foot at 0,0 and lit from the north-west.
  static readonly kit = `<defs>
<pattern id="unknown" width="${CountryLand.n(HexLand.W)}" height="90" patternUnits="userSpaceOnUse"><path d="M0 45V15L${CountryLand.n(HexLand.W / 2)} 0 ${CountryLand.n(HexLand.W)} 15V45L${
    CountryLand.n(HexLand.W / 2)} 60 0 45M${CountryLand.n(HexLand.W / 2)} 60V90" fill="none" stroke="#1b1f25" stroke-width=".9"/></pattern>
<filter id="lit" x="-10%" y="-10%" width="120%" height="125%"><feDropShadow dx="0" dy="7" stdDeviation="9" flood-color="#000" flood-opacity=".8"/></filter>
<linearGradient id="slope" x1="0" y1="0" x2=".6" y2="1"><stop offset="0" stop-color="#ffe9bd" stop-opacity=".17"/><stop offset=".5" stop-color="#ffe9bd" stop-opacity="0"/><stop offset="1" stop-color="#05070a" stop-opacity=".3"/></linearGradient>
<linearGradient id="deep" x1="0" y1="0" x2=".3" y2="1"><stop offset="0" stop-color="#9cc3cf" stop-opacity=".1"/><stop offset="1" stop-color="#05121d" stop-opacity=".25"/></linearGradient>
<radialGradient id="lamps"><stop offset="0" stop-color="#ffc46a" stop-opacity=".5"/><stop offset=".5" stop-color="#ffa64d" stop-opacity=".17"/><stop offset="1" stop-color="#ffa64d" stop-opacity="0"/></radialGradient>
<g id="tree"><ellipse cx="1.6" cy=".4" rx="5" ry="1.9" fill="#05080a" opacity=".45"/><path d="M-.7 0h1.4v-4h-1.4z" fill="#3a2b1c"/><circle cy="-6" r="4.7" fill="#2b4527"/><circle cx="-1.1" cy="-7.2" r="3.4" fill="#46663d"/><circle cx="-1.9" cy="-8.2" r="1.7" fill="#6a8750"/></g>
<g id="tree2"><ellipse cx="1.6" cy=".4" rx="5" ry="1.9" fill="#05080a" opacity=".45"/><path d="M-.7 0h1.4v-4h-1.4z" fill="#3a2b1c"/><circle cx="1.7" cy="-5" r="3.6" fill="#33482a"/><circle cx="-1.6" cy="-5.6" r="3.9" fill="#4d5f33"/><circle cx="-2.2" cy="-6.9" r="2.2" fill="#7a8147"/></g>
<g id="fir"><ellipse cx="1.4" cy=".4" rx="4" ry="1.5" fill="#05080a" opacity=".45"/><path d="M0-14 4.2-1h-8.4z" fill="#22392a"/><path d="M0-14v13h-4.2z" fill="#3a5a40"/></g>
<g id="snowfir"><ellipse cx="1.4" cy=".4" rx="4" ry="1.5" fill="#05080a" opacity=".4"/><path d="M0-14 4.2-1h-8.4z" fill="#2c4238"/><path d="M0-14v13h-4.2z" fill="#5a6d66"/><path d="M0-14 1.6-9.2-2-8z" fill="#dde5e8"/></g>
<g id="palm" fill="none" stroke="#667a36" stroke-width="1.5" stroke-linecap="round"><path d="M0 0Q1.5-5 .6-9" stroke="#5b452c"/><path d="M.6-9q-4-2.6-6 1M.6-9q4-2.6 6 1M.6-9q-2.6-4-5-3.4M.6-9q2.6-4 5-3.4"/></g>
<g id="grass" stroke="#a3a567" stroke-opacity=".55" stroke-width=".9" fill="none" stroke-linecap="round"><path d="M-2.4 0q-.4-2.4-1.6-3.4M0 0v-4M2.2 0q.4-2.2 1.5-3.2"/></g>
<g id="heather"><ellipse cx=".8" cy=".2" rx="4" ry="1.4" fill="#05080a" opacity=".3"/><circle cx="-1.7" cy="-1.2" r="2" fill="#6b5442"/><circle cx="1.3" cy="-1.5" r="2.4" fill="#77566a"/><circle cx=".7" cy="-2.2" r="1.1" fill="#9a7689"/></g>
<g id="reed" stroke="#9a8c55" stroke-width="1" fill="none" stroke-linecap="round"><path d="M-2.2 0q-.2-4-1.3-6.4M0 0v-8M2 0q.3-4 1.5-5.8"/><path d="M0-8v2.4M-3.5-6.4l.4 1.6" stroke="#6b4a2c" stroke-width="1.8"/></g>
<g id="pool"><ellipse rx="6.4" ry="2.7" fill="#1f3a48"/><path d="M-3.8-.6q2-1 4.6-.6" stroke="#7fa3ad" stroke-opacity=".6" stroke-width=".7" fill="none"/></g>
<g id="wave" stroke="#8db4c0" stroke-opacity=".38" stroke-width="1" fill="none" stroke-linecap="round"><path d="M-7 0q1.8-2 3.5 0t3.5 0 3.5 0 3.5 0"/></g>
<g id="rock"><ellipse cx="1" cy=".3" rx="3.6" ry="1.2" fill="#05080a" opacity=".4"/><path d="M-3 0l1-3 2.4-1 2.6 1.8.6 2.2z" fill="#77736b"/><path d="M-3 0l1-3 2.4-1-.6 4z" fill="#a19c90"/></g>
<g id="hill"><ellipse cx="2" cy=".6" rx="15" ry="3.4" fill="#05080a" opacity=".4"/><path d="M-14 0Q-6-14 0-14T14 0z" fill="#5a4f45"/><path d="M-14 0Q-6-14 0-14-3-6-1 0z" fill="#8a7d63"/><path d="M4-10q1 5 0 10M8-6q1 3 .6 6" stroke="#3d352f" stroke-width=".9" fill="none"/></g>
<g id="snowhill"><ellipse cx="2" cy=".6" rx="15" ry="3.4" fill="#05080a" opacity=".4"/><path d="M-14 0Q-6-14 0-14T14 0z" fill="#8f99a3"/><path d="M-14 0Q-6-14 0-14-3-6-1 0z" fill="#dfe5e9"/></g>
<g id="dune"><path d="M-9 0Q-2-6 2-6T10 0z" fill="#a37b45"/><path d="M-9 0Q-2-6 2-6-1-2 2 0z" fill="#e0c089"/></g>
<g id="mesa"><ellipse cx="3" cy=".6" rx="16" ry="3.6" fill="#05080a" opacity=".4"/><path d="M-13 0l3-15h18l5 15z" fill="#7d4c33"/><path d="M-13 0l3-15H0l-2 15z" fill="#b97b52"/><path d="M-10-15h18l-3-2.6H-7z" fill="#d29a6c"/></g>
<g id="peak"><ellipse cx="4" cy=".8" rx="21" ry="4.4" fill="#05080a" opacity=".45"/><path d="M-19 0-6-20-1-16 5-30 20 0z" fill="#4b4845"/><path d="M-19 0-6-20-3-9-6 0zM-1-16 5-30 6-14 1 0-4 0z" fill="#8a857a"/><path d="M5-30 9.6-20.6 6.6-22.4 4.8-18.6 2.4-21.8.6-19.7zM-6-20-3.6-18-6-15.4-8.8-16z" fill="#e3e8ea"/></g>
${['#8a4a33,#6b3a2c', '#7d3f2e,#5b3126', '#75614c,#54463a'].map((c, i) => {
    const [lit, dark] = c.split(',');
    return `<g id="house${i}"><ellipse cx="1.4" cy=".2" rx="5" ry="1.5" fill="#05080a" opacity=".45"/><path d="M-4-3.4h8V0h-8z" fill="#a89a82"/><path d="M-4.8-3.2-3-6.6h6L4.8-3.2z" fill="${dark}"/><path d="M-4.8-3.2-3-6.6h3.4v3.4z" fill="${lit}"/><path d="M-2.4-2.4h1.6v1.4h-1.6zM1.4-2.4H3v1.4H1.4z" fill="#ffc46a"/></g>`;
  }).join('')}
<g id="church"><ellipse cx="2" cy=".2" rx="6" ry="1.8" fill="#05080a" opacity=".5"/><path d="M-3-13h6V0h-6z" fill="#8f8878"/><path d="M-3-13h2.6V0H-3z" fill="#bdb49f"/><path d="M-3.8-12.8 0-20.6 3.8-12.8z" fill="#5b3126"/><path d="M-3.8-12.8 0-20.6v7.8z" fill="#8a4a33"/><path d="M-.8-9.6H.8v2.6H-.8z" fill="#ffc46a"/></g>
</defs>`;
}
