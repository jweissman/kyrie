import { GoldWatch } from './gold-watch';
import type { HonestPlayer } from './honest-player';
import { Toward, type TowardRead } from './toward';

// What a life led by the page is held to by whoever leads it for something else (the night's met census): the gold's
// contract at every page of it, and how soon it is in an adventure.
export interface LedRead { broken: string[]; toward: TowardRead }
export class LedWatch {
  static readonly unled = 'nothing led';
  // A step the page leads to, and why there was none: nothing led, or the walker's own refusal of the page.
  static async step(h: HonestPlayer): Promise<string | undefined> {
    try { return await h.step() ? undefined : this.unled; } catch (e) { return String(e).slice(0, 300); }
  }
  private readonly gold: GoldWatch;
  private readonly toward: Toward;
  constructor(private readonly h: HonestPlayer) {
    this.gold = new GoldWatch(h.s.campaign);
    this.toward = new Toward(h.s.campaign);
  }
  page(): void { this.gold.page(this.h.glanced); this.toward.page(); }
  // A life led for this alone, from where it stands till it is in an adventure (Toward), every page held to the gold's
  // contract on the way.
  async entered(): Promise<LedRead> {
    const refused = await this.toward.on(this.h, () => { this.page(); });
    const broken = GoldWatch.broken(this.gold.read(), this.gold.places.length);
    return { broken: [...broken, ...refused ? [refused] : []], toward: this.toward.read };
  }
  // At the end of what it was led for; on a country the corpus is counted on it goes on toward an adventure from there.
  // stopped: what it stopped at before then. The page leading nowhere is no breach where it says so; a page that cannot
  // be followed at all always is ("The page led round").
  async read(seed: string, stopped?: string): Promise<LedRead> {
    const silent = stopped === LedWatch.unled ? !GoldWatch.said(this.h.glanced.glance) && `${stopped}, and no word of it`
      : stopped;
    const broken = [...silent ? [silent] : [], ...GoldWatch.broken(this.gold.read(), this.gold.places.length)];
    const thrown = Toward.counted(seed) && !stopped ? await this.toward.on(this.h) : undefined;
    return { broken: [...broken, ...thrown ? [thrown] : []], toward: this.toward.read };
  }
}
