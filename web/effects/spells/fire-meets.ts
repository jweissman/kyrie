import { bodies } from './fire-body';
import type { Piece } from './piece';

// Where a stream of fire goes through a burst. Each length of a stream is as near as the floor it is over, and so is
// each slab of a burst: some of its lengths would be before the burst and the rest behind, and it would be seen cut
// across where they join. There the whole of it is as near as its nearest length, or where it comes from behind the
// burst, as its furthest.
export class FireMeets {
  private static readonly broad = 1.9;
  static held(among: readonly Piece[]): readonly Piece[] {
    const bursts = among.filter(p => p.of === 'fireBody' && p.form[0] === bodies.blast);
    if (!bursts.length || !among.some(p => p.of === 'fireJet')) { return among; }
    const streams = new Map<string, Piece[]>();
    for (const p of among) {
      if (p.of !== 'fireJet') { continue; }
      const key = `${p.self?.[0]}/${p.self?.[1]}`, lengths = streams.get(key);
      if (lengths) { lengths.push(p); } else { streams.set(key, [p]); }
    }
    const rows = new Map<Piece, number>();
    for (const all of streams.values()) {
      const burst = bursts.find(b => all.some(p => this.meets(p, b)));
      if (!burst) { continue; }
      // The first of its lengths is the one at the hand.
      const hand = all.reduce((a, b) => a.form[0] <= b.form[0] ? a : b), near = hand.at[1] >= burst.at[1];
      const row = all.map(p => p.row ?? p.at[1]).reduce((a, b) => near ? Math.max(a, b) : Math.min(a, b));
      for (const p of all) { rows.set(p, row); }
    }
    return rows.size ? among.map(p => rows.has(p) ? { ...p, row: rows.get(p)! } : p) : among;
  }
  private static meets({ line = [] }: Piece, { at: [x, y], form }: Piece): boolean {
    const far = form[1] * this.broad;
    return line.some(({ at: [u, v] }) => Math.abs(u - x) < far && Math.abs(v - y) < far);
  }
}
