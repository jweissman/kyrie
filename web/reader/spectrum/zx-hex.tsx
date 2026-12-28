import { useState } from 'react';
import type { AsideHex } from '../../../src/creation/party-aside';
import type { HexDrawn, HexPlace } from '../../../src/presentation/screen-types';

type Dot = readonly [number, number];
interface Placed { place: HexPlace; at: Dot }
// The hex the company is in, in the Spectrum's aside: drawn as such a machine's map was, a pixel at a time, two of the
// page's to one of its own (ZxSprite.fine). It had been told there in words alone, nineteen lines of places' names for
// a country walked for a morning, which put the company out of the aside's own window (blind run v3-13). The land's
// edge a dotted hexagon, the ways the company knows between its places, and at each place a sign of its kind: bright
// where it has been, dim where it has not. Where it stands is drawn in inverse, and a pennant stands over where its
// aim goes. What those two are is said under it, or the name of a place touched or under the hand; the whole of it in
// the engine's line for a reader of the page (PartyAside.known). An instrument and no lens (DR-409): nothing on it goes
// anywhere, and none of it has a colour (DR-031).
export class ZxHex {
  // Its size in its own pixels, and how many of them a hex is across.
  static readonly size = { w: 156, h: 98, across: 82 } as const;
  static readonly pixel = 2;
  // A place's sign: seven pixels square, but the open country's, a point of it. A side's points out of the hex, whichever
  // side it is (turned), this one east.
  private static readonly signs: Record<HexPlace['kind'], readonly string[]> = {
    town: ['...#...', '..###..', '.#####.', '#######', '.##.##.', '.##.##.', '.##.##.'],
    site: ['#..#..#', '#######', '.#####.', '.##.##.', '.##.##.', '.##.##.', '#######'],
    deep: ['..###..', '.#####.', '##...##', '#.....#', '#.....#', '#.....#', '#.....#'],
    way: ['...#...', '..#.#..', '.#...#.', '#..#..#', '.#...#.', '..#.#..', '...#...'],
    edge: ['..#....', '...#...', '....#..', '.....#.', '....#..', '...#...', '..#....'],
    open: ['.......', '.......', '..###..', '..###..', '..###..', '.......', '.......'],
  };
  private static readonly pennant = ['#....', '####.', '#####', '####.', '#....', '#....', '#....', '#....'];
  static View({ hex, words }: { hex: AsideHex; words: (s: string) => string }) {
    const [looked, look] = useState<string>(), { w, h } = ZxHex.size, placed = ZxHex.placed(hex.drawn.places);
    const lit = placed.find(p => p.place.id === looked), path = ZxHex.path.bind(ZxHex);
    return <>
      <svg className="zx-hex" viewBox={`0 0 ${w} ${h}`} width={w * ZxHex.pixel} height={h * ZxHex.pixel} role="img"
        aria-label={hex.said} shapeRendering="crispEdges" onMouseLeave={() => look(undefined)}>
        <path className="edge" d={path(ZxHex.edge())} />
        <path className="ways" d={path(ZxHex.ways(hex.drawn, placed))} />
        {placed.map(p => <ZxHex.Sign key={p.place.id} p={p} lit={p === lit} look={look} />)}
        <ZxHex.Pennant at={ZxHex.flown(placed)} />
      </svg>
      <p className="zx-hex-said">{lit ? words(lit.place.name)
        : ZxHex.said(hex.drawn).map(line => <span key={line}>{words(line)}</span>)}</p>
    </>;
  }
  // Under it, unless a place is asked after: where the company is, and where its aim goes, if that is elsewhere.
  static said(hex: HexDrawn): string[] {
    const here = hex.places.find(p => p.here), aim = hex.places.find(p => p.aim && !p.here);
    return [...here ? [`Here: ${here.name}`] : [], ...aim ? [`Your aim: ${aim.name}`] : []];
  }
  private static Sign({ p: { place, at: [x, y] }, lit, look }: { p: Placed; lit: boolean;
    look: (id: string) => void }) {
    const left = x - 3, top = y - 3, own = () => look(place.id);
    return <g className={`sign ${place.kind}`} data-place={place.id} data-here={place.here} data-been={place.been}
      data-lit={lit || undefined} onMouseEnter={own} onPointerDown={own}>
      <rect className="ground" x={left - 1} y={top - 1} width={9} height={9} />
      <path d={ZxHex.path(ZxHex.dots(ZxHex.sign(place), [left, top]))} />
      <rect className="reach" x={x - 6} y={y - 6} width={13} height={13} />
    </g>;
  }
  // The pennant over where the aim goes, drawn after every sign, or one beside it hides its staff (OR-12890).
  private static Pennant({ at }: { at?: Dot }) {
    return at ? <g pointerEvents="none"><rect className="ground" x={at[0]} y={at[1]} width={7} height={9} />
      <path className="pennant" d={ZxHex.path(ZxHex.dots(ZxHex.pennant, [at[0] + 1, at[1] + 1]))} /></g> : null;
  }
  // Its corner: above the sign and to its right, or to its left where another sign is in the way there and none here.
  static flown(placed: readonly Placed[]): Dot | undefined {
    const aim = placed.find(p => p.place.aim && !p.place.here), [x, y] = aim?.at ?? [0, 0];
    const sides: Dot[] = [[x + 3, y - 12], [x - 9, y - 12]];
    return aim && (sides.find(([a, b]) => placed.every(p => p === aim || Math.abs(a + 3 - p.at[0]) > 7
      || Math.abs(b + 4 - p.at[1]) > 8)) ?? sides[0]);
  }
  // Each place at its own point, and one that would lie over another moved off it to the nearest clear pixel.
  static placed(places: readonly HexPlace[]): Placed[] {
    const out: Placed[] = [], { w, h, across } = ZxHex.size;
    const first = places.toSorted((a, b) => Number(!!b.here) - Number(!!a.here) || (a.id < b.id ? -1 : 1));
    for (const place of first) {
      const at: Dot = [Math.round(w / 2 + (place.x - 0.5) * across), Math.round(h / 2 + (place.y - 0.5) * across)];
      out.push({ place, at: ZxHex.clear(at, out.map(p => p.at)) });
    }
    return out;
  }
  // The nearest pixel to this one with a sign's room about it, looked for in widening squares.
  private static clear([x, y]: Dot, taken: readonly Dot[]): Dot {
    const free = ([a, b]: Dot) => taken.every(([c, d]) => Math.max(Math.abs(a - c), Math.abs(b - d)) >= 9);
    for (let r = 0; r < 40; r++) {
      const round: Dot[] = [];
      for (let i = -r; i <= r; i++) { round.push([x + i, y - r], [x + i, y + r], [x - r, y + i], [x + r, y + i]); }
      const found = round.filter(free).toSorted((a, b) => ZxHex.far(a, [x, y]) - ZxHex.far(b, [x, y]))[0];
      if (found) { return found; }
    }
    return [x, y];
  }
  private static far(a: Dot, b: Dot): number { return Math.hypot(a[0] - b[0], a[1] - b[1]); }
  // The hexagon's sides, its points up and down as the world map's are, every third pixel of them.
  private static edge(): Dot[] {
    const { w, h, across } = ZxHex.size, r = across / Math.sqrt(3);
    const corner = (i: number): Dot => [Math.round(w / 2 + r * Math.cos((i / 3 - 0.5) * Math.PI)),
      Math.round(h / 2 + r * Math.sin((i / 3 - 0.5) * Math.PI))];
    return [0, 1, 2, 3, 4, 5].flatMap(i => ZxHex.line(corner(i), corner(i + 1)).filter((_, n) => n % 3 === 0));
  }
  // The ways between them, every other pixel; one barred, one in five.
  private static ways(hex: HexDrawn, placed: readonly Placed[]): Dot[] {
    const at = new Map(placed.map(p => [p.place.id, p.at]));
    return hex.ways.flatMap(way => {
      const a = at.get(way.from), b = at.get(way.to), of = way.barred ? 5 : 2;
      return a && b ? ZxHex.line(a, b).filter((_, n) => n % of === 0) : [];
    });
  }
  // The pixels of a straight line, one for each step of its longer way.
  static line([x, y]: Dot, [a, b]: Dot): Dot[] {
    const n = Math.max(Math.abs(a - x), Math.abs(b - y), 1);
    return Array.from({ length: n + 1 }, (_, i): Dot => [Math.round(x + (a - x) * i / n), Math.round(y + (b - y) * i / n)]);
  }
  private static sign(place: HexPlace): readonly string[] {
    const sign = ZxHex.signs[place.kind], x = place.x - 0.5, y = place.y - 0.5;
    if (place.kind !== 'edge') { return sign; }
    const turned = Math.abs(y) > Math.abs(x) ? sign.map((_, j) => sign.map(row => row[j]).join('')) : sign;
    const back = Math.abs(y) > Math.abs(x) ? y < 0 : x < 0;
    return !back ? turned : Math.abs(y) > Math.abs(x) ? turned.toReversed() : turned.map(row => [...row].reverse().join(''));
  }
  private static dots(sign: readonly string[], [x, y]: Dot): Dot[] {
    return sign.flatMap((row, j) => [...row].flatMap((c, i): Dot[] => c === '#' ? [[x + i, y + j]] : []));
  }
  private static path(dots: readonly Dot[]): string { return dots.map(([x, y]) => `M${x} ${y}h1v1h-1z`).join(''); }
}
