// The journey apart from its leg (OR-8443), against the warm world the golden walk leaves:
//   the elementary move: the act's journey reckoned (Journey.of), the company departed and arrived, the act's own
//   changes made (HostTransitions.apply), each pure of the world, in microseconds; and the act grounded for its id;
//   a headless party: the company advanced leg by leg by the campaign alone (Campaign.execute: no session, frame or
//   telling), its legs taken apart as the walk's are;
//   the move against the world's size: the world grown by facts of the relation the move writes, and of another;
//   many journey commitments: N parties placed at the walk's places, each advanced one leg, one at a time and all in
//   one transaction, and the rules the world asks after them.
import type { World, Change } from 'kyr-lang';
import { ModuleWriter } from 'kyr-lang';
import type { Campaign } from '../../src/campaign/campaign';
import type { Operator } from '../../src/campaign/planner';
import { Journey } from '../../src/campaign/journey';
import { HostTransitions } from '../../src/campaign/host-transitions';
import { CampaignTick } from '../../src/campaign/campaign-tick';
import { Itineraries } from '../../src/presentation/itinerary';
import type { JourneyLedger, Charge } from './journey-ledger';

type Legs = { ms: number; charges: Map<string, Charge> }[];
type Report = (legs: Legs, methods: boolean) => string[];
interface Way { passage: string; from: string; to: string }

