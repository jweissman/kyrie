import type { Frame } from '../arenas/arena-painter';
import type { Arena } from '../arenas/arena-types';
import type { Effect } from '../effects/effect-types';
import type { GlCard } from '../effects/gl-card';
import type { MadeFor } from '../effects/hall-making';
import type { SolidLit } from './solid-lit';
import type { SolidPainter } from './solid-painter';

// Places made of solids, drawn by a script of their own (solids-main.ts), which is asked for when somebody first comes
// near one: no other place waits for it or carries it.
export class SolidsAsked {
  private asked?: Promise<SolidPainter | undefined>;
  private painter: SolidPainter | undefined;
  constructor(private readonly card: GlCard) {}
  async ahead(what: Pick<Frame, 'arena' | 'canvas'> & Pick<MadeFor, 'fought'>, wait: () => Promise<unknown>): Promise<void> {
    if (!what.arena.storeyed?.solids) { return; }
    this.painter = await (this.asked ??= this.loaded());
    await this.painter?.ahead(what, wait);
  }
  light(arena: Arena, up: number): SolidLit | undefined { return this.painter?.light(arena, up); }
  // glows: whatever gives light there that is not the place's own.
  paint(frame: Frame, glows: readonly Effect[] = []): void { this.painter?.paint(frame, glows); }
  has(arena: Arena, kind: string): boolean { return this.painter?.has(arena, kind) ?? false; }
  before(): void { this.painter?.before(); }
  // Where it does not come, the place is drawn by its floors.
  private async loaded(): Promise<SolidPainter | undefined> {
    const tag = document.createElement('script');
    tag.src = 'solids.js';
    const came = await new Promise<boolean>(done => {
      tag.addEventListener('load', done.bind(undefined, true));
      tag.addEventListener('error', done.bind(undefined, false));
      document.head.append(tag);
    });
    const { kyrieSolids: Made } = globalThis as { kyrieSolids?: new (card: GlCard) => SolidPainter };
    return came && Made ? new Made(this.card) : undefined;
  }
}
