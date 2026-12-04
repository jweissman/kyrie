import { SettingPort } from '../ports/setting-port';
import type { Fighter } from '../model';

// A band read against the company that comes (OR-7545): the deep's dwellers are written for a company of one
// (DeepPacing passes company 1 to Parties), and three warriors met them mostly dead before they swung. At the fight's
// start the band is weighed by the SRD's encounter budget (its members' experience, multiplied for their numbers,
// against the thresholds of the company's levels), as it stands for one of the company alone; where the company is
// more than one, kin of the band's own are added, each a copy of one already in it in turn, until the band stands
// as it would for one, never past deadly for the company's size and level. Nothing is drawn: the same band against the
// same company is the same fight, in its forecast and in a replay. The kin are the fight's alone (Battle.commit writes
// back only those it leased): the band musters what it has about it.
export class BandMatch {
  // Experience by challenge (the SRD's, with its fractions), and each level's thresholds: easy, medium, hard, deadly.
  private static readonly xp: [number, number][] = [[0, 10], [1 / 8, 25], [1 / 4, 50], [1 / 2, 100], [1, 200],
    [2, 450], [3, 700], [4, 1100], [5, 1800], [6, 2300], [7, 2900], [8, 3900], [9, 5000], [10, 5900]];
  private static readonly thresholds: number[][] = [[25, 50, 75, 100], [50, 100, 150, 200], [75, 150, 225, 400],
    [125, 250, 375, 500], [250, 500, 750, 1100], [300, 600, 900, 1400], [350, 750, 1100, 1700],
    [450, 900, 1400, 2100], [550, 1100, 1600, 2400], [600, 1200, 1900, 2800]];
  private static readonly multipliers = [0.5, 1, 1.5, 2, 2.5, 3, 4, 5];
  static readonly most = 12;
  // One creature's experience, by its kind's measured challenge at its level, between the table's rows. A challenge
  // of 1 is an even match for a lone first-level warrior (src/canon/challenge.ts), which the SRD's budget calls a
  // deadly fight for one (100, a challenge rating of 1/2): the rating is half the measure.
  static worth(f: Pick<Fighter, 'raceId' | 'level'>): number {
    const cr = (SettingPort.challenge?.(f.raceId, Math.max(1, f.level)) ?? 1) / 2, xs = this.xp;
    const at = xs.findIndex(([c]) => c >= cr);
    if (at < 0) { return xs.at(-1)![1] * cr / xs.at(-1)![0]; }
    if (at === 0) { return xs[0]![1]; }
    const [c0, x0] = xs[at - 1]!, [c1, x1] = xs[at]!;
    return x0 + (x1 - x0) * (cr - c0) / (c1 - c0);
  }
  // The multiplier for so many foes, shifted for a company of fewer than three or more than five.
  static multiplier(foes: number, company: number): number {
    const step = foes <= 1 ? 1 : foes === 2 ? 2 : foes <= 6 ? 3 : foes <= 10 ? 4 : foes <= 14 ? 5 : 6;
    const shift = company < 3 ? 1 : company > 5 ? -1 : 0;
    return this.multipliers[Math.max(0, Math.min(this.multipliers.length - 1, step + shift))]!;
  }
  static threshold(levels: readonly number[], grade: 0 | 1 | 2 | 3): number {
    const most = this.thresholds.length;
    return levels.reduce((sum, l) => sum + this.thresholds[Math.min(most, Math.max(1, l)) - 1]![grade]!, 0);
  }
  static adjusted(foes: readonly Pick<Fighter, 'raceId' | 'level'>[], company: number): number {
    return foes.reduce((s, f) => s + this.worth(f), 0) * this.multiplier(foes.length, company);
  }
  // How many of the band, in turn, to add for a company of these levels: as it would stand against the first of them
  // (the life) alone, never past deadly for them all.
  static kin(foes: readonly Pick<Fighter, 'raceId' | 'level'>[], levels: readonly number[]): number {
    if (levels.length < 2 || !foes.length) { return 0; }
    const ratio = this.adjusted(foes, 1) / this.threshold([levels[0]!], 1);
    const target = Math.min(ratio * this.threshold(levels, 1), this.threshold(levels, 3));
    let n = 0;
    while (n < this.most) {
      const next = [...foes, ...Array.from({ length: n + 1 }, (_, i) => foes[i % foes.length]!)];
      if (this.adjusted(next, levels.length) > target) { break; }
      n++;
    }
    return n;
  }
  // The band with its kin: each a copy of one of it in turn, at its full strength, by its own id and a count.
  // (Of no this: it is handed to Battle.encounter as it is.)
  static matched(fighters: Fighter[]): Fighter[] {
    const ours = fighters.filter(f => f.team === 'fighters' && f.hp > 0 && !f.summoner);
    const foes = fighters.filter(f => f.team !== 'fighters' && f.hp > 0);
    const n = !SettingPort.challenge ? 0 : BandMatch.kin(foes, ours.map(f => f.level));
    const kin = Array.from({ length: n }, (_, i) => {
      const of = foes[i % foes.length]!;
      return { ...structuredClone(of), id: `${of.id}~kin${i + 1}`, hp: of.maxHp, statuses: [...of.statuses] };
    });
    return [...fighters, ...kin];
  }
}
