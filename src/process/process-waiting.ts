import { LineIndex, type Objective, type Wanted, type Way, Bearing, ComputedRelations, EntityIndex, KyrObjectives,
  ModuleWriter, QueryIndex } from 'kyr-lang';
import { FictionalTime } from '../time/fictional-time';
import { ProcessActs } from './process-acts';
import { ProcessAhead } from './process-ahead';
import { ProcessBars } from './process-bars';
import type { ProcessChain } from './process-chain';
import { ProcessDays } from './process-days';
import { ProcessDues } from './process-due';
import { ProcessLinks } from './process-links';
import { ProcessMemo } from './process-memo';
import { ProcessNeeds, type Waited } from './process-needs';
import { ProcessSupplies } from './process-supplies';
import type { ProcessBar, ProcessDue, ProcessSource, ProcessSupply, ProcessWaits } from './process-view';

// What a process waits on as one world stands, each part worked out once for that world as it is first asked, and what
// it read noted again wherever it is used again (WorldMemo).
export class ProcessWaiting implements ProcessWaits {
  // way: which way its condition goes as it is met (ProcessNeeds.of).
  constructor(private readonly at: ProcessSource, private readonly of: Objective, private readonly way: Way) {}
  // Read as first asked, never as the process is made: every aim held is, only to be asked whether it is open.
  private get needs(): Waited { return ProcessNeeds.of(this.at.module, this.of, this.way); }
  private get player(): string { return this.at.playerActor ?? 'party'; }
  private once<T>(part: string, read: () => T): T {
    return ProcessMemo.once(this.at, `${this.of.id}|${this.player}|${part}`, read);
  }
  get calls(): readonly Wanted[] { return this.needs.calls; }
  // A number wanted (coin paid, an hour) is counted elsewhere, and is not said here to be come about; nor is one that
  // compares somebody still to be found (within(?w, hall)).
  get left(): readonly Wanted[] {
    const { world: w } = this.at;
    return this.once('left', () => this.calls.filter(c => this.uncounted(c) || w.test(c) === (c.way === 'down')));
  }
  private uncounted({ name, args }: Wanted): boolean {
    return !this.at.world.relates(name) || ComputedRelations.has(name) && args.some(a => a.startsWith('?'));
  }
  // Those, with where the things among them lie hidden, and what would bring its facts about: what an act is held
  // against (ProcessActs).
  get wanted(): readonly Wanted[] {
    return this.once('wanted', () => [...this.calls, ...this.hidden(), ...this.shown(), ...this.refusing()]);
  }
  // Whoever sells what it wants and will not deal with the company is first brought round (roles.kyr's brought_round):
  // herbs a coin on the herb-man's shelf, and he sour on mages, a mage sent for them had been led in and out of his
  // shop, and told for fifty pages that nothing in the town bore on it (OR-12491).
  private refusing(): Wanted[] {
    const { world: w } = this.at, sellers = new Set(this.supply.sold.flatMap(s => s.by ?? []));
    return (w.relates('refusesService') ? [...sellers] : [])
      .map(by => ({ ...ModuleWriter.call('refusesService', by, this.player), way: 'down' as const })).filter(c => w.test(c))
      .flatMap(c => [c, { ...ModuleWriter.call('sweetened', ...c.args), way: 'up' as const }]);
  }
  // Carried from one world to the next while nothing it read is written (WorldMemo). None while what is to be handed
  // over is said to lie somewhere: it is gone for there, as it is told (fetched).
  get chain(): ProcessChain | undefined {
    const { module } = this.at;
    return ProcessMemo.carried(this.at, `${this.of.id}|${this.player}|chain`, () => this.coin || this.fetched.length
      ? undefined
      : ProcessLinks.of(this.at, this.calls, ProcessActs.schemas(module, this.calls, false)));
  }
  get every(): ProcessChain {
    const { module } = this.at;
    return this.once('every', () => ProcessLinks.every(this.at, this.calls, ProcessActs.schemas(module, this.calls, false)));
  }
  get searched(): readonly string[] { return this.once('searched', () => this.hidden().map(c => c.args[1]!)); }
  // A thing it waits on that is hidden until something is found is first searched for where it is found: the
  // dead man's box, under the stone at the keep's door, had left the gold to go on into the keep and be lost there
  // (round 9, P).
  private hidden(): Wanted[] {
    const { world: w, module } = this.at;
    const things = this.calls.filter(c => c.name === 'carries' && !c.args.at(-1)!.startsWith('?'))
      .map(c => c.args.at(-1)!);
    const facts = w.related('revealedBy').filter(r => things.includes(r.args[0]!)).map(r => r.args[1]!)
      .filter(f => !w.test(ModuleWriter.call('knows', 'party', f)));
    return LineIndex.of(module.observations).teaching(facts).filter(o => o.place)
      .map(o => ({ ...ModuleWriter.call('searched', '?g', o.place!), way: 'up' as const }));
  }
  // A fact it waits on that is learned by seeing something come about (the marks on Neblalac's pillar read, and
  // so the Water-Wardens' history known: an observation whose condition is the pillar's state) is waited on through
  // what brings that about: reading the marks had been left unmarked, and the gold gone on to an empty sluice-niche
  // (round 11, T).
  private shown(): Wanted[] {
    const { world: w, module } = this.at, facts = this.unknown('party');
    return LineIndex.of(module.observations).teaching(facts).filter(o => o.when)
      .flatMap(o => ProcessNeeds.atoms(module, o.when))
      .filter(c => c.name !== 'knows' && !w.test(c))
      .map(c => ({ ...c, way: 'up' as const }));
  }
  private unknown(who: string): string[] {
    return this.calls.filter(c => c.name === 'knows' && !c.args.at(-1)!.startsWith('?')).map(c => c.args.at(-1)!)
      .filter(f => !this.at.world.test(ModuleWriter.call('knows', who, f)));
  }
  get facts(): readonly string[] { return this.once('facts', () => this.unknown(this.player)); }
  // Seen by an observation, told by a rule where it is heard, or read in a writing that reveals it.
  get learned(): readonly string[] {
    return this.once('learned', () => {
      const { world: w, module } = this.at, facts = this.facts;
      const { observations, rules } = module;
      const taught = [...LineIndex.of(observations).teaching(facts), ...LineIndex.of(rules).teaching(facts)]
        .flatMap(o => o.place ? [o.place] : []);
      const read = w.relates('reveals') ? w.related('reveals').filter(r => facts.includes(r.args[1]!))
        .flatMap(r => w.one('at', r.args[0]!) ?? []) : [];
      return [...taught, ...read];
    });
  }
  get barred(): readonly ProcessBar[] { return this.once('barred', () => ProcessBars.of(this.at, this.facts)); }
  get teachers(): readonly string[] {
    return this.once('teachers', () => ProcessBars.teachers(this.at, this.facts));
  }
  get supply(): ProcessSupply { return ProcessSupplies.of(this.at, this.of.id, this.calls); }
  get fetched(): readonly string[] {
    return this.once('fetched', () => ProcessSupplies.fetched(this.at, this.of, this.calls));
  }
  // Where the company is to have been, not yet come to: a1's cistern, sought down to its spring-head, named only the
  // cistern, and at its door nothing said the way in under the speaking door was the step (PB-16: the gold walker
  // stood there, its four the door's, unguided). None where its author says whom it is pursued toward: a place its
  // condition reads only ends it. The town's notice, to be asked of at the inn and over once its way in was come to,
  // had led out of the inn toward that way, and from the green back to the inn (OR-8125).
  get reached(): readonly string[] {
    return this.once('reached', () => this.whom() ? [] : this.calls.filter(c => c.name === 'been' && c.args.length === 2
      && !c.args[1]!.startsWith('?') && !this.done(c)
      && !this.at.world.test(ModuleWriter.call('been', c.args[0]!.startsWith('?') ? 'party' : c.args[0]!, c.args[1]!)))
      .map(c => c.args[1]!));
  }
  private whom(): boolean {
    const byId = EntityIndex.of(this.at.module.entities).byId;
    return !!this.of.toward?.some(id => !byId.get(id)?.space);
  }
  // For each call it waits on a rule or an act away: what of its own that would bring about. Done already, it
  // is no step: the workings found by the pit, the rooms that would have found them too (the cellar, the crypt) had
  // drawn the gold down into dens, from the way back up to the green the aim names.
  private done(c: Wanted): boolean {
    const brought = this.needs.toward.get(c);
    return !!brought?.length && brought.every(x => ProcessActs.holds(this.at.world, x));
  }
  // Short of coin: it reads the purse; or, by the day it ends on (the heir's creditor), the purse has not come to what
  // it wants then.
  get coin(): boolean {
    return this.once('coin', () => ProcessNeeds.parts(this.at.module, this.of.when)
      .some(p => ProcessNeeds.reads(p).some(c => c.name === 'quantity' && c.args[1] === 'gold'))
      || (this.due?.coin !== undefined && this.purse() < this.due.coin));
  }
  // To be over, it wants the purse to come to more: "You owe forty, and have thirty", never "You have the forty".
  get short(): boolean {
    return this.once('short', () => (this.due?.coin !== undefined && this.purse() < this.due.coin)
      || Bearing.asked(this.of.when, 'down', name => QueryIndex.of(this.at.module, name))
        .some(c => c.name === 'quantity' && c.args[1] === 'gold' && c.way === 'up'));
  }
  private purse(): number {
    const w = this.at.world;
    return w.measures('quantity') ? w.number(ModuleWriter.call('quantity', this.player, 'gold')) : 0;
  }
  get due(): ProcessDue | undefined {
    return ProcessDues.of(this.at.module, this.of.id, KyrObjectives.ending(this.of));
  }
  get opens(): number | undefined { return this.once('opens', () => ProcessDays.of(this.at, this.of)); }
  get comes(): number | undefined { return this.once('comes', () => ProcessAhead.of(this.at, this.of)); }
  get lapses(): number | undefined {
    return this.once('lapses', () => this.comes === undefined ? ProcessAhead.lost(this.at, this.of) : undefined);
  }
  through(by: number): number | undefined {
    return this.once(`through ${by}`, () => {
      const now = this.at.world.number(ModuleWriter.call('watch', 'clock')), { opens } = this;
      if (opens !== undefined && opens > now && opens < by && !FictionalTime.early(opens)) { return opens; }
      const comes = ProcessAhead.through(this.at, this.of, by), lapses = comes === undefined ? this.lapses : undefined;
      return lapses !== undefined && lapses < by ? lapses : comes;
    });
  }
}
