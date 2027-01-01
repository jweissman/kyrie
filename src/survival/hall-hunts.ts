import { HallNames } from './hall-names';
import { HallSpace } from './hall-space';
import type { Mind, Nerves } from './hall-standing';
import type { Body, FoeKind, Place } from './hall-types';

// Foes that work together, once the kind first minute is over (DR-729): some go not after whoever plays but to where
// they will be, and so cut them off; and wolves each come from a side of their own. Whoever runs round and round has
// somebody before them, and has to turn.
export class HallHunts implements Mind {
  // Within how many squares they do, and from how near they go straight; how far ahead they look, in seconds; how far
  // out to a side of its own a wolf goes; and how little one goes in a second who goes nowhere, in squares.
  private static readonly near = 2.4;
  private static readonly off = 18;
  private static readonly most = 0.9;
  private static readonly side = 2.6;
  private static readonly still = 2;
  // Of how many of a kind one cuts them off.
  private static readonly one: Readonly<Partial<Record<FoeKind, number>>> = { rat: 3, goblin: 2, gnoll: 2, wolf: 1 };
  constructor(private readonly nerves: Nerves) {}
  on(all: readonly Body[]): void {
    const { player, soon } = this.nerves, runs = HallSpace.far(player.at, soon(1, player)) > HallHunts.still;
    for (const foe of all) { foe.heads = runs && HallHunts.cuts(foe) ? this.ahead(foe) : undefined; }
  }
  private static cuts({ kind = 'rat', fighter: { id } }: Body): boolean {
    const one = HallHunts.one[kind];
    return !!one && HallNames.number(id) % one === 0;
  }
  // Where whoever plays will be when one could be there; or nowhere, where that is no way to go.
  private ahead(foe: Body): Place | undefined {
    const { ground, soon } = this.nerves, whom = this.nerves.whom(foe), { at } = whom, far = HallSpace.far(foe.at, at);
    const { near, off, most, side } = HallHunts;
    if (far < near || far > off) { return undefined; }
    const later = Math.min(most, far / foe.pace), turn = HallNames.number(foe.fighter.id) * 2.39996;
    const out = foe.kind === 'wolf' ? Math.min(side, far / 3) : 0;
    const [x, y] = soon(later, whom), to: Place = [x + Math.cos(turn) * out, y + Math.sin(turn) * out];
    return ground.clear(foe.at, to) && ground.clear(to, at) ? to : undefined;
  }
}
