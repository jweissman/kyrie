import { GraphReach } from './graph-reach';
import type { GraphPlace } from './place-graph';

// What a people's rooms give and want, as its author writes it (DR-671): each role's gifts; and by tradition what each
// role cannot do without and within how many ways of it that must be, `all` for what every tradition wants. And of what
// each is made, for what befalls it (PlaceEvents): what burns, and what is open ground.
export interface TraditionTable {
  gives: Record<string, string[]>; wants: Record<string, Record<string, Record<string, number>>>;
  wood?: string[]; open?: string[];
}
// A room that goes without: which, what it wants, and how near.
export interface Want { by: string; role: string; what: string; within: number }
type Room = Pick<GraphPlace, 'id' | 'role' | 'was' | 'tradition'>;

export class PlaceTraditions {
  static readonly all = 'all';
  private readonly table: TraditionTable;
  constructor(table?: TraditionTable) {
    this.table = table ?? { gives: {}, wants: {} };
    const given = new Set(Object.values(this.table.gives).flat());
    for (const [tradition, rooms] of Object.entries(this.table.wants)) {
      for (const [role, wants] of Object.entries(rooms)) { this.sound(`${tradition}: a ${role}`, wants, given); }
    }
  }
  private sound(who: string, wants: Record<string, number>, given: ReadonlySet<string>): void {
    for (const [what, within] of Object.entries(wants)) {
      if (!given.has(what)) { throw new Error(`${who} wants ${what}, which no room gives: ${[...given].join(', ')}`); }
      if (!Number.isInteger(within) || within < 1) {
        throw new Error(`${who} wants ${what} within ${within}, which is no number of ways`);
      }
    }
  }
  get names(): string[] { return Object.keys(this.table.wants).filter(t => t !== PlaceTraditions.all); }
  gives(role?: string): readonly string[] { return this.table.gives[role ?? ''] ?? []; }
  wants(tradition: string, role: string): Record<string, number> {
    return { ...this.table.wants[PlaceTraditions.all]?.[role], ...this.table.wants[tradition]?.[role] };
  }
  burns(role: string): boolean { return this.table.wood?.includes(role) ?? false; }
  open(role: string): boolean { return this.table.open?.includes(role) ?? false; }
  // What rooms of a tradition go without, among the rooms there are and by the ways there are: of a place as it is
  // made, a mistake; of one that something has befallen, given those that still stand, where to look. Each room is read
  // as what it was made to be.
  missing(rooms: readonly Room[], ways: readonly { a: string; b: string }[]): Want[] {
    const here = new Set(rooms.map(r => r.id)), standing = ways.filter(w => here.has(w.a) && here.has(w.b));
    return rooms.filter(r => r.tradition !== undefined).flatMap(room => {
      const role = room.was ?? room.role ?? '';
      return Object.entries(this.wants(room.tradition!, role)).filter(([what, within]) => {
        const near = GraphReach.near(standing, [room.id], within);
        return !rooms.some(r => near.has(r.id) && this.gives(r.was ?? r.role).includes(what));
      }).map(([what, within]) => ({ by: room.id, role, what, within }));
    });
  }
}
