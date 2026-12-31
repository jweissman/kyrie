import { CensusReader, type Turn } from './census-reader';
import { PageOf } from './page-of';

// One gold on the map's menu (the owner's playtest of 20 November, OR-161: "I was seeing gold both for a travel option
// and put away the map"): putting the map away had taken the scene's own gold (SceneRail.local) beside a journey of the
// map's that was the aim's. It draws at most one row in gold; looked counts the turns that drew one.
export class OneGoldOnMap extends CensusReader {
  override read({ s, turn }: Turn) {
    const gold = PageOf.golds(s);
    this.looked += gold.length ? 1 : 0;
    if (gold.length > 1) { this.wrong.push(`${turn}: ${gold.join(' | ')}`); }
  }
}
