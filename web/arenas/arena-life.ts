import type { ArenaPage } from './arena-page';
import type { Along, Arena, Somebody, Something, Way } from './arena-types';
import type { Act } from './arena-uses';

// What is told of a life to the page that it is walked on (Explored, by WalkedReader): the arena that the place is
// drawn as; who is there, and the way out of it that each row goes by; and whether something lies over the floor. Each
// row is told by its id alone, and is pressed by that.
// ashore: the stand that whoever plays comes on to it at first. place: which of the life's places they are in, by its
// name there; and of a way, to: the place it goes to, where that is of the same arena. came: what was said of the last
// thing done. along: whoever goes with them; plays: which of those is walked, and not whoever plays themselves.
export interface LifeTold { arena: string; place: string; ashore?: string; people: readonly Somebody[]; held: boolean;
  along: readonly Along[]; plays?: string; things: readonly Something[]; abroad: Readonly<Record<string, string>>;
  came: readonly string[];
  ways: readonly { way: string; row: string; label: string; to?: string }[] }

// A life walked on the arenas' page (DR-731, OR-14352). The page is laid over the storybook's own, which has the life:
// this hears what is there, shows it, and says which row was pressed, and keeps nothing else of it.
export class ArenaLife {
  // Where a way leads that no arena lies beyond.
  static readonly beyond = 'beyond';
  static asked(): boolean { return parent !== window && location.search === '?life'; }
  private page?: ArenaPage;
  private told?: LifeTold;
  // The thing that something was last done with, until what came of it is told; and the part of the arena that they are
  // in by their feet, which the life is brought to.
  private asked?: { thing: string; title: string } | undefined;
  private part?: string | undefined;
  // The way they last left by, which they come in by again.
  private left?: string | undefined;
  constructor(private readonly arenas: readonly Arena[], private readonly begins: (first: string) => ArenaPage) {
    for (const a of arenas) { Object.assign(a, { spawns: a.spawns?.map(w => ArenaLife.open(w)) }); }
    window.addEventListener('message', ({ source, data }: MessageEvent<{ kyrie?: string; told?: LifeTold }>) => {
      if (source === parent && data.kyrie === 'life' && data.told) { this.hears(data.told); }
    });
    window.addEventListener('keydown', e => {
      const n = Number(/^Digit([1-9])$/.exec(e.code)?.[1]);
      if (n && !e.repeat) { parent.postMessage({ kyrie: 'life-plays', who: n - 1 }, '*'); }
    });
    parent.postMessage({ kyrie: 'life-ready' }, '*');
  }
  // A way with nothing beyond it here is walked out by all the same: the ground behind whoever comes in by it.
  private static open(way: Way): Way {
    const { id, at: [x, y], facing, to, shut } = way;
    if (to || shut) { return way; }
    const through = ([[x - 1.9, y - 1.5, 1.4, 3], [x - 1.5, y - 1.9, 3, 1.4], [x + 0.5, y - 1.5, 1.4, 3],
      [x - 1.5, y + 0.5, 3, 1.4]] as const)[facing]!;
    return { ...way, through, to: { arena: this.beyond, way: id } };
  }
  // All the storeys of the building that the place is drawn as are that place.
  private static storeys({ kind, storeyed }: Arena): readonly string[] {
    return [kind, ...storeyed?.all.map(s => s.arena) ?? []];
  }
  private hears(told: LifeTold): void {
    const { arenas, told: was } = this, arena = arenas.find(a => a.kind === told.arena);
    if (!arena) { return; }
    this.told = told;
    for (const kind of ArenaLife.storeys(arena)) {
      const a = arenas.find(one => one.kind === kind);
      if (!a) { continue; }
      const { people, along, plays, things, abroad } = told;
      Object.assign(a, { people, along, plays, things, abroad });
      for (const w of a.spawns ?? []) {
        const row = ArenaLife.out(told, w.id);
        if (w.to?.arena === ArenaLife.beyond) { w.told = { title: row?.label ?? 'Nobody goes by here now' }; }
      }
    }
    const at = arena.stands?.find(s => s.id === told.ashore)?.at;
    if (at && !this.page) { arena.start = { at }; }
    this.page ??= this.begins(told.arena);
    this.page.holds(told.held);
    if (told.held) { return; }
    this.says(told);
    const { left: way } = this, by = way && arenas.find(a => ArenaLife.storeys(arena).includes(a.kind)
      && a.spawns?.some(w => w.id === way));
    this.left = undefined;
    if (way && by) { void this.page.comes({ arena: by.kind, way }); }
    else if (was && was.arena !== told.arena) { void this.page.show(arena); }
    this.steps();
  }
  // The row that a way at the arena's edge goes by: the one of its name; or, from a part that it is the end of, the one
  // that leaves the arena, for the way of its name there goes back in.
  private static out({ ways }: LifeTold, id: string): LifeTold['ways'][number] | undefined {
    return ways.find(w => w.way === id && w.to === undefined) ?? (ways.some(w => w.way === id)
      ? ways.find(w => w.to === undefined) : undefined);
  }
  private says({ came }: LifeTold): void {
    const { asked } = this;
    this.asked = undefined;
    if (asked && came.length) { this.page!.reads(asked.thing, { title: asked.title, says: came }); }
  }
  // The life is brought to the part that they have walked into, by its own way there: or, where there is none from
  // where it is, to what all the parts are of, and on from that. They walk on meanwhile.
  private steps(): void {
    const { told, arenas } = this, parts = arenas.find(a => a.kind === told?.arena)?.parts;
    if (!told || told.held || !parts) { return; }
    const { place, ways } = told, all = new Set(parts.map(p => p.id));
    if (this.part === undefined ? !all.has(place) : place === this.part) { return; }
    const way = ways.find(w => this.part !== undefined && w.to === this.part)
      ?? ways.find(w => w.to !== undefined && !all.has(w.to));
    if (way) { this.presses(told, way.row); }
  }
  // Nothing is done twice, and nobody goes on, until what came of it is told.
  private presses(told: LifeTold, row: string): void {
    this.told = { ...told, held: true };
    parent.postMessage({ kyrie: 'life-press', row }, '*');
  }
  // Whether an act is the life's, which is then asked for it.
  does(act: Act): boolean {
    const { told } = this, out = act.does === 'through' && act.to.arena === ArenaLife.beyond ? act.to.way : undefined;
    if (act.does === 'within') { this.part = act.part; this.steps(); return true; }
    const row = act.does === 'speaks' ? act.row
      : told && out !== undefined ? ArenaLife.out(told, out)?.row : undefined;
    if (row === undefined || !told || told.held) { return act.does === 'speaks' || out !== undefined; }
    this.left = out;
    this.asked = act.does === 'speaks' ? act.of : undefined;
    this.page?.holds(true);
    // And the floor as it is seen now, for a page that has it behind what is said (ZxFloor).
    this.page?.pictured(still => { parent.postMessage({ kyrie: 'life-still', still }, '*'); });
    this.presses(told, row);
    return true;
  }
}
