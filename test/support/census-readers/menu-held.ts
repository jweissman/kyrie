import { Itineraries } from '../../../src/presentation/itinerary';
import { ScreenModel } from '../../../src/ui/screen-model';
import { MenuOracle } from '../menu-oracle';
import { CensusReader, type Turn } from './census-reader';

// The frame's menu equals the page's own (OR-1071, the menu and lens tree's first increment): the frame the host would
// send is made over the runner's leaf, and its resting menu, with each fold open and with all of them, and its marks,
// are held to what MenuModel and the page's folds made of the same frame (MenuOracle). The atlas's grid holds the same
// in test/small/menu-tree.
export class MenuHeld extends CensusReader {
  override read({ s, r, turn, line }: Turn) {
    const leaf = r.leaf;
    if (!leaf?.glance || !s.campaign.running) { return; }
    const frame = MenuOracle.frame(Itineraries.charted(s.campaign, ScreenModel.build(s.campaign)), leaf);
    this.looked++;
    this.wrong.push(...MenuOracle.differences(frame).map(d => `t${turn} ${line}: ${d}`));
  }
}
