import type { Campaign } from '../../src/campaign/campaign';
import { GoldSaid } from '../../src/presentation/gold-said';
import type { Glance } from '../../src/presentation/glance-types';
import { LedAgain } from '../../src/presentation/led-again';
import type { Screen } from '../../src/presentation/screen-types';
import { Undertakings } from '../../src/presentation/undertakings';
import { GoldBreach } from './gold-breach';
import { GoldPeeks, type Peek } from './gold-peeks';
import type { Glanced } from './glanced';
import { WaysShown } from './ways-shown';

// The gold's contract over a life led by the page, whoever leads it (GoldRounds' lives; the night's met census, whose
// sixteen are walked for what they meet): each page read before its move is made, and what was found of the whole.
// What each reading is, GoldRounds' own head says.
export interface GoldRead { rounds: string[]; breaches: string[]; lost: string[]; turned: string[]; peeks: Peek[];
  judged: number }
export class GoldWatch {
  readonly places: string[] = [];
  private readonly marks: number[] = [];
  private readonly breaches: string[] = [];
  private readonly frontiers: (string | undefined)[] = [];
  private readonly lost = new Set<string>();
  private readonly turned: string[] = [];
  private readonly peeks = new GoldPeeks();
  private judged = 0;
  private tired = false;
  private was: ReturnType<typeof GoldBreach.led> | undefined;
  constructor(private readonly c: Campaign) {}
  // The page as it stands, before it is answered.
  page(glanced: Glanced): void {
    const { c, places, marks, was } = this, n = places.length, { glance, screen } = glanced, k = glance.continuance;
    places.push(c.world.one('at', 'party') ?? '');
    marks.push(LedAgain.of(c).mark);
    this.peeks.turn(c, glanced);
    this.frontiers.push(k?.kind === 'frontier' ? k.said ?? '' : undefined);
    this.judged += Undertakings.followed(c) ? 1 : 0;
    const broke = [GoldWatch.breach(c, glance, screen), was && GoldBreach.denied(c, was, glance)];
    this.breaches.push(...broke.flatMap(b => b ? [`move ${n} at ${places.at(-1)}: ${b}`] : []));
    for (const way of WaysShown.lost(glanced)) { this.lost.add(`${places.at(-1)}: ${way}`); }
    const weary = !!glance.need?.includes('Weary');
    const back = weary && !this.tired ? undefined : GoldWatch.back(glance, was, { places, marks });
    this.tired = weary;
    this.turned.push(...back ? [`move ${n}: ${back}`] : []);
    this.was = GoldBreach.led(c, glance);
  }
  read(): GoldRead {
    const { places, marks, breaches, frontiers, lost, turned, peeks, judged } = this;
    return { rounds: GoldWatch.rounds(places, marks), breaches: [...breaches, ...GoldWatch.stalls(frontiers, marks)],
      lost: [...lost], turned, peeks: peeks.found, judged };
  }
  // What is held at none of any life: every round, breach and second room looked into and left (GoldPeeks.twice); and a
  // life whose gold was judged at none of its moves, which is no witness (OR-13829).
  static broken(r: Pick<GoldRead, 'rounds' | 'breaches' | 'peeks' | 'judged'>, moves: number): string[] {
    return [...r.rounds, ...r.breaches, ...GoldPeeks.twice(r.peeks),
      ...r.judged ? [] : [`its gold was judged at none of its ${moves} moves`]];
  }
  // Where nothing is led: said, where the page says what stands (a frontier) or that nothing is left to lead
  // (GoldSaid.quiet); else a silent stop, never a truthful one.
  static said(g: Glance): boolean { return g.continuance?.kind === 'frontier' || !!g.need?.includes(GoldSaid.quiet); }
  // Gone in by the gold, and led straight out again by it with nothing done between (OR-10863; impatient-presser-v3-4,
  // P78 and P79: the hall's gold to the long haulage, the long haulage's back to the hall). Not where the company grew
  // weary on the way, and the bed is where it set out from: a need come on since is a reason of its own (tazegoze's
  // cleric, the green a watch from the shrine).
  private static back(g: Glance, was: { gold?: string; at: string } | undefined,
    { places, marks }: { places: string[]; marks: number[] }): string | undefined {
    const gold = g.acts.find(a => a.continues), here = places.at(-1)!;
    const by = was?.gold && here !== was.at && marks.at(-1) === marks.at(-2) ? was : undefined;
    const to = by && /^go\([^,]+,([^)]+)\)/.exec(gold?.command ?? '')?.[1];
    return by && to === by.at ? `the gold led from ${by.at} to ${here} and straight back` : undefined;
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
    return [...out, ...this.cycles(moves)];
  }
  // And round a longer cycle (OR-8094; impatient-presser-v3-3, P112: the haulage way, the shaft bottom, the ore bin and
  // back): the same move, from one place to another, taken a third time with the story unmoved between.
  static cycles(moves: { from: string; to: string; mark: number }[]): string[] {
    const taken = new Map<string, number>(), out: string[] = [];
    for (const m of moves) {
      const key = `${m.from}>${m.to}@${m.mark}`, n = (taken.get(key) ?? 0) + 1;
      taken.set(key, n);
      if (n === this.returns) { out.push(`${m.from} > ${m.to}, a third time round`); }
    }
    return out;
  }
}
