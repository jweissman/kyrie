// When the engine has been asked nothing for a while: for what helps a life to come and nothing asked of it now, begun
// so that no press waits behind it (OR-13225). The rules every new world is drawn by, and the parses the site keeps of
// them, had been read between Play and the first press on a world made ahead, whose start reads neither.
export class EngineLull {
  static quiet = 2000;
  // Asked again and again without a pause, it comes all the same after so many of those.
  static readonly most = 5;
  private asked = 0;
  private answering = 0;
  // Something asked of the engine.
  heard(): void { this.asked++; }
  // Something it is answering, until it has: a start on a phone is longer in the answering than a lull, and what waits
  // for one had been begun in the midst of it, before the first press (OR-13481).
  under(): void { this.heard(); this.answering++; }
  answered(): void { this.heard(); this.answering--; }
  async come(): Promise<void> {
    for (let n = 0, at = -1; (this.answering || at !== this.asked) && n < EngineLull.most; n++) {
      at = this.asked;
      await new Promise(resolve => setTimeout(resolve, EngineLull.quiet));
    }
  }
}
