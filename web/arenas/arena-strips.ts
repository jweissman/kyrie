import type { ArenaPainter, Picture } from './arena-painter';
import { ArenaPictures } from './arena-pictures';
import type { Arena } from './arena-types';

// The pictures of what is loose in an arena, every kind and the pieces it breaks to, each held on a canvas of its own
// from the start: a picture first drawn when a thing breaks is only then made ready by the page, which stands still for
// a tenth of a second as it is (31 December).
export class ArenaStrips {
  private readonly held = new Map<string, Picture>();
  private readonly asked: string[] = [];
  private over = false;
  private readonly pictures: ArenaPictures;
  private begun = false;
  // Those of a place of solids are asked for once it stands, when it is known which things are drawn in the round there
  // and by no picture.
  constructor(private readonly arena: Arena, private readonly painter: ArenaPainter,
    private readonly wake: () => void) {
    this.pictures = ArenaPictures.of(painter);
    if (!arena.storeyed?.solids) { this.asks(); }
  }
  asks(): void {
    if (this.begun) { return; }
    this.begun = true;
    const { arena, arena: { kinds = {}, loose = [], crystals = [], errands = [], roosts = [] }, painter } = this;
    const takes = errands.filter(e => e.does === 'takes');
    const letters = [...takes.some(e => !e.within) ? ['letter'] : [], ...takes.some(e => e.within) ? ['flame'] : []];
    const birds = roosts.length ? ['dove'] : [];
    const flat = loose.map(l => l.kind).filter(kind => !painter.rounds?.(arena, kind));
    const used = [...new Set([...letters, ...birds, ...flat, ...crystals.map(c => `gem-${c.cut}`)])]
      .flatMap(k => kinds[k] ? [kinds[k]] : []);
    // The whole things first, and their pieces after.
    const rest = used.flatMap(k => [...k.broken ?? [], ...k.lit ? [k.lit] : [], ...k.spilled ? [k.spilled] : []]);
    void this.fetched([...used, ...rest].map(k => k.file));
  }
  private async fetched(files: readonly string[]): Promise<void> {
    for (const file of files) {
      if (this.over) { return; }
      this.asked.push(file);
      // One that does not come leaves its things undrawn, and the rest as they are.
      const picture = await this.pictures.takes(file);
      if (this.over || !picture) { continue; }
      this.held.set(file, picture);
      this.wake();
    }
  }
  of(file: string): Picture | undefined { return this.held.get(file); }
  drop(): void {
    this.over = true;
    for (const file of this.asked) { this.pictures.lets(file); }
    this.held.clear();
  }
}