export class JourneyElementary {
  constructor(private readonly campaign: Campaign, private readonly ledger: JourneyLedger,
    private readonly report: Report, private readonly ways: readonly Way[]) {}
  // The median of a run of one operation, in microseconds, after it has been run warm.
  static micro(reps: number, f: () => unknown): number {
    for (let i = 0; i < Math.min(reps, 200); i++) { f(); }
    const times: number[] = [];
    for (let i = 0; i < reps; i++) { const t = performance.now(); f(); times.push(performance.now() - t); }
    times.sort((a, b) => a - b);
    return 1000 * times[Math.floor(times.length / 2)]!;
  }
  private static us(n: number): string { return n < 10 ? `${n.toFixed(2)} µs` : `${n.toFixed(1)} µs`; }
  private static at(kind: 'assert' | 'retract', g: string, place: string): Change {
    return { kind, call: ModuleWriter.call('at', g, place) };
  }
  private get company(): string { return this.campaign.playerActor ?? 'party'; }
  // A way the company can take where it stands, its act grounded.
  private go(): { id: string; op: Operator } {
    const id = this.campaign.offered().find(o => o.id.startsWith('go('))?.id;
    if (!id) { throw new Error('No way offered where the walk ends'); }
    const op = (this.campaign as unknown as { action(id: string, via: object): Operator }).action(id, {});
    return { id, op };
  }
  elementary(): string[] {
    const world = this.campaign.world, { id, op } = this.go(), company = this.company;
    const from = world.one('at', company)!, to = op.success.find(c => c.kind === 'assert' && c.call.name === 'at')
      ?.call.args[1] ?? from;
    const schema = (this.campaign as unknown as { operators: { schema(o: Operator): Operator | undefined } })
      .operators.schema(op);
    const write = JourneyElementary.micro(20000, () => world.apply([JourneyElementary.at('retract', company, from),
      JourneyElementary.at('assert', company, to)]));
    const reckon = JourneyElementary.micro(20000, () => Journey.of(world, op, company, 2));
    const move = this.moved();
    const acted = JourneyElementary.micro(5000, () => HostTransitions.apply(world, op, schema, true));
    const grounded = JourneyElementary.micro(300,
      () => (this.campaign as unknown as { action(id: string, via: object): Operator }).action(id, {}));
    const offered = JourneyElementary.micro(30, () => this.campaign.offered());
    const facts = world.view.relations.length, ats = world.related('at').length;
    return ['## The elementary move, against the warm world', '',
      `The world as the walk ends: ${facts} facts (${ats} of them where things are, \`at\`), `
      + `${world.module.rules?.length ?? 0} rules; the way ${id}`, '',
      '| Operation | median |', '|---|---|',
      `| the company's place written (\`at\` retracted and asserted, one World.apply) | ${JourneyElementary.us(write)} |`,
      `| the act's journey reckoned (Journey.of) | ${JourneyElementary.us(reckon)} |`,
      `| the company departed and arrived (Journey.depart, Journey.arrived) | ${JourneyElementary.us(move)} |`,
      `| the act's own changes made (HostTransitions.apply) | ${JourneyElementary.us(acted)} |`,
      `| the act grounded for its id (Campaign.action) | ${JourneyElementary.us(grounded)} |`,
      `| every act offered where it stands (Campaign.offered) | ${JourneyElementary.us(offered)} |`];
  }
  // The company departed and arrived, pure of the warm world, a median in µs.
  moved(): number {
    const world = this.campaign.world, leg = Journey.of(world, this.go().op, this.company, 2)!;
    return JourneyElementary.micro(20000, () => Journey.arrived(Journey.depart(world, leg), leg));
  }
  // The company advanced by the campaign alone, between the walk's places furthest apart from where it stands.
  async headlessLegs(legs = 40): Promise<{ legs: Legs; start: string; far?: string; stopped: string }> {
    const copy = this.campaign.copy(), places = [...new Set(this.ways.map(w => w.to))], done: Legs = [];
    const start = copy.world.one('at', this.company)!, far = places
      .map(p => [p, Itineraries.plan(copy, p)?.legs.length ?? 0] as const)
      .filter(([, n]) => n >= 2).sort((a, b) => b[1] - a[1])[0]?.[0];
    let toward = far, stopped = far ? '' : 'no place of the walk two legs or more away';
    while (toward && done.length < legs && !stopped) {
      const plan = Itineraries.plan(copy, toward);
      if (!plan?.legs.length) { stopped = `no way planned to ${toward}`; break; }
      for (const leg of plan.legs) {
        stopped = await this.leg(copy, leg, done);
        if (stopped || done.length >= legs) { break; }
      }
      toward = toward === far ? start : far;
    }
    return { legs: done, start, ...far ? { far } : {}, stopped };
  }
  // One leg by the campaign alone, its parts taken (the ledger): why it could not be taken, if it could not.
  private async leg(copy: Campaign, leg: Way, done: Legs): Promise<string> {
    const id = `go(${this.company},${leg.passage},${leg.from},${leg.to})`, t = performance.now();
    this.ledger.begin();
    try {
      await copy.crossing.travelling(leg.to, () => Promise.resolve(copy.execute(id))); copy.closeCommand();
      return '';
    } catch (e) { return `${id}: ${(e as Error).message.slice(0, 80)}`; } finally {
      done.push({ ms: performance.now() - t, charges: this.ledger.end() });
    }
  }
  async headless(): Promise<string[]> {
    const { legs, start, far, stopped } = await this.headlessLegs();
    return ['## A headless party: the company advanced by the campaign alone', '',
      `Between ${start} and ${far ?? 'nowhere'}, each leg Campaign.execute of its way's act (the watches, the rules, `
      + `the world's processes, the projection), no session, frame, attention or telling`
      + `${stopped ? `; stopped: ${stopped}` : ''}`, '', ...legs.length ? this.report(legs, false) : []];
  }
  // The world grown by n facts of a relation, each a fact of it held already with a first argument of its own.
  private static grown(world: World, relation: string, n: number): World {
    const like = world.related(relation)[0];
    if (!like || !n) { return world; }
    return world.apply(Array.from({ length: n }, (_, i) => ({ kind: 'assert' as const,
      call: ModuleWriter.call(relation, `bench_${relation}_${i}`, ...like.args.slice(1)) })));
  }
  scaling(): string[] {
    const world = this.campaign.world, company = this.company, from = world.one('at', company)!;
    const to = this.ways.find(w => w.to !== from)?.to ?? from;
    const move = [JourneyElementary.at('retract', company, from), JourneyElementary.at('assert', company, to)];
    const other = [...new Set(world.view.relations.map(r => r.name))]
      .map(name => [name, world.related(name).length] as const).filter(([n]) => n !== 'at').sort((a, b) => b[1] - a[1])[0]![0];
    const lines = ['## The move against the world\'s size', '',
      `The company's place written (one World.apply), the world grown by facts of \`at\` (the relation the move `
      + `writes) and of \`${other}\` (the largest other)`, '',
      '| facts added | `at` grown | another grown |', '|---|---|---|'];
    for (const n of [0, 3000, 30000, 300000]) {
      const at = JourneyElementary.grown(world, 'at', n), elsewhere = JourneyElementary.grown(world, other, n);
      lines.push(`| ${n} | ${JourneyElementary.us(JourneyElementary.micro(3000, () => at.apply(move)))} | `
        + `${JourneyElementary.us(JourneyElementary.micro(3000, () => elsewhere.apply(move)))} |`);
    }
    return lines;
  }
  // N parties at the walk's places, each set on one of its ways: the world they stand in, and their moves.
  private parties(n: number): { placed: World; moves: Change[][] } {
    const ways = Array.from({ length: n }, (_, i) => ({ party: `bench_party_${i}`, ...this.ways[i % this.ways.length]! }));
    const placed = this.campaign.world.apply(ways.map(w => JourneyElementary.at('assert', w.party, w.from)));
    const moves = ways.map(w => [JourneyElementary.at('retract', w.party, w.from),
      JourneyElementary.at('assert', w.party, w.to)]);
    return { placed, moves };
  }
  // N parties advanced one leg each in one transaction: µs a commitment.
  committed(n: number): number {
    const { placed, moves } = this.parties(n), all = moves.flat();
    return JourneyElementary.micro(Math.max(5, Math.floor(20000 / n)), () => placed.apply(all)) / n;
  }
  // Advanced one at a time (a world each) and all at once; then the world's rules asked once over the world they
  // leave (CampaignTick.rules, on a copy of the campaign), against once over the world before they moved.
  commitments(): string[] {
    const lines = ['## Many journey commitments advanced at once', '',
      'N parties placed on the walk\'s ways, each moved one leg: one transaction each (a world each, in turn) and one '
      + 'for all; then one pass of the world\'s rules over the world they leave, against one over the world as it was',
      '', '| N | each in turn, a commitment | all in one, a commitment | the rules after, a pass (none moved) |',
      '|---|---|---|---|'];
    for (const n of [1, 10, 100, 1000, 10000]) {
      const { placed, moves } = this.parties(n);
      const each = JourneyElementary.micro(Math.max(5, Math.floor(20000 / n)),
        () => moves.reduce((w, m) => w.apply(m), placed)) / n;
      lines.push(`| ${n} | ${JourneyElementary.us(each)} | ${JourneyElementary.us(this.committed(n))} | `
        + `${this.rules(placed, placed.apply(moves.flat()))} |`);
    }
    return lines;
  }
  private rules(placed: World, moved: World): string {
    try {
      this.pass(placed, placed);
      return `${this.pass(placed, moved).toFixed(2)} ms (${this.pass(placed, placed).toFixed(2)} ms)`;
    } catch (e) { return `failed: ${(e as Error).message.slice(0, 60)}`; }
  }
  // One pass of the world's rules over a world, on a copy of the campaign holding the world before it.
  private pass(before: World, world: World): number {
    const copy = this.campaign.copy(); copy.commitWorld(before); copy.commitWorld(world);
    const t = performance.now(); CampaignTick.rules(copy, []); return performance.now() - t;
  }
  async all(): Promise<string[]> {
    return [...this.elementary(), '', ...await this.headless(), '', ...this.scaling(), '', ...this.commitments()];
  }
}
