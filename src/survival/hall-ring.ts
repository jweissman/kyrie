import { HallSpace } from './hall-space';
import type { Mind, Nerves } from './hall-standing';
import type { Body, FoeKind } from './hall-types';

// Where a captain fights (DR-745), the lesser make room: they stand about the two of them and come no nearer, until it
// is down or gone from there. Whoever runs into them is struck all the same.
export class HallRing implements Mind {
  // How near a captain is to whoever plays for this, in squares; and how near to them the others come, past their own
  // width, and where they stand.
  private static readonly near = 11;
  private static readonly keeps = { off: 4.2, at: 5 } as const;
  private static readonly lesser: readonly FoeKind[] = ['rat', 'wolf', 'goblin', 'gnoll', 'zombie'];
  // Whom it holds off, whose way is their own again afterwards.
  private readonly held = new Set<Body>();
  constructor(private readonly nerves: Nerves) {}
  on(all: readonly Body[]): void {
    for (const foe of this.held) { foe.to = undefined; }
    this.held.clear();
    const { player: { at } } = this.nerves, { near, keeps, lesser } = HallRing;
    if (!all.some(f => f.kind === 'captain' && HallSpace.far(f.at, at) < near)) { return; }
    for (const foe of all) {
      const far = HallSpace.far(foe.at, at) - foe.round;
      if (!lesser.includes(foe.kind ?? 'rat') || far > keeps.at) { continue; }
      foe.to = far < keeps.off ? HallSpace.toward(at, foe.at, keeps.at + foe.round) : 'stays';
      this.held.add(foe);
    }
  }
}
