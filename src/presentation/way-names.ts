import type { Entity } from 'kyr-lang';

// What a way is called after where it leads, in a row of the ways on: said only where it tells the reader something.
export class WayNames {
  // What a walk out to a side of the hex costs, the way back with it (DR-409).
  static outing(w: { days: number; rations: number }): string {
    return `${w.days} days out and back · ${w.rations} rations`;
  }
  // A way into an enclosure named for it ("the first flight of the Stair", into the Duelling Stair) is said without
  // the enclosure again: "Into the Duelling Stair by the first flight", where it had said the Stair twice (BOF-36).
  static unrepeated(way: string, scope?: string): string {
    const of = / of (?:the )?([^,]+)$/.exec(way);
    return of && scope && this.tail(of[1]!) === this.tail(scope) ? way.slice(0, of.index) : way;
  }
  // A way whose name ends where the row says it goes adds nothing said after it: "the path up into the old woods", into
  // the old woods above Oakhythe (the lead's play of the reference opening, 27 November). One that says more ("the
  // ladder to the boiling-house loft", into the boiling-house) or names what it belongs to ("the steeple door") stays.
  static named(way: string, destination: string): boolean {
    const head = destination.split(/ (?:above|below|beside|near|at|of|by|under|over|in|on) /)[0]!.toLowerCase();
    return head.split(' ').length > 1 && new RegExp(`\\b(?:into|to|toward|towards) ${WayNames.escape(head)}$`)
      .test(way.toLowerCase());
  }
  // What bars a way, said after a colon: "the broken stair: the sea is over the causeway", where it had kept its
  // sentence's capital; but one that begins with somebody's name keeps the name's ("Morrow holds the grate").
  static clause(said: string, entities: readonly Pick<Entity, 'name' | 'type'>[] = []): string {
    const first = /^[\p{L}'’-]+/u.exec(said)?.[0] ?? '';
    const named = !/^(?:the|an?|you)$/i.test(first)
      && entities.some(e => ['group', 'place'].includes(e.type) && e.name.startsWith(first));
    return named ? said : said.charAt(0).toLowerCase() + said.slice(1);
  }
  private static escape(s: string): string { return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }
  private static tail(name: string): string { return name.split(' ').pop()!.toLowerCase(); }
}
