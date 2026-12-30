import type { Campaign } from '../../src/campaign/campaign';

// A play shown at its end (PlayTool.again, Traces.transcript), its campaign kept.
export class SeenPlay {
  campaign?: Campaign;
  add(one: { campaign: Campaign }): void { this.campaign = one.campaign; }
}
