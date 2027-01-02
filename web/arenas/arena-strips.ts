import type { ArenaPainter, Picture } from './arena-painter';
import { ArenaTiles } from './arena-tiles';
import type { Arena } from './arena-types';

// The pictures of what is loose in an arena, every kind and the pieces it breaks to, each held on a canvas of its own
// from the start: a picture first drawn when a thing breaks is only then made ready by the page, which stands still for
// a tenth of a second as it is (31 December).
export class ArenaStrips {
  private readonly held = new Map<string, Picture>();
  private over = false;
  private asked = false;
  // Those of a place of solids are asked for once it stands, when it is known which things are drawn in the round there
  // and by no picture.
  constructor(private readonly arena: Arena, private readonly painter: ArenaPainter,
    private readonly wake: () => void) {
    if (!arena.storeyed?.solids) { this.asks(); }
  }
  asks(): void {
    if (this.asked) { return; }
    this.asked = true;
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
      let image: HTMLImageElement | ImageBitmap;
      // One that does not come leaves its things undrawn, and the rest as they are.
      try { image = await ArenaTiles.unpacked(`made/${file}`, this.painter); } catch { continue; }
      if (this.over) { return; }
      this.held.set(file, 'decode' in image ? ArenaStrips.drawn(image) : image);
      this.painter.takes?.(file, this.held.get(file)!);
      this.wake();
    }
  }
  private static drawn(image: HTMLImageElement): HTMLCanvasElement {
    const held = document.createElement('canvas');
    [held.width, held.height] = [image.naturalWidth, image.naturalHeight];
    held.getContext('2d')!.drawImage(image, 0, 0);
    return held;
  }
  of(file: string): Picture | undefined { return this.held.get(file); }
  // How many bytes of picture are held.
  get bytes(): number { return [...this.held.values()].reduce((n, { width, height }) => n + width * height * 4, 0); }
  drop(): void {
    this.over = true;
    for (const [file, held] of this.held) {
      if (held instanceof HTMLCanvasElement) { held.width = 0; } else { held.close(); }
      this.painter.dropped?.(file);
    }
    this.held.clear();
  }
}
