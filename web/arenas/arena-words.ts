import type { Pointed } from './arena-types';

export interface Card { title: string; lines: string[] }

// What a card says of a thing pointed at: asked of it by its plain value and by nothing drawn, so that the world can
// answer by the same door when it has something to say (OR-14141). Until then, what it is, and the room it stands in.
export class ArenaWords {
  static of(at: Pointed, room?: Pointed): Card {
    const title = this.named(at.kind);
    return { title, lines: room && room !== at ? [`In the ${this.plain(room.kind)}`] : [] };
  }
  private static plain(kind: string): string { return kind.replace(/[-_]+/g, ' '); }
  private static named(kind: string): string {
    const words = this.plain(kind);
    return words.charAt(0).toUpperCase() + words.slice(1);
  }
}
