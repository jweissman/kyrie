import type { Campaign } from '../../../src/campaign/campaign';
import { KnownWays, type Tree } from '../../../src/presentation/known-ways';
import { CensusReader } from './census-reader';

// The ways known kept from one world to the next (AX-05, the screen's cost): what the search of the known ways gives
// for a place and a kind of search, kept while nothing it read has been written and the company has been where it had
// been, equals the search made afresh: the same places in the same order, each by the same legs in the same time.
type Search = (c: Campaign, from: string, over: object) => Tree;
export class WaysKept extends CensusReader {
  private static readonly ways = KnownWays as unknown as { tree: Search; search: Search };
  private was: Search | undefined;
  override begin() {
    const K = WaysKept.ways, was = K.tree, kept = was.bind(KnownWays);
    this.was = was;
    K.tree = (c, from, over = {}) => {
      const tree = kept(c, from, over), fresh = K.search.call(KnownWays, c, from, over);
      this.looked++;
      if (WaysKept.said(tree) !== WaysKept.said(fresh)) { this.wrong.push(`${from} ${JSON.stringify(over)}`); }
      return tree;
    };
  }
  override end() { WaysKept.ways.tree = this.was!; }
  private static said(t: Tree): string {
    return t.order.map(id => `${id}:${t.best.get(id)?.minutes}:${t.best.get(id)?.legs.map(l => l.passage).join('>')}`)
      .join(' ');
  }
}
