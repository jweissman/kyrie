import type { ArenaPainter } from './arena-painter';
import { ArenaPiece } from './arena-piece';
import { ArenaTiles } from './arena-tiles';
import type { Arena } from './arena-types';

interface How { ceiling: number; painter: ArenaPainter; wake(): void; room(): boolean; wait(): Promise<unknown> }

// The tiles of an arena, and the stone that is carried over it; and of one that is a storey of a building, those of
// every other storey too, all of them held for as long as anybody is on one of them. So going from one to the next has
// nothing to wait for.
export class ArenaFloors {
  readonly all: readonly { arena: Arena; up: number; tiles: ArenaTiles; pieces: readonly ArenaPiece[] }[];
  private held = 0;
  // find: any arena by its kind; a storey that the site has not drawn is not seen.
  constructor(arena: Arena, find: (kind: string) => Arena | undefined, private readonly how: How) {
    const { storeyed } = arena, those = storeyed?.all.flatMap(({ arena: kind, up }) => {
      const one = kind === arena.kind ? arena : find(kind);
      return one ? [{ arena: one, up }] : [];
    }) ?? [{ arena, up: 0 }];
    // The one that is stood on is seen from the nearest, and the rest are less of the view or are deep in the fog.
    const ceiling = how.ceiling / Math.max(1, those.length * 0.6);
    this.all = those.map(one => ({ ...one, tiles: new ArenaTiles(one.arena, { ...how, ceiling }),
      // Of one that stands by itself it is laid by whoever thins it (ArenaOver).
      pieces: (storeyed && one.arena.overhead || []).flatMap(o =>
        o.piece ? [new ArenaPiece(one.arena, o.piece, how)] : []) }));
  }
  // Whether the same may go on for an arena that is come to, and by whom it is drawn.
  has({ kind, storeyed }: Arena, painter: ArenaPainter): boolean {
    return !!storeyed && this.how.painter === painter && this.all.some(one => one.arena.kind === kind);
  }
  of({ kind }: Arena): ArenaTiles { return this.all.find(one => one.arena.kind === kind)!.tiles; }
  // Each who shows one of them takes them up, and lets them go again; the last who does lets go of the pictures.
  async ready(): Promise<void> {
    if (!this.held++) { for (const { tiles, pieces } of this.all) {
      await Promise.all([tiles, ...pieces].map(async t => t.ready()));
    } }
  }
  drop(): void {
    if (--this.held) { return; }
    for (const { tiles, pieces } of this.all) { for (const t of [tiles, ...pieces]) { t.drop(); } }
  }
}
