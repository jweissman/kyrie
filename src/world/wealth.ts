import tables from '../../data/generation/tables/wealth.json';

type Entry = { __value: string; level?: number };

// A new life's purse, by its standing and its level, as the wealth chart has it (data/generation/tables/wealth.json,
// a Deem table: OR-7451). Every client begins a life through the same assembly (WorldStart.started), so every client
// sets out with the same coin. A prince's purse is not counted: the world holds a sum no price in it reaches, and the
// screen says it as uncounted, never as a number (ScreenModel's purse).
export class Wealth {
  // What a prince's company holds in the world: more than anything in it costs, so that nothing limits it by coin.
  static readonly uncounted = 1_000_000;
  private static readonly groups = tables.wealth.groups as Record<string, Entry[]>;
  // The chart's word for a standing at a level: a number of coin, or 'uncounted'. A standing it lacks is a hero's.
  static purse(standing: string | undefined, level = 0): number | 'uncounted' {
    const rows = this.groups[standing ?? 'hero'] ?? this.groups.hero!;
    const row = rows.find(r => r.level === undefined || r.level === Math.max(0, Math.min(20, level)))!;
    return row.__value === 'uncounted' ? 'uncounted' : Number(row.__value);
  }
  // The coin the world sets the company out with.
  static coin(standing: string | undefined, level = 0): number {
    const p = this.purse(standing, level);
    return p === 'uncounted' ? this.uncounted : p;
  }
}
