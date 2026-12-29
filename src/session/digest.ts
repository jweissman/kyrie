import type { CampaignView } from '../campaign-view';
import { BodiesKey } from '../bodies-key';

// What a game is after a command, in a word: its facts and measures (the world's key, the same in whatever order they
// were written), its hour, and each creature's health, level and experience, which no build's way of keeping them
// changes. Kept with each step of a transcript, so that a replay that comes out otherwise, or a game opened that is
// not what its own record says, is said and not played on (the architecture review's H6: determinism asserted, not
// verified).
export class Digest {
  static of(campaign: CampaignView): string {
    const read = campaign.readout;
    const dreams = read.dreamLessons?.length ? '.' + read.dreamLessons.map(encodeURIComponent).join(',') : '';
    return `${campaign.world.key()}.${read.elapsed}.${BodiesKey.of(campaign)}${dreams}`;
  }
}
