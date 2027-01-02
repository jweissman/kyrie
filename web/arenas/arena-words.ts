import type { Pointed } from 'kyr-cartographer';

export interface Card { title: string; lines: string[] }

// What a card says of a thing pointed at: asked of it by its plain value and by nothing drawn, so that the world can
// answer by the same door when it has something to say (OR-14141). Until then, what it is, and the room it stands in.
export class ArenaWords {
  static of(at: Pointed, room?: Pointed): Card {
    const title = this.named(this.wall(at) ? 'wall' : at.of && at.of in this.own ? this.own[at.of]! : at.kind);
    return { title, lines: room && room !== at && room.kind !== 'plain' ? [`In the ${this.plain(room.kind)}`] : [] };
  }
  // The plain word for a kind whose own name is not one.
  private static readonly words: Readonly<Record<string, string>> = { pier: 'pillar', plain: 'room',
    guard: 'guardroom', work: 'workroom', books: 'library', scrollrack: 'rack of scrolls', highaltar: 'high altar',
    shrine: 'chapel', graveslab: 'grave slab', candlestand: 'candle', oillamp: 'lamp', litlamp: 'lamp',
    worktable: 'table', coldoven: 'bread oven', breadoven: 'bread oven', rathole: 'hole in the wall', spilt: 'torn sack',
    kneadingboard: 'kneading board', dryingrack: 'rack of herbs', store: 'grain store',
    greatfire: 'great fire', greatthrone: 'great throne', sunthrone: 'great throne',
    greattree: 'great tree', greatbed: 'great bed',
    oldtree: 'old tree', iceform: 'ice', gem: 'crystal',
    fallen: 'fallen pillar' };
  // And for one thing of a place that its record calls by a name.
  private static readonly own: Readonly<Record<string, string>> = { wagon: "the players' wagon", slab: 'stone slab',
    cross_stump: 'broken cross', chain_post: 'chained post', plate: 'collection plate', mill_wheel: 'mill wheel',
    pump: 'pump', bar: 'bar' };
  // Those of which a hall has one, and which are called so.
  private static readonly sole: readonly string[] = ['greatthrone', 'sunthrone', 'greattree'];
  // What is left standing in a court, where it is broader than any pillar, is a wall.
  private static wall({ kind, at: [, , w, h] }: Pointed): boolean {
    return kind === 'pier' && Math.max(w, h) > 4;
  }
  private static plain(kind: string): string { return this.words[kind] ?? kind.replace(/[-_]+/g, ' '); }
  private static named(kind: string): string {
    const words = `${this.sole.includes(kind) ? 'the ' : ''}${this.plain(kind)}`;
    return words.charAt(0).toUpperCase() + words.slice(1);
  }
  // A book by its spine, and what is found in it.
  static spine({ title, note }: { title: string; note?: string }): string { return note ? `${title}. ${note}` : title; }
  // How whole somebody or something is.
  static left(left: number, of: number): string { return left ? `${left} of ${of} hit points` : 'Fallen'; }
}
