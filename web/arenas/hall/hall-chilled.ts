import type { Point } from 'kyr-cartographer';
import { FireParts } from '../../effects/spells/fire-parts';
import { ManyParts } from '../../effects/spells/many-parts';
import type { Piece } from '../../effects/spells/piece';
import { HallFalls } from './hall-falls';
import type { Rat } from './hall-rats';
import { HallTaken } from './hall-taken';

// What cold does to whoever it is in (HallCold): rime under their feet and a breath about them; and whoever is frozen
// stands in spikes of ice. When they are broken it flies. And acid that clings to one smokes.
export class HallChilled {
  // How pale one is for it, from 0 to 1.
  static pale({ deep = 0, dead }: Rat): number { return dead === undefined ? [0, 0.14, 0.26, 0.5][deep] ?? 0 : 0; }
  static pieces(rats: ReadonlyMap<number, Rat>, still: boolean,
    [l, t, r, b]: readonly [number, number, number, number]): { under: Piece[]; among: Piece[]; over: Piece[] } {
    const out = { under: [] as Piece[], among: [] as Piece[], over: [] as Piece[] };
    for (const [n, rat] of rats) {
      if (!rat.deep && rat.cracked === undefined && rat.acid === undefined) { continue; }
      const at = HallFalls.at(rat, still);
      if (at[0] < l || at[0] > r || at[1] < t || at[1] > b + 2) { continue; }
      const { round, up } = HallTaken.of[rat.kind], { deep = 0, chilled = 0, cracked, acid, dead } = rat, key = `cold/${n}`;
      if (deep && dead === undefined) { this.stands(out, rat, [key, at], [deep, chilled / 1000]); }
      if (cracked !== undefined && !still) {
        for (let i = 0; i < 20; i++) {
          for (const p of ManyParts.thrown(`${key}/broke/${i}`, { at, up: up * (0.2 + 0.8 * i / 20) }, cracked / 1000, { tint: 'ice', turn: 0,
            spread: Math.PI, fast: 3.4, rise: 2.4, wide: 0.05 + 0.08 * round, lives: 0.9 })) { out.over.push(p); }
        }
      }
      if (acid !== undefined && acid < 1300 && dead === undefined) {
        const old = (acid / 1300 + n * 0.37) % 1;
        out.among.push(ManyParts.breath(`acid/${n}`, { at, up: up * 0.7 + old * 0.5 }, { R: round * 0.9 + 0.2 * old, thick: 0.45 * Math.min(1, (1300 - acid) / 300) * Math.min(1, old * 6),
          old, tint: [0.4, 0.55, 0.16], hides: 0.6 }));
      }
    }
    return out;
  }
  private static stands(out: { under: Piece[]; among: Piece[] }, { kind }: Rat, [key, at]: readonly [string, Point],
    [deep, s]: Point): void {
    const { round, up } = HallTaken.of[kind], { soft, own } = FireParts;
    for (const p of ManyParts.pool(key, at, 'frost', { far: round * (1 + 0.35 * deep), come: soft(s / 0.2 + deep * 0.2), seen: 0.3 * deep, t: s })) { out.under.push(p); }
    for (let i = 0; i < 9 && deep >= 3; i++) {
      const [a, b] = own(`${key}/${i}`), go = i / 9 * 2 * Math.PI + a / 90, high = (0.3 + 0.6 * b / 64) * (up + 0.1) * soft(s / 0.12 - i * 0.05);
      const lean = Math.cos(go) * 0.35 * high,
        foot: Point = [at[0] + Math.cos(go) * round, at[1] + Math.sin(go) * round * 0.9];
      if (high > 0.03) {
        out.among.push({ ...ManyParts.hard({ at: [foot[0] + lean / 2, foot[1]], up: high / 2 }, [-lean, -high], { tint: 'ice', wide: 0.05 + 0.07 * round, much: 0.92 })[0]!,
          row: foot[1] });
      }
    }
  }
}
