import type { Call } from 'kyr-lang';
import type { Tree, Way } from './known-ways';
import { LandModel } from './land-model';
import { WaysInto } from './ways-into';

// The first of a way laid across the open country (KnownWays, roaming), found without the country: a search settles
// its places in order of their minutes, and roaming adds ways only from the open country's stretches and into them.
// So as far as the places settled open on no stretch of it, the search over the known ways settles the same places by
// the same legs, and one settled so far is come to as it would be with every way across the country read. Out of the
// first taproom of a life to its green, some fourteen hundred ways of the country had been read to find the inn's own
// door (OR-7614: a tenth of the act).
export class NearWays {
  // The way to a place the known ways' search settled (at), where the country could not alter it; none where a place
  // settled before it opens on the country, and the whole is to be searched. connects: the world's every way.
  static to(connects: readonly Call[], tree: Tree, at: string): Way | undefined {
    for (const id of tree.order) {
      if (id === at) { return tree.best.get(at); }
      if (this.opens(connects, id)) { return undefined; }
    }
    return undefined;
  }
  // Whether a place is a stretch of the open country, or has a way into one, seen or not.
  static opens(connects: readonly Call[], id: string): boolean {
    return LandModel.tract.test(id)
      || (WaysInto.ends(connects).get(id) ?? []).some(c => c.args[1] === id && LandModel.tract.test(c.args[2]!));
  }
}
