import type { Campaign } from '../../src/campaign/campaign';
import type { PlaySession, Transcript } from '../../src/session/play-session';

// A play shown at its end (PlayTool.again, Traces.transcript): its campaign, and the record of what it was begun as.
export class SeenPlay {
  campaign?: Campaign;
  record?: Transcript;
  add(one: PlaySession | { session: PlaySession }): void {
    const session = 'session' in one ? one.session : one;
    this.campaign = session.campaign; this.record = session.transcript;
  }
}
