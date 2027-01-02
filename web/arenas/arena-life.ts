import type { ArenaPage } from './arena-page';
import type { Arena, Somebody, Way } from './arena-types';
import type { Act } from './arena-uses';

// What is told of a life to the page that it is walked on (Explored, by WalkedReader): the arena that the place is
// drawn as; who is there, and the way out of it that each row goes by; and whether something lies over the floor. Each
// row is told by its id alone, and is pressed by that.
// ashore: the stand that whoever plays comes on to it at first.
export interface LifeTold { arena: string; ashore?: string; people: readonly Somebody[]; held: boolean;
  ways: readonly { way: string; row: string; label: string }[] }

// A life walked on the arenas' page (DR-731, OR-14352). The page is laid over the storybook's own, which has the life:
// this hears what is there, shows it, and says which row was pressed, and keeps nothing else of it.
export class ArenaLife {
  // Where a way leads that no arena lies beyond.
  static readonly beyond = 'beyond';
  static asked(): boolean { return parent !== window && location.search === '?life'; }
  private page?: ArenaPage;
  private told?: LifeTold;
  // The way they last left by, which they come in by again.
  private left?: string | undefined;
  constructor(private readonly arenas: readonly Arena[], private readonly begins: (first: string) => ArenaPage) {
    for (const a of arenas) { Object.assign(a, { spawns: a.spawns?.map(w => ArenaLife.open(w)) }); }
    window.addEventListener('message', ({ source, data }: MessageEvent<{ kyrie?: string; told?: LifeTold }>) => {
      if (source === parent && data.kyrie === 'life' && data.told) { this.hears(data.told); }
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
      a.people = told.people;
      for (const w of a.spawns ?? []) {
        const row = told.ways.find(({ way }) => way === w.id);
        if (w.to?.arena === ArenaLife.beyond) { w.told = { title: row?.label ?? 'Nobody goes by here now' }; }
      }
    }
    const at = arena.stands?.find(s => s.id === told.ashore)?.at;
    if (at && !this.page) { arena.start = { at }; }
    this.page ??= this.begins(told.arena);
    this.page.holds(told.held);
    if (told.held) { return; }
    const { left: way } = this, by = way && arenas.find(a => ArenaLife.storeys(arena).includes(a.kind)
      && a.spawns?.some(w => w.id === way));
    this.left = undefined;
    if (way && by) { void this.page.comes({ arena: by.kind, way }); }
    else if (was && was.arena !== told.arena) { void this.page.show(arena); }
  }
  // Whether an act is the life's, which is then asked for it.
  does(act: Act): boolean {
    const { told } = this, out = act.does === 'through' && act.to.arena === ArenaLife.beyond ? act.to.way : undefined;
    const row = act.does === 'speaks' ? act.row : told?.ways.find(w => w.way === out)?.row;
    if (row === undefined || !told || told.held) { return act.does === 'speaks' || out !== undefined; }
    this.left = out;
    // Nothing is done twice, and nobody goes on, until what came of it is told.
    this.told = { ...told, held: true };
    this.page?.holds(true);
    // And the floor as it is seen now, for a page that has it behind what is said (ZxFloor).
    this.page?.pictured(still => { parent.postMessage({ kyrie: 'life-still', still }, '*'); });
    parent.postMessage({ kyrie: 'life-press', row }, '*');
    return true;
  }
}
