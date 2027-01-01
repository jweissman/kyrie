import type { ArenaPlay } from './arena-play';

// The pictures of what is loose in an arena, every kind and the pieces it breaks to, each held on a canvas of its own
// from the start: a picture first drawn when a thing breaks is only then made ready by the page, which stands still for a
// tenth of a second as it is (31 December).
export class ArenaStrips {
  private readonly held = new Map<string, HTMLCanvasElement>();
  private over = false;
  constructor({ arena: { kinds = {}, loose = [] } }: ArenaPlay, private readonly wake: () => void) {
    const used = [...new Set(loose.map(l => l.kind))].flatMap(k => kinds[k] ? [kinds[k]] : []);
    // The whole things first, and their pieces after.
    void this.fetched([...used, ...used.flatMap(k => k.broken ?? [])].map(k => k.file));
  }
  private async fetched(files: readonly string[]): Promise<void> {
    for (const file of files) {
      const image = new Image();
      image.src = `made/${file}`;
      // One that does not come leaves its things undrawn, and the rest as they are.
      try { await image.decode(); } catch { continue; }
      if (this.over) { return; }
      const held = Object.assign(document.createElement('canvas'), { width: image.naturalWidth, height: image.naturalHeight });
      held.getContext('2d')!.drawImage(image, 0, 0);
      this.held.set(file, held);
      this.wake();
    }
  }
  of(file: string): HTMLCanvasElement | undefined { return this.held.get(file); }
  // How many bytes of picture are held.
  get bytes(): number { return [...this.held.values()].reduce((n, { width, height }) => n + width * height * 4, 0); }
  drop(): void {
    this.over = true;
    for (const held of this.held.values()) { held.width = 0; }
    this.held.clear();
  }
}
