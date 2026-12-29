import { DeclaredReads, ModuleWriter } from 'kyr-lang';
import type { CampaignView } from '../campaign-view';
import { Keepers } from './keepers';

// What there is to a fight with a band before a blow is struck, of the four things that make one worth putting to a
// player (DR-547): it can cost something that matters here; something wanted is behind it, or on it; it is not alone;
// it has a way of its own to be met. The three the world can say, read of its facts and never of an author's word for
// it (DR-009); the cost is the reckoning's (FightShown).
export type Stake = 'cost' | 'wanted' | 'others' | 'way';
type At = Pick<CampaignView, 'world' | 'module' | 'playerActor' | 'schemaList'>;
export class Stakes {
  // Fewer of the four than this, and it is told in a line.
  static readonly least = 2;
  static of(at: At, band: string, standing: number): Stake[] {
    return [...this.wanted(at, band) ? ['wanted' as const] : [], ...standing > 1 ? ['others' as const] : [],
      ...this.way(at, band) ? ['way' as const] : []];
  }
  private static own({ world: w }: At, band: string, name: string) { return DeclaredReads.optional(w, name, band); }
  // It holds a way, or the room it lives in has something lying in it that could be carried off; or has something on it
  // that it would let fall.
  private static wanted(at: At, band: string): boolean {
    if (['guards', 'barsFrom', 'fills', 'deepCarried', 'carries'].some(name => this.own(at, band, name).length)) {
      return true;
    }
    return this.own(at, band, 'lair').some(l => at.world.relatedTo('at', l.args[1]!)
      .some(r => this.own(at, r.args[0]!, 'itemKind').length));
  }
  // Something else could be done about it than a blow: it could be spoken with, or fed, or met by what one of the
  // company's callings has for its kind (inhabitants.kyr's arts); it shrinks from something; or its author wrote an
  // act of its own for it.
  private static way(at: At, band: string): boolean {
    const { world: w, playerActor: us = 'party' } = at, sort = this.own(at, band, 'bandSort').map(r => r.args[1]!);
    return !!this.own(at, band, 'talks').length || !!this.own(at, band, 'fears').length || Keepers.answered(at, band)
      || (sort.includes('sort_beast') && w.number(ModuleWriter.call('quantity', us, 'rations')) >= 1)
      || (!!sort.length && w.test(ModuleWriter.call('hasArt', us, '?art', band)));
  }
}
