import { StructurePlan, type PropPatterns } from 'kyr-cartographer';
import { ArenaDraft } from './arena-draft';
import { ArenaLinks } from './arena-links';
import type { Laid } from './arena-types';
import { HallOfTheTree } from './hall-of-the-tree';

// The walk over the great gate, and the tops of its two towers (OR-14183, DR-702): the storey over the arcade, told in
// the same record as that and so on the same squares, with the court on the one hand of it and the city on the other.
export class OverTheGate {
  static readonly kind = 'over-the-gate';
  static laid(key: string, props: PropPatterns): Laid {
    const { kind } = this, { record, from } = HallOfTheTree.of(key, props);
    const plan = StructurePlan.of(record, { floor: 1 });
    const spawns = plan.leaving.map(({ id, at, side }) =>
      ({ ...ArenaDraft.end(id, at, side), to: ArenaLinks.to(kind, id)! }));
    return { key, kind, name: 'Over the gate', plan, spawns, start: spawns[0]!.at, ...from && { from },
      asks: 'One walk from tower to tower, a low wall on either hand: who holds the middle is come at from both ends.' };
  }
}
