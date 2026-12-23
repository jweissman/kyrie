import type { CampaignView } from '../campaign-view';
import { WayBars } from '../process';
import { Companions } from './companions';
import type { FrameRow, FrameRows } from './player-frame';

// What the glance reads of the rows by their acts alone (Glance's reading): each a set of their choices' ids.
export class RowSets {
  static of(campaign: CampaignView, rows: FrameRows) {
    return {
      // What is said to someone and is the author's word to say (a topic, a line spoken), never a word of the rules
      // said in their talk (asking them to join, for care: OR-9500), which is no question to learn by.
      speakers: this.which(rows, r => !!r.action.speaker && !r.action.addressee),
      again: this.which(rows, r => !!r.action.recalls),
      willing: this.which(rows, r => (!!r.action.speaker && (r.action.success ?? []).some(c => c.kind === 'assert'
        && c.call?.name === 'willing' && c.call.args[0] === r.action.speaker)) || Companions.enlists(r.action)),
      enlists: this.which(rows, r => Companions.enlists(r.action)),
      // The acts that would bar a way (a wall built back up across the stair).
      bars: this.which(rows, r => WayBars.bars(campaign, r.action)),
    };
  }
  private static which(rows: FrameRows, of: (r: FrameRow) => boolean): Set<string> {
    return new Set(rows.filter(of).map(r => r.choice.id));
  }
}
