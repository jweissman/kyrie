import { Pressable } from './pressable';
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import type { HexDrawn, HexPlace, RegionChart } from '../../src/presentation/screen-types';
import type { BoardApi, BoardLand, BoardModule, Courses, Dress, Point } from './board/board-types';
import { HexLand } from './hex-land';
import { BoardModel } from './board/board-model';
import { HexSteps } from './board/hex-steps';
import { PageFrame } from './page-frame';

type Land = NonNullable<RegionChart['land']>;
// A board kept in an element of the page (BoardField.useKept): the land it draws, and of it what only a new board can
// draw (same); what is chosen on it and where the company is bound; what a touch on it, or the pointer over it, tells.
interface Kept {
  land: BoardLand; same: string; at: { chosen?: string; bound?: string; courses?: Courses };
  choose: (id: string, keyed?: boolean) => void; point?: (id?: string) => void;
}

// The map's board, when the browser can draw it (Mission 18, the owner's addendum): the country as a table of hex
// tiles in three dimensions. Its script is the page's own (board.js, beside the reader), fetched only when the map is
// first opened, so that nothing of it is paid for before. It is the only map (the owner, 4 November: a flat drawing had
// stood in for it once its drawing was lost, opened from a place): a drawing lost is made again, and a browser that
// cannot draw it at all is told so, not shown another map.
export class BoardField {
  private static loading?: Promise<BoardModule | undefined>;
  private static drawable?: boolean;
  // Whether the browser can draw the board, the drawing made to ask let go at once: asked until it can (a refusal may
  // be for the moment only, too many drawings open, say), and once it can, not asked again.
  static able(): boolean {
    if (typeof document === 'undefined') { return false; }
    BoardField.drawable ||= BoardField.probe();
    return BoardField.drawable;
  }
  private static probe(): boolean {
    try {
      const gl = document.createElement('canvas').getContext('webgl2');
      gl?.getExtension('WEBGL_lose_context')?.loseContext();
      return !!gl;
    } catch { return false; }
  }
  static load(): Promise<BoardModule | undefined> {
    BoardField.loading ??= new Promise(resolve => {
      const g = globalThis as { KyrieBoard?: BoardModule }, s = document.createElement('script');
      if (g.KyrieBoard) { resolve(g.KyrieBoard); return; }
      s.src = 'board.js'; s.async = true;
      s.addEventListener('load', () => resolve(g.KyrieBoard));
      // Not fetched (the connection dropped, say): no board this time, and the board asked for again the next.
      s.addEventListener('error', () => { s.remove(); BoardField.loading = undefined; resolve(undefined); });
      document.head.appendChild(s);
    });
    return BoardField.loading;
  }
  // What the board is given of the region's land: its hexes, rivers and roads, what is known, where you are, and each
  // town and place known of with the sign of its kind and how much is known of it; and the
  // protagonist's face, for your mark.
  // dress: what each is to the company (see PlaceFacets), its colour and a companion's icon on its label.
  static land(region: RegionChart, face?: string, dress: Dress = {}): BoardLand {
    const land = region.land!, W = land.width;
    const towns = region.areas.filter(a => a.kind === 'settlement').map(a => ({ id: a.id, name: a.name,
      cell: a.y * W + a.x, kind: 'town', visited: a.visited, town: true, state: HexLand.town(land, a), ...dress[a.id] }));
    const marks = land.marks.filter(m => HexLand.alone(region, m.id)).map(m => ({ id: m.id, name: m.name,
      cell: m.cell, visited: m.visited, kind: BoardField.kind(m), state: m.state, ...m.form ? { form: m.form } : {},
      ...dress[m.id] }));
    return { key: land.cover, width: W, height: land.height, cover: land.cover, rivers: land.rivers, roads: land.roads,
      known: land.known, here: land.here, marks: [...towns, ...marks], face,
      ...region.terrain ? { terrain: region.terrain } : {} };
  }
  // The same land framed on one hex of it (DR-313: the hex's view is the world map zoomed in), its places the hex's own
  // (HexView), each at its point of it, by the world's word for what it is, else by its kind; what is known of the
  // country about it as the world map has it. Its open country goes by the hex's own name, said once, under it.
  static near(region: RegionChart, hex: HexDrawn, face?: string): BoardLand {
    const land = BoardField.land(region, face), cell = hex.cell;
    const about = HexSteps.about([land.width, land.height], cell, HexSteps.NEAR);
    const points = Object.fromEntries(hex.places.map(p => [p.id, [p.x - 0.5, p.y - 0.5] as Point]));
    return { ...land, key: `${land.key}#${cell}`, here: cell,
      known: [...new Set([cell, ...land.known])].filter(c => about.has(c)),
      marks: hex.places.filter(p => p.name !== hex.name).map(p => ({ id: p.id, name: p.name, cell, at: points[p.id]!,
        visited: !!p.been, state: p.been ? 'visited' : 'seen', kind: BoardField.signed(p),
        ...p.kind === 'town' ? { town: true } : {} })),
      near: { cell, points, ...hex.places.flatMap(p => p.here ? [{ here: p.id }] : [])[0],
        ways: hex.ways.map(w => [points[w.from]!, points[w.to]!]) } };
  }
  private static readonly signs: Record<HexPlace['kind'], string> = { town: 'town', open: 'place', site: 'ruin',
    deep: 'cave', way: 'way', edge: 'way' };
  private static signed(p: HexPlace): string {
    return p.kind === 'town' || !p.sign ? BoardField.signs[p.kind] : p.sign === 'gate' ? 'way' : p.sign;
  }
  // Boards replaced, put away and taken off the page.
  private static release(boards: { api: BoardApi; el: HTMLElement }[]): void {
    for (const b of boards) { b.api.dispose(); b.el.remove(); }
  }
  // A place's kind, by its sign on the flat map; the gate of a province, as a way into wild country, a cairn.
  static kind(m: Land['marks'][number]): string {
    const sign = HexLand.sign(m);
    return sign === 'gate' ? 'way' : sign;
  }
  // The land as the board is given it, and that land told whole as text: a new frame that leaves the land as it was
  // (anything done with the map open, short of a journey) leaves the board as it is, its view where the player had it.
  // The board last made, and the land it is given now: for automation to read back what it draws (kyrieMono.board).
  static last?: { api: BoardApi; land: () => BoardLand };
  static async readback() {
    const b = BoardField.last;
    if (!b) { return undefined; }
    await b.api.busy;
    return { drawn: b.api.drawing(), wanted: BoardModel.drawn(b.land()) };
  }
  static now() { return BoardField.last?.api.now(); }
  // The land as the board is given it, and what only a new board can draw of it (BoardModel's shape): a journey that
  // changes what is known, where you are and how each place is known updates the board in place (OR-91's rest).
  static drawn(region: RegionChart, face?: string, dress?: Dress): [BoardLand, string] {
    const land = BoardField.land(region, face, dress);
    return [land, BoardModel.of(land).shape];
  }
  // Where the company is bound, as the maps know it (the board and the flat map have the same places): a town or a
  // place on the land by itself; a stretch of open country, or an area of the land that is neither, by its hex; a
  // place within a town (an inn, a hall) by its town.
  static whither(region: RegionChart, id?: string): string | undefined {
    const land = region.land;
    if (!id || !land) { return undefined; }
    // A stretch of open country by the cell the land says a journey to it goes to (see LandModel.goes).
    const tract = Object.entries(land.goes ?? {}).find(([, goes]) => goes === id && land.tracts)?.[0];
    if (tract !== undefined) { return `hex:${tract}`; }
    const area = region.within[id] ?? id, a = region.areas.find(x => x.id === area);
    const marked = [id, area].find(x => land.marks.some(m => m.id === x && HexLand.alone(region, x))
      || region.areas.some(t => t.id === x && t.kind === 'settlement'));
    return marked ?? (a ? `hex:${a.y * land.width + a.x}` : undefined);
  }
  // The board kept in an element of the page, whatever is drawn round it: made of the land once its script is come,
  // updated in place as the land changes, made again where only a new one can draw it, and put away with the element.
  // The world map's page keeps its own so, and the party's aside the hex's (HexGlance).
  static useKept({ land, same, at, choose, point }: Kept) {
    const host = useRef<HTMLDivElement>(null), board = useRef<BoardApi | undefined>(undefined), pick = useRef(choose);
    // The board as it stood before the land changed under it, kept drawn until the new one is (it had gone black for
    // half a second at a journey's end: M19-58), each in a layer of its own.
    const layer = useRef<HTMLElement | undefined>(undefined), old = useRef<{ api: BoardApi; el: HTMLElement }[]>([]);
    const over = useRef(point); over.current = point;
    // Each failure (a drawing lost, the script not fetched) makes the board again, a moment later; only a browser with
    // no drawing at all is given up on.
    const [tries, retry] = useState(0), [ready, readied] = useState(false), able = BoardField.able();
    const fail = useCallback(() => { setTimeout(() => retry(n => n + 1), 400); }, []);
    const now = useRef({ land, ...at });
    pick.current = choose; now.current = { land, ...at };
    useEffect(() => {
      if (!able) { return; }
      let live = true;
      // Made only once the map has been drawn opening (after the next frame), so that the press that opened it is
      // answered at once, and the making is not done in the moment of that press.
      void BoardField.load().then(m => requestAnimationFrame(() => setTimeout(() => {
        if (!live || !host.current) { return; }
        if (!m) { fail(); return; }
        try {
          const still = matchMedia('(prefers-reduced-motion: reduce)').matches, as = now.current;
          const el = layer.current = host.current.appendChild(document.createElement('div'));
          el.className = 'board-layer';
          board.current = m.mount(el, as.land, { choose: (id, keyed) => pick.current(id, keyed),
            lost: () => fail(), point: id => over.current?.(id) }, still);
          // A board made again (the land changed under it) shows at once what is chosen and where you are bound,
          // and the one it replaces is let go.
          board.current.show(as.chosen, as.bound, as.courses); readied(true);
          if (!as.land.near) { BoardField.last = { api: board.current, land: () => now.current.land }; }
          BoardField.release(old.current.splice(0));
        } catch (e) {
          // Made again, and why told where it can be read (a land the board could not be made of).
          console.error(e); fail();
        }
      })));
      return () => {
        live = false;
        if (board.current && layer.current) { old.current.push({ api: board.current, el: layer.current }); }
        board.current = undefined; layer.current = undefined; readied(false);
      };
    }, [same, able, tries]);
    // Put away as the map closes, before it is taken off the page, while the page can still be told (see
    // BoardCamera.dispose).
    useLayoutEffect(() => () => {
      if (BoardField.last?.api === board.current) { BoardField.last = undefined; }
      board.current?.dispose(); board.current = undefined; BoardField.release(old.current.splice(0));
    }, []);
    // The land changed in what the board can draw in place: drawn so, else a new board made.
    const whole = JSON.stringify(land);
    useEffect(() => { if (board.current && !board.current.update(land)) { retry(n => n + 1); } }, [whole]);
    const laid = JSON.stringify(at.courses ?? {});
    useEffect(() => { board.current?.show(at.chosen, at.bound, at.courses); }, [at.chosen, at.bound, ready, laid]);
    return { host, board, ready, able };
  }
  // The board, given where the company is bound as the maps know it (see whither), and the way a journey went, that
  // your mark walk it, and the page be told when it has.
  static View({ region, chosen, choose, bound, face, walking, learned, walked, point, courses, dress }: {
    region: RegionChart; chosen?: string; choose: (id: string, keyed?: boolean) => void; bound?: string; face?: string;
    walking?: number[]; learned?: number[];
    walked?: () => void; point?: (id?: string) => void; courses?: Courses; dress?: Dress }) {
    const dressed = JSON.stringify(dress ?? {});
    const [land, same] = useMemo(() => BoardField.drawn(region, face, dress), [region, face, dressed]);
    const { host, board, ready, able } = BoardField.useKept({ land, same, choose, point,
      at: { chosen, bound, courses } });
    const done = useRef(walked); done.current = walked;
    useEffect(() => {
      if (!walking || able && !ready) { return; }
      const ms = board.current?.walk(walking, learned) ?? 0, at = setTimeout(() => done.current?.(), ms);
      return () => { clearTimeout(at); };
    }, [walking, ready, able]);
    if (!able) {
      return <div className="field-land board" data-board="unable"><p className="none">This browser cannot draw the map
        (it needs WebGL). Go… still takes you anywhere you know the way to.</p></div>;
    }
    // How many hexes the way to what is chosen is laid over (data-way), for whoever reads the page: a preview the
    // board was never given could not be told from one drawn (OPR-03).
    return (
      <div className="field-land board" ref={host} data-board={ready ? 'ready' : 'loading'}
        data-way={courses?.chosen?.length ?? 0}>
        <div {...PageFrame.slot('rail')} className="field-tools">
          <Pressable.Own aria-label="Nearer" data-action="map-nearer" onClick={() => board.current?.zoom(0.8)}>+</Pressable.Own>
          <Pressable.Own aria-label="Further" data-action="map-further" onClick={() => board.current?.zoom(1.25)}>−</Pressable.Own>
          <Pressable.Own aria-label="Where you are" data-action="map-here" onClick={() => board.current?.home()}>◎</Pressable.Own>
        </div>
      </div>
    );
  }
}
