import type { ArenaLens } from './arena-lens';
import type { ArenaPainter, Tile } from './arena-painter';
import { ArenaPiece } from './arena-piece';
import type { ArenaPlay } from './arena-play';

// The gates of an arena as they stand open to whoever has had what opens them: each laid over the floor's own picture
// of it, which has it shut.
export class ArenaOpened {
  private readonly all: readonly { key: string; piece: ArenaPiece }[];
  constructor(private readonly play: ArenaPlay,
    how: { painter: ArenaPainter; wake(): void; room(): boolean }) {
    this.all = (play.arena.opened ?? []).map(({ key, piece }) =>
      ({ key, piece: new ArenaPiece(play.arena, piece, how) }));
  }
  async ready(): Promise<void> { await Promise.all(this.all.map(async o => o.piece.ready())); }
  drop(): void { for (const { piece } of this.all) { piece.drop(); } }
  laid(lens: ArenaLens, size: readonly [number, number], points: number): { tiles: Tile[]; more: boolean } {
    const laid = this.all.filter(o => this.play.person.had(o.key)).map(o => o.piece.laid(lens, size, points));
    return { tiles: laid.flatMap(l => l.tiles), more: laid.some(l => l.more) };
  }
}
