import type { Campaign } from '../campaign/campaign';
import { PlayerFrame } from '../presentation/player-frame';

// The frame after a command (Commanded.projection), worked out the first time a client asks for it and the same frame
// for every client after (OR-8695: one projection per command).
export class CommandProjection {
  private frame?: PlayerFrame;
  constructor(private readonly campaign: Campaign) {}
  of(): PlayerFrame { return this.frame ??= PlayerFrame.of(this.campaign); }
}
