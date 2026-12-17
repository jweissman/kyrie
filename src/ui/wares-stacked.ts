import type { TargetRow } from '../presentation/screen-types';

// Identical wares on one shelf read as one row with a count; acting on the row acts on one of them. How many each row
// stands for is counted as it is stacked, never read back from the words of its note ("for sale ×2": OR-9547).
export class WaresStacked {
  static of(rows: TargetRow[]): TargetRow[] {
    const out: TargetRow[] = [], counts = new Map<TargetRow, number>();
    for (const row of rows) {
      const sold = row.kind === 'thing' && row.note === 'for sale';
      const twin = sold ? out.find(o => o.name === row.name && counts.has(o)) : undefined;
      if (!twin) { out.push(row); if (sold) { counts.set(row, 1); } continue; }
      const count = counts.get(twin)! + 1;
      counts.set(twin, count); twin.note = `for sale ×${count}`;
    }
    return out;
  }
}
