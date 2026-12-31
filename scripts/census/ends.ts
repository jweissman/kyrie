import '../../src/boot/preload';
import { ModuleWriter } from 'kyr-lang';
import { Undertakings } from '../../src/presentation/undertakings';
import type { CampaignEvent } from '../../src/record';
import type { CampaignView } from '../../src/campaign-view';
import { GoldRounds, type Life } from '../../test/support/gold-rounds';
import { HonestPlayer } from '../../test/support/honest-player';

// How the aims a life holds come to their ends (OR-13180): the sixteen led lives of the gold (GoldRounds.sample), each
// followed by the page's leads alone, and of every aim held before a move and not after it, how the acts' own records
// have it (AimsConcluded): met, lapsed, or led on; or nothing (unsaid), where the page can say no more than "Your aim
// is over", and the pages of what the company means to do drop it. Of each unsaid: the move, the acts, the aim with its
// condition, and followed, where it was the one followed.
//   bun scripts/census/ends.ts [--moves=80] [--from=0] [--lives=16]   (a life to a line, as JSON; then the sums)
export type How = 'met' | 'lapsed' | 'put-off' | 'led-on' | 'unsaid';
export interface Ended { move: number; aim: string; how: How; acts: string[]; when: string; followed?: true }
export interface Ends { life: string; moves: number; ended: Ended[]; stopped?: string }
export class AimEnds {
  // Of the aims held before, those held no more, each as the acts since have it.
  static of(held: ReturnType<typeof Undertakings.held>, now: ReadonlySet<string>, events: readonly CampaignEvent[],
    at: { move: number; followed?: string | undefined }): Ended[] {
    return held.filter(o => !now.has(o.id)).map(o => {
      const how = events.flatMap(e => e.consequences ?? [])
        .flatMap(c => c.kind === 'aim' && c.aim === o.id ? [c.ended] : []).at(-1) ?? 'unsaid';
      return { move: at.move, aim: o.id, how, acts: events.map(e => e.action), when: this.when(o),
        ...at.followed === o.id ? { followed: true as const } : {} };
    });
  }
  private static when(o: ReturnType<typeof Undertakings.held>[number]): string {
    return `${ModuleWriter.predicate(o.when)}${o.until ? ` until ${ModuleWriter.predicate(o.until)}` : ''}`;
  }
  static async life(life: Life, moves: number): Promise<Ends> {
    const { host, life: name } = await GoldRounds.begun(life), s = host.played!, c: CampaignView = s.campaign;
    const h = new HonestPlayer(s), ended: Ended[] = [];
    let move = 0, stopped: string | undefined;
    for (; move < moves && s.campaign.running && !stopped; move++) {
      const held = Undertakings.held(c), followed = Undertakings.followed(c, held)?.id, from = c.history.length;
      try { if (!await h.step()) { stopped = 'nothing led'; } } catch (e) { stopped = String(e).slice(0, 160); }
      const still = new Set(Undertakings.held(c).map(o => o.id));
      ended.push(...this.of(held, still, c.history.slice(from), { move, followed }));
    }
    return { life: name, moves: move, ended, ...stopped ? { stopped } : {} };
  }
  static sums(lives: readonly Ends[]): Record<How, number> {
    const sums = { met: 0, lapsed: 0, 'put-off': 0, 'led-on': 0, unsaid: 0 };
    for (const e of lives.flatMap(l => l.ended)) { sums[e.how]++; }
    return sums;
  }
  private static asked(args: readonly string[], of: string, or: number): number {
    return Number(args.find(a => a.startsWith(`--${of}=`))?.split('=')[1] ?? or);
  }
  static async main(args: readonly string[]): Promise<void> {
    const from = this.asked(args, 'from', 0), lives: Ends[] = [];
    for (const life of GoldRounds.sample.slice(from, from + this.asked(args, 'lives', 16))) {
      lives.push(await this.life(life, this.asked(args, 'moves', 80)));
      console.log(JSON.stringify(lives.at(-1)));
    }
    console.log(JSON.stringify(this.sums(lives)));
  }
}
if (import.meta.main) { await AimEnds.main(process.argv.slice(2)); process.exit(0); }
