import { EngineHost } from '../../web/engine/engine-host';
import type { CreationChoice } from '../../src/creation/creation-flow';
import { HonestPlayer } from './honest-player';
import { LedAgain } from '../../src/presentation/led-again';
import { Undertakings } from '../../src/presentation/undertakings';
import type { Glance } from '../../src/presentation/glance-types';
import type { Screen } from '../../src/presentation/screen-types';
import { AimCare } from '../../src/presentation/aim-care';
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
export interface Life { seed: string; standing: string; calling: string }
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
    await host.handle({ kind: 'set-out' });
    return { host, life: `${given?.seed ?? n}: ${standing} ${calling || 'heir'}, ${host.played!.campaign.module.id}` };
  }
  // One life followed for so many moves: the i-th of the sample, or one given (a seed the owner played: OR-8094).
  static async walk(i: number | Life, moves: number): Promise<Rounds> {
    const { host, life } = await this.begun(i), s = host.played!, c = s.campaign, h = new HonestPlayer(s);
    const places: string[] = [], marks: number[] = [];
    let stopped: string | undefined;
    const breaches: string[] = [];
    for (let n = 0; n < moves && c.running; n++) {
      places.push(c.world.one('at', 'party') ?? ''); marks.push(LedAgain.of(c).mark);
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
      installed: c.installations.map(i => i.id), breaches };
  }
  // The gold's contract at a turn (OR-8752; the owner's reframe of 19 December): with an aim followed, exactly one of
  // a witnessed gold step (step, gilded: its row drawn, and the one gold), a grave but led step (led: its row drawn,
  // and no gold), or a stated frontier (said); with none followed, none, but where one of the company is down, whose
  // care is gold aim or none (AimContinuity.unaimed, the lead's ruling of 2 December), or an aim is held, whose light
  // in the dark is (AimKindle, OR-8551). What breaks it, else nothing.
  static breach(c: Campaign, g: Glance, screen: Screen): string | undefined {
    const k = g.continuance, followed = Undertakings.followed(c), gold = g.acts.filter(a => a.continues);
    const drawn = k && 'witness' in k && g.acts.some(a => a.choice === k.witness);
    const owed = Undertakings.held(c).length > 0 || AimCare.down(c, screen).length > 0;
    if (!followed) { return k && !owed ? `no aim followed nor held, yet ${k.kind}` : undefined; }
    if (!k) { return `${followed.id} followed, and no step, lead nor frontier`; }
    if (k.kind === 'frontier') { return k.said?.trim() ? undefined : 'a frontier that says nothing'; }
    if (!drawn) { return `${k.kind} by ${k.witness}, which is not drawn`; }
    if (k.kind === 'led') { return gold.length ? `led by ${k.witness}, yet ${gold.length} gold` : undefined; }
    return gold.length === 1 && gold[0]!.choice === k.witness ? undefined
      : `${k.kind} by ${k.witness}, gold ${gold.map(a => a.choice).join(', ') || 'none'}`;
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
