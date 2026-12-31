import { Challenge } from '../challenge';
import type { DeepGroup } from './deep-purposes';

// How strong whoever a floor of a deep holds is, by how far down it is and nothing else (OR-13731; DR-619): one rule
// for every kind of site, for its gates, its keeper, the wardens under the works and whoever lives on the floor.
// - Whoever leads a floor is a level above whoever leads the floor over it: four on the first. One whose kind is the
//   more dangerous is a level under that, and never two.
// - The site's keeper is two levels past the leader of the floor it keeps.
// - Nobody a floor has is more than three levels under its leader.
// It had been read of danger alone (Challenge), by which one of a grave kind is worth several of a slight one: the
// barrow's champions stood at two, the walled-up cantor and the stone over the chorus at one, and the king beside those
// champions at twelve; and the last floors had rats of the first level, five at once.
export class DeepDanger {
  static leader(depth: number): number { return 4 + depth; }
  static keeper(depth: number): number { return this.leader(depth) + 2; }
  static least(depth: number): number { return this.leader(depth) - 3; }
  // What a floor's leaders come to together at the most, as levels of a lone warrior (Challenge).
  static most(depth: number): number { return depth + 3; }
  // The level a leader has: its floor's, or one under it where that would be past this.
  static led(g: DeepGroup, depth: number): number {
    const level = this.leader(depth), kind = g.species ?? g.ancestry!;
    const within = Challenge.level(kind, this.most(depth) / g.count, level);
    return Math.max(level - 1, within ?? 1);
  }
}
