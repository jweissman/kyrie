import { EngineHost } from '../../web/engine/engine-host';
import type { CreationChoice } from '../../src/creation/creation-flow';
import { HonestPlayer } from './honest-player';
import { LedAgain } from '../../src/presentation/led-again';
import type { Glance } from '../../src/presentation/glance-types';
import type { Screen } from '../../src/presentation/screen-types';
import { GoldBreach } from './gold-breach';
import type { Campaign } from '../../src/campaign/campaign';

// The gold followed over many lives (OR-2430): twenty lives on s0 made as creation makes them (test/small/opening-
// drawn's sample: presenting, standing and calling by turns), each followed by the page's leads alone (HonestPlayer)
// for so many moves. What is read is whether the gold ever goes round: two places between which the company is led
// back and forth more than twice with nothing happened between (LedAgain's mark), or the page leading with nothing and
// saying nothing of why (a frontier said, "Nothing more of the barrow is open to the company as it stands", is true).
// installed: the modules the life's world holds at its end (an adventure entered is installed: Frontier.province).
// breaches: each turn where the gold broke its contract (see breach).
export interface Rounds {
  life: string; places: string[]; rounds: string[]; stopped?: string; installed: string[]; breaches: string[] }
// opening: the stock opening asked for, where a life the owner played began in one its seed no longer draws (owner10's
// oubliette, since the hole is drawn beside it: OR-7913).
export interface Life { seed: string; standing: string; calling: string; opening?: string }
export class GoldRounds {
  static readonly seed = 's0';
  static readonly callings = ['warrior', 'mage', 'thief', 'monk', 'ranger'];
  static readonly standings = ['hero', 'commoner', 'hero', 'aristocrat', 'hero', 'commoner', 'prince'];
  // The i-th life of the sample, begun.
  static async begun(i: number | Life): Promise<{ host: EngineHost; life: string }> {
    const host = new EngineHost(() => undefined), choose = (step: CreationChoice, value: string) =>
      host.handle({ kind: 'creation', step, value });
    const n = typeof i === 'number' ? i : 0, given = typeof i === 'number' ? undefined : i;
    await host.handle({ kind: 'world', seed: given?.seed ?? this.seed });
    await host.handle({ kind: 'creation' });
    const presenting = ['she', 'he', 'they'][n % 3]!, standing = given?.standing ?? this.standings[n % this.standings.length]!;
    await choose('presenting', presenting);
    if (standing !== 'hero') { await choose('standing', standing); }
    // A house's heir takes its one calling, not asked.
    const calling = standing === 'aristocrat' ? '' : given?.calling ?? this.callings[n % this.callings.length]!;
    if (calling) { await choose('calling', calling); }
    await host.handle({ kind: 'set-out', ...given?.opening ? { opening: given.opening } : {} });
    return { host, life: `${given?.seed ?? n}: ${standing} ${calling || 'heir'}, ${host.played!.campaign.module.id}` };
  }
  // One life followed for so many moves: the i-th of the sample, or one given (a seed the owner played: OR-8094).
  static async walk(i: number | Life, moves: number): Promise<Rounds> {
    const { host, life } = await this.begun(i), s = host.played!, c = s.campaign, h = new HonestPlayer(s);
    const places: string[] = [], marks: number[] = [];
    let stopped: string | undefined;
    const breaches: string[] = [], frontiers: (string | undefined)[] = [];
    for (let n = 0; n < moves && c.running; n++) {
      places.push(c.world.one('at', 'party') ?? ''); marks.push(LedAgain.of(c).mark);
      const k = h.glanced.glance.continuance;
      frontiers.push(k?.kind === 'frontier' ? k.said ?? '' : undefined);
      const broke = this.breach(c, h.glanced.glance, h.glanced.screen);
      if (broke) { breaches.push(`move ${n} at ${places.at(-1)}: ${broke}`); }
      try {
        // Nothing led, with no frontier said (what stands, what is needed): a silent stop, never a truthful one.
        if (!(await h.step())) {
          stopped = h.glanced.glance.continuance?.kind === 'frontier' ? undefined : h.log.at(-1);
          break;
        }
      } catch (e) { stopped = (e as Error).message; break; }
    }
    return { life, places, rounds: this.rounds(places, marks), ...stopped ? { stopped } : {},
      installed: c.installations.map(i => i.id), breaches: [...breaches, ...this.stalls(frontiers, marks)] };
  }
  // The gold's contract at a turn (GoldBreach: kept apart, so that a fragment's spec reads it without the worlds this
  // file begins).
  static breach(c: Campaign, g: Glance, screen: Screen): string | undefined { return GoldBreach.of(c, g, screen); }
  // A stall, the contract's over turns (OR-8840): the same frontier said a long run of turns running while nothing
  // done changed the story (LedAgain's mark), whatever the company was led or wandered meanwhile: two page-lead lives
  // had stood 75 and 82 turns on "it wants lore", the steward who would read the grant never led. Each run, once.
  static readonly stall = 20;
  static stalls(frontiers: (string | undefined)[], marks: number[]): string[] {
    const out: string[] = [];
    for (let n = 0, run = 0; n < frontiers.length; n++) {
      const said = frontiers[n], same = n > 0 && said === frontiers[n - 1] && marks[n] === marks[n - 1];
      run = said === undefined ? 0 : same ? run + 1 : 1;
      if (run === this.stall) { out.push(`move ${n}: a frontier stood ${this.stall} turns, the story unmoved: ${said}`); }
    }
    return out;
  }
  // Each pair of places the company went back and forth between more than twice running, the story unmoved: led
  // from one to the other, and back three times over (once round is the page's own allowance: LedAgain, CompanyRecall
  // .idle; a weary commoner's journey to the barrow stopped at the stones, and the store she earns her living at led
  // back to, once).
  static readonly returns = 3;
  static rounds(places: string[], marks: number[]): string[] {
    const moves = places.flatMap((p, n) => n && p !== places[n - 1]
      ? [{ from: places[n - 1]!, to: p, mark: marks[n]! }] : []);
    const out: string[] = [];
    for (let n = 0, run = 1; n < moves.length; n++) {
      const [a, b] = [moves[n - 1], moves[n]!];
      run = a && a.from === b.to && a.to === b.from && a.mark === b.mark ? run + 1 : 1;
      if (run === this.returns + 1) { out.push(`${b.from} <> ${b.to}`); }
    }
    return out;
  }
}
