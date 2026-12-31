import { GoldWatch } from './gold-watch';
import type { HonestPlayer } from './honest-player';
import { Toward, type TowardRead } from './toward';

// What a life led by the page is held to by whoever leads it for something else (the night's met census): the gold's
// contract at every page of it, and how soon it is in an adventure.
export interface LedRead { broken: string[]; toward: TowardRead }
export class LedWatch {
  private readonly gold: GoldWatch;
  private readonly toward: Toward;
  constructor(private readonly h: HonestPlayer) {
    this.gold = new GoldWatch(h.s.campaign);
    this.toward = new Toward(h.s.campaign);
  }
  page(): void { this.gold.page(this.h.glanced); this.toward.page(); }
  // At the end of what it was led for; on a country the corpus is counted on it goes on toward an adventure from there.
  async read(seed: string, stopped?: string): Promise<LedRead> {
    const silent = stopped && !GoldWatch.said(this.h.glanced.glance) ? [`${stopped}, and no word of it`] : [];
    const broken = [...silent, ...GoldWatch.broken(this.gold.read(), this.gold.places.length)];
    if (Toward.counted(seed) && !stopped) { await this.toward.on(this.h); }
    return { broken, toward: this.toward.read };
  }
}
