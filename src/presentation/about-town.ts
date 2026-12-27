import type { Entity } from 'kyr-lang';

// Whether a place lies about a town, and is not of it: a site or wild country, or under the ground, where the town is
// not. The stair under the fallen stones is declared within the town over it (OR-12525).
export class AboutTown {
  static lies(e: Entity, town: Entity): boolean {
    return town.space?.kind === 'settlement' && (e.space?.kind === 'site' || e.space?.kind === 'wilderness'
      || (this.below(e) && !this.below(town)));
  }
  private static below(e: Entity): boolean { return e.space?.shelter === 'underground'; }
}
