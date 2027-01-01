import type { CampaignEvent } from '../record/command-event';
import { Membership } from './membership'; import { Happenings, type Happening } from './happening';
import type { Operators } from './operators';
import { FictionalTime, type Night } from '../time/fictional-time';
import { Calendar, type CalendarStart } from '../time/calendar';
import { Expressions } from '../rules/expressions';
import { RandomStreams } from '../rules/random-streams';
import { Agency } from './agency';
import { ActionTime } from '../time/action-time'; import { EventDelta } from '../record/event-delta';
import { Planner } from './planner';
import { Endings, ModuleLine, ModuleWriter, World, KeyedReads, Reads, WorldReads, type Call, type Change, type LineMark,
  type Module, type Operator, type Predicate, type WorldRule, type WorldState, KyrObservations } from 'kyr-lang';
import { Anchoring } from './anchoring';
import { Journey } from './journey';
import { Consequences } from './consequences'; import type { Done } from './handed-on';
import { RuleWakes } from './rule-wakes';
import { RulePass, type Wakes, type Asleep } from './rule-pass';
import { RuleHolds, type Held } from './rule-holds';
import { RuleTimers, type Timer } from './rule-timers';
import { BegunRules } from './begun-rules';
import { RuleTelling, type RuleTold } from './rule-telling'; import { OneStory } from './one-story';
import type { CampaignDefinition } from './definition';
import type { CreatureStore } from '../creature-store';

// found: what its Requires found of what it writes, as it was begun (Operator.found).
export interface PendingAction { action: string; until: number; found?: Record<string, string> }
// What a rule found idle is held to (see CampaignTick.instances): all its condition reads, by name; the keys it is held
// idle by (KeyedReads), and their stamps where it was found so; the part of its condition it is held idle by, where one
// keeps it from holding alone (RuleHolds); the module it was found idle in, weakly: a rule not asked again since a
// module was joined (a placement taken up, a country drawn) had kept the module it was found idle in, and every index
// made of it, alive for the rest of the game (OR-2401); and that module's mark in its line, which holds nothing of it
// and is known still once it is gone (ModuleLine).
// timer: where it is held to a reading of the clock, when that lets it hold (RuleTimers).
interface Idle {
  reads: string[]; held?: string[]; part?: Predicate; stamped?: number[]; module?: WeakRef<Module>; mark?: LineMark;
  timer?: Timer;
}
// What the settling of the world's rules asks of whoever runs them (CampaignTick.rules; OR-11898): the world, its bound
// rules, and a firing's world taken as the host's own, whoever it paid paid (commitPaid). The clock and the watch's
// dice are facts of the world by then (CampaignTick.clock). Who plays, and what they were told, are asked only where
// somebody does: with nobody playing, no rule is heard, and one that waits on the company waits.
export interface RuleHost {
  readonly world: World; readonly module: Module; readonly playerActor?: string | undefined;
  readonly partyIds?: readonly string[];
  readonly tickState?: { readonly current: RuleTold };
  readonly history?: readonly CampaignEvent[];
  // done: the act or the rule whose world it is, where one is, by which a thing it hands on is kept (HandedOn).
  commitPaid(world: World, done?: Done): void;
}
export interface TickHost extends RuleHost {
  readonly playerActor: string | undefined;
  readonly operators: Operators;
  readonly tickState: { definition: CampaignDefinition; creatures: CreatureStore;
    current: { seed: string; elapsed: number; minutes?: number; world: WorldState;
      pending?: Record<string, PendingAction>; waiting?: Record<string, number>; told?: string[];
      standing?: Record<string, number>; luck?: string } };
  applyAction(action: Operator, success?: boolean): void; refreshProjection(): void; recordObservations(): void;
  commitWorld(world: World): void;
}
// What a pass over the rules adds to and is asked in: what is told, the world as its watch began, the command's page.
// joined: what a placement is caught up in, of which the watch has asked what held before it (see caughtUp).
interface Asked { began: World; since?: World; page?: OneStory | undefined;
  joined?: { own: ReadonlySet<WorldRule>; stood: World } | undefined }
interface Passed extends Asked { happenings: Happening[] }
// seen: whether the company perceived it as it happened (it was where the company was, or came or went from there,
// and the company noticed them in the light).
export interface TickDecision {
  actor: string; goal: string; action: string; plan: string[]; elapsed: number; changes: string[]; seen?: boolean;
}
// rivals: for an ending, the others that held as it was reached and could have been reached instead (see
// EndingOrder.rivals).
export type { Happening } from './happening';

// One watch of the world after the player's action: every NPC acts or continues what it is doing, then each rule
// fires once in authored order. A rule with ?variables fires once for every binding that satisfies it.
export class CampaignTick {
  // Whoever watches the rules fire, for a review of a journey (src/cli/review-observer.ts): each rule's id, with its
  // binding's instance, and what it changed, in the words of CampaignEvent.changes. Unset in play: nothing is kept.
  static witness?: (rule: string, changes: string[]) => void;
  // The clock after a watch passes: its reading, dark() from nine in the evening until six in the morning, and the
  // watch's die (dice(clock), 1 to 100, drawn from the campaign's seed) for whatever is left to chance: a wandering
  // band on a road, the weather turning.
  static readonly seasons = ['spring', 'summer', 'autumn', 'winter'];
  static clock(world: World, { elapsed, seed, calendar, night: hours }: { elapsed: number; seed: string;
    calendar?: CalendarStart; night?: Night }): Change[] {
    const night: Change[] = world.module.relations.some(r => r.name === 'dark')
      ? [{ kind: FictionalTime.dark(elapsed, hours) ? 'assert' : 'retract', call: ModuleWriter.call('dark') }] : [];
    // How long until the hours a company waits for: first light, a night's sleep, dark, the day's next turn.
    const until: [string, number][] = [['untilLight', FictionalTime.untilLight(elapsed, hours)],
      ['untilMorning', FictionalTime.untilMorning(elapsed)], ['untilDark', FictionalTime.untilDark(elapsed, hours)],
      ['untilTurn', FictionalTime.untilTurn(elapsed)]];
    until.push(['hour', FictionalTime.hour(elapsed)], ['day', FictionalTime.day(elapsed)],
      ['nightCount', FictionalTime.nightOf(elapsed)]);
    for (const [name, watches] of until) {
      if (world.module.measures.some(m => m.name === name)) {
        night.push({ kind: 'set', call: ModuleWriter.call(name, 'clock'), value: ModuleWriter.number(watches) });
      }
    }
    if (calendar && world.module.measures.some(m => m.name === 'season')) {
      night.push({ kind: 'set', call: ModuleWriter.call('season', 'clock'),
        value: ModuleWriter.number(this.seasons.indexOf(Calendar.date(calendar, elapsed).season) + 1) });
    }
    for (const [die, at] of [['dayDice', FictionalTime.day(elapsed)], ['dice', elapsed]] as const) {
      if (!world.module.measures.some(m => m.name === die)) { continue; }
      night.push({ kind: 'set', call: ModuleWriter.call(die, 'clock'),
        value: ModuleWriter.number(new Expressions(RandomStreams.key(seed, die, at)).number('1d100')) });
    }
    return [{ kind: 'set', call: ModuleWriter.call('watch', 'clock'), value: ModuleWriter.number(elapsed) }, ...night];
  }
  // only: those of a placement taken up late, caught up alone (see caughtUp).
  static npcs(host: TickHost, decisions: TickDecision[], only?: ReadonlySet<string>) {
    const { definition, current } = host.tickState;
    // The creatures' facts are projected again before anyone chooses after someone has acted, not before everyone.
    let acted = decisions.length + 1;
    for (const actor of definition.actors.filter(a => !a.player && (!only || only.has(a.id)))) {
      if (acted !== decisions.length) { host.refreshProjection(); acted = decisions.length; }
      const pending = current.pending?.[actor.id];
      if (pending) {
        if (current.elapsed < pending.until) { continue; }
        delete current.pending![actor.id];
        const action = host.operators.begun(pending);
        // An undertaking whose conditions no longer hold when its time is up is obstructed: its authored failure
        // (the aftermath of a broken rite, a wasted journey) happens instead.
        if (action && Planner.applicable(host.world, action)) { this.act(host, decisions, { actor: actor.id, goal: 'continuing', action, plan: [] }); }
        else if (action) { this.act(host, decisions, { actor: actor.id, goal: 'obstructed', action, plan: [] }, false); }
        continue;
      }
      const choice = Agency.choose(host.world, actor, host.operators, current);
      if (!choice) { continue; }
      const duration = ActionTime.of(choice.action, host.world);
      if (duration > 1) {
        (current.pending ??= {})[actor.id] = Agency.begun(choice.action, current.elapsed + duration - 1);
        continue;
      }
      const plan = choice.plan.actions;
      this.act(host, decisions, { actor: actor.id, goal: choice.goal, action: choice.action, plan });
    }
  }
  private static act(host: TickHost, decisions: TickDecision[],
    d: { actor: string; goal: string; action: Operator; plan: string[] }, success = true) {
    const prior = host.world;
    host.applyAction(d.action, success);
    decisions.push({ actor: d.actor, goal: d.goal, action: d.action.id, plan: d.plan,
      elapsed: host.tickState.current.elapsed, changes: this.diff(prior, host.world),
      seen: this.seen(host, d.actor, prior) });
    host.recordObservations();
  }
  // Whether the company perceived an act as it happened: done where the company was (or by one who came or went from
  // there), by one it noticed, and not in the dark. "You witness" was told of acts at the end of a two-hour road, and
  // of one anywhere in the world that named the place (the architecture review's A6).
  private static seen(host: TickHost, actor: string, prior: World): boolean {
    const player = host.playerActor, world = host.world, here = player && world.one('at', player);
    if (!player || !here || (prior.one('at', actor) !== here && world.one('at', actor) !== here)) { return false; }
    const dark = world.module.queries.some(q => q.name === 'benighted')
      && world.test(ModuleWriter.call('benighted', player));
    return !dark && KyrObservations.noticed(world, actor, player);
  }
  // The world's rules, in the order they are declared, but for what follows on from them (late); then a way's opening
  // once more, and what follows on, so that a gate declared
  // before the rule that lets the company through is open as soon as it has (Low Water's 1, the Assayers' gate; What
  // Tessary Owes' W10, the black wall that shut a watch late). began is the world as the watch began, before anyone
  // acted in it: what the company perceived then it heard said in the watch (see heard).
  // rules: those asked, the module's by default (a game begun asks those that say nothing: CampaignAssembly.begin).
  // page: what the command has told, where a story at length waits for the next (OneStory).
  static rules(host: RuleHost, happenings: Happening[], began: World = host.world,
    { rules = host.module.rules ?? [], page }: { rules?: readonly WorldRule[]; page?: OneStory } = {}) {
    this.pass(host, rules, false, { happenings, began, page });
    this.pass(host, rules, true, { happenings, began, page });
    CampaignTick.ruled?.(host.world);
  }
  // A placement taken up late (see PendingPlacements) caught up: its own rules run through every watch it was held back
  // for, the clock read as at each, as the world would have run them had it been there from the first, what they say
  // said to no one who was not there; and in the last, the shared rules with them (shared: the kernel's, which take up
  // what the placement brings, a lock's lockwork found), as the world installed whole ran them in its first. Its clock
  // is then as it was. A fever that took its child at the second dawn has taken it when the company first comes to its
  // green on the third day, as it had in the world installed whole. Those of its rules that ask the company to stand
  // somewhere (at, near or within) are left out of the watches before: the company was not there, and it would be read
  // where it stands now in a watch it was elsewhere (a ringer's nod to a company on his green, spent unsaid at the
  // first watch); one that asks it not to be (the keep's armoury, locked at night while the company is not in it) runs.
  // What the last watch says is what the company hears now, as it heard it in the world installed whole.
  // Its people (actors) act in every watch before its rules, as the world's watch has them act (WatchLoop), each by
  // their planner over the world as it then was, unseen (OR-1822): the brood's Garth, angry at his third lost ewe, has
  // gone down to the hollow with fire, and the people kept to their hours by a calling are where their hours put them.
  // What they did comes of it in the watch, as in the world's: the howe's levy, slain at the lee on the night of the
  // raid, is dead in the body too, as it is in the world installed whole after eight days.
  static caughtUp(host: TickHost, rules: readonly WorldRule[], now: Parameters<typeof CampaignTick.clock>[1],
    also: { shared?: readonly WorldRule[]; actors?: ReadonlySet<string>; stood?: World } = {}): Happening[] {
    const before = rules.filter(r => !this.stands(r.when)), said: Happening[] = [], current = host.tickState.current;
    const end = now.elapsed, clock = { ...now }, acting = also.actors?.size ? also.actors : undefined;
    // What of the shared rules held as the placement joined (stood) is not of its bringing: the watch has asked it, and
    // the next will, as in the world installed whole (two footpads come to the road at the end of a leg had warned in
    // the same watch where the tinkers far off were taken up in it, and in the next where they stood from the first).
    const joined = also.stood && { own: new Set(rules), stood: also.stood };
    // Begun as the world installed whole began (CampaignAssembly.begin): the rules that say nothing fired once at the
    // start, before the first watch, the company's where it stands left out as in the watches before.
    current.elapsed = 0; host.commitWorld(host.world.apply(this.clock(host.world, { ...clock, elapsed: 0 })));
    this.rules(host, [], host.world, { rules: BegunRules.caught(also.shared ?? before, rules, before) });
    for (let elapsed = 1; elapsed <= end; elapsed++) {
      current.elapsed = elapsed; host.commitWorld(host.world.apply(this.clock(host.world, { ...clock, elapsed })));
      const began = host.world, last = elapsed === end, these = last ? also.shared ?? [] : before;
      if (acting) { this.npcs(host, [], acting); }
      this.pass(host, these, false, { happenings: last ? said : [], began, joined });
      this.pass(host, these, true, { happenings: last ? said : [], began, joined });
      Consequences.strike(host, []); Consequences.hand(host, []); Consequences.restore(host); Consequences.slay(host);
    }
    current.elapsed = end; return said;
  }
  // Whether a rule waits on the company itself (what it knows, carries or is with, where it is: at, near or within a
  // place; or someone's standing with it, held: hostile(chief, party), which only a company that has dealt with the
  // chief can be), and so cannot fire where the company is not: its words said anywhere are said to the company that
  // did what they answer (the toll's word of riders sent, behind a company that has just run past it).
  private static readonly company = new Set(['memberOf', 'travelsWith', 'holding', 'carries', 'carried']);
  static waitsOnCompany(module: Module, rule: WorldRule): boolean { return this.asksCompany(module, rule.when); }
  // The same of any condition (a pursuit's, a goal's: see PendingPlacements.unfit).
  static asksCompany(module: Module, when: Predicate): boolean {
    return KeyedReads.asks(module, when, 'party') || KeyedReads.of(module, when).some(k => {
      const { name, at } = KeyedReads.apart(k); return at !== 0 && this.company.has(name);
    }) || this.stands(when) || this.conjuncts(when).some(c => c.args.includes('party'));
  }
  private static stands(p: Predicate): boolean {
    return this.conjuncts(p).some(c => ['at', 'near', 'within'].includes(c.name) && c.args[0] === 'party');
  }
  private static conjuncts(p: Predicate): Call[] {
    return p.kind === 'and' ? [...this.conjuncts(p.left), ...this.conjuncts(p.right)] : p.kind === 'call' ? [p] : [];
  }
  // Whether a rule's words are heard wherever the company is (OR-1821; horizons-plan.md's invariant 4): it says
  // something, is anchored nowhere (at, near, within), is not a line told as the book closes (upkeep), and does not
  // wait on the company. A story held back would not say it where the company is not (PendingPlacements.unfit), and
  // kyr lint's "advice everywhere" is the census of a module's own (AuthorLint.everywhere).
  static heardAnywhere(module: Module, rule: WorldRule): boolean {
    return !!rule.say && !rule.place && !rule.upkeep && !this.waitsOnCompany(module, rule);
  }
  // A spec's look at the world as each watch's rules leave it (test/rule-wakes-watches: the oracle, every rule asked
  // afresh, against the rules a write wakes).
  static ruled?: (world: World) => void;
  // One pass over the rules in their order (again: the upkeep and the late), asking only those a write has woken (see
  // RuleWakes): what a rule writes may wake one after it, read again from the world it left. A sweep that wrote is
  // followed by one over the rules that settle (Rules settle), not yet fired, to the pass's fixed point (OR-7793).
  private static pass(host: RuleHost, rules: readonly WorldRule[], again: boolean, { happenings, ...at }: Passed) {
    let world = host.world, wakes = RuleWakes.of(world.module), asleep = wakes.asleep(world);
    // Those not asleep read off the rules filed nowhere, the woken and the timed (RuleWakes' awake), in their order:
    // the rest are passed over unasked, as asking each would pass them (OR-4881: 206,712 rules asked asleep over the
    // golden walk's legs, for 5,026 awake).
    const awake = this.afresh ? undefined
      : RulePass.ahead(rules, again, { wakes, asleep, timed: this.timed.get(world.module) }, -1);
    if (!awake) { this.each(host, this.passed(rules, again), { happenings, ...at }); return; }
    let next = awake, last = -1, wrote = false, later = false;
    for (const fired = new Set<number>(); ;) {
      const k = next.findIndex(n => n > last), i = k < 0 ? undefined : next.splice(k, 1)[0];
      if (this.oracle) {
        this.passedOver(rules, again, { wakes, asleep, world, fired, later }, [last, i ?? rules.length]);
      }
      if (i === undefined) {
        if (!wrote) { break; }
        next = RulePass.settling(rules, again, { wakes, asleep, timed: this.timed.get(world.module), fired });
        last = -1; wrote = false; later = true; continue;
      }
      const rule = rules[last = i]!;
      if (wakes.sleeps(asleep, rule) && !this.due(rule, world)) { this.oracle?.(rule, world, 'asleep'); continue; }
      this.fire(host, rule, happenings, at);
      if (host.world === world) { continue; }
      const was = { wakes, n: asleep.n, fired: fired.add(i), wrote: wrote = true };
      world = host.world; wakes = RuleWakes.of(world.module); asleep = wakes.asleep(world);
      next = wakes === was.wakes && asleep.fresh?.after === was.n && wakes.awake(asleep)
        ? RulePass.woke(rules, again, next, { fresh: asleep.fresh.of, after: i })
        : RulePass.ahead(rules, again, { wakes, asleep, timed: this.timed.get(world.module) }, i)
          ?? RulePass.rest(rules, again, i);
    }
  }
  private static each(host: RuleHost, passed: readonly WorldRule[], { happenings, ...at }: Passed) {
    let world = host.world, wakes = RuleWakes.of(world.module), asleep = wakes.asleep(world);
    // Swept again while a sweep wrote, over the rules that settle, each writing once a pass (OR-7793).
    for (let wrote = true, sweep = 0, fired = new Set<WorldRule>(); wrote; sweep++) {
      wrote = false;
      for (const rule of passed) {
        if (fired.has(rule) || (sweep && !rule.settles)) { continue; }
        if (!this.afresh && wakes.sleeps(asleep, rule) && !this.due(rule, world)) {
          this.oracle?.(rule, world, 'asleep'); continue;
        }
        this.fire(host, rule, happenings, at);
        if (host.world === world) { continue; }
        fired.add(rule); wrote = true; world = host.world; asleep = (wakes = RuleWakes.of(world.module)).asleep(world);
      }
    }
  }
  // Where the oracle watches: the rules of the pass between two asked, told to it as passed over.
  private static passedOver(rules: readonly WorldRule[], again: boolean,
    { wakes, asleep, world, ...asked }: { wakes: Wakes; asleep: Asleep; world: World; fired: ReadonlySet<number>;
      later: boolean }, [from, to]: [number, number]) {
    for (let j = from + 1; j < to; j++) {
      if (RulePass.asks(rules, again, j, asked)) { this.skipped(rules[j]!, wakes, asleep, world); }
    }
  }
  // A rule passed over unasked, told to the oracle as asleep; one that was not asleep is a fault of the wakes.
  private static skipped(rule: WorldRule, wakes: Wakes, asleep: Asleep, world: World) {
    if (!wakes.sleeps(asleep, rule) || this.due(rule, world)) {
      throw new Error(`CampaignTick: ${rule.id} passed over awake`);
    }
    this.oracle?.(rule, world, 'asleep');
  }
  // The rules a pass asks, in their order: the upkeep and the late again, else all but the late; picked out once a
  // list of rules (a watch had gone through the country's 1,190 rules twice to find the few dozen of its second pass).
  // Picked again where the list has grown since (a module's rules are added to as it is assembled).
  private static readonly passes = new WeakMap<readonly WorldRule[], { n: number; of: [WorldRule[], WorldRule[]] }>();
  private static passed(rules: readonly WorldRule[], again: boolean): readonly WorldRule[] {
    let picked = this.passes.get(rules);
    if (picked?.n !== rules.length) {
      picked = { n: rules.length, of: [rules.filter(r => !r.late), rules.filter(r => r.upkeep || r.late)] };
      this.passes.set(rules, picked);
    }
    return picked.of[again ? 1 : 0];
  }
  // The endings alone, read once more after the company has fallen: the cold that killed it struck after the watch's
  // rules had run, and no pass came after, so a module's own ending on dead(party), the dead walking in out of the
  // snow, was never reached and the page closed on the shared words (The Quiet in the Sky's 21, QIS-05).
  static endings(host: TickHost, happenings: Happening[]) {
    const began = host.world;
    for (const rule of host.module.rules ?? []) {
      if (rule.effects.some(c => c.kind === 'assert' && c.call.name === 'reached') || Endings.tellsBesides(rule)) {
        this.fire(host, rule, happenings, { began });
      }
    }
  }
  // What is read again once the rules of the moment have run, read once as a game begins, before anyone acts: a way
  // open by day, or a change made only while nobody watches, is so from the first, not from the first watch (GTR-07:
  // the bureau no one stood over could not be eased open until the company had done something else first).
  static settle(host: TickHost) {
    // Committed once as it begins, so that where the company starts is a place it has stood (see CommittedWorld).
    host.commitWorld(host.world);
    const began = host.world;
    for (const rule of host.module.rules ?? []) { if (rule.upkeep) { this.fire(host, rule, [], { began }); } }
    // A thing a module gives as it begins (Initially Assert handed(...)) is the company's before it does anything:
    // given in the first watch, it was told after whatever came first ("You take Tegwen's lease." on reading a notice,
    // cold play 5's CL-35).
    Consequences.hand(host, []);
    this.prime(host.world, host.module.rules ?? []);
  }
  // Each rule asked once of the world as the game begins, its answer not acted on: what each reads is noted, and one
  // that holds nowhere is stamped idle there (see instances), so that the first act's watches ask again only what that
  // act has written. Unprimed, the first act asked every rule of the country afresh and paid for reading each one's
  // condition (OR-145: 141 ms of the first act's watches into a1's first town, 31 once its rules had been asked).
  private static prime(world: World, rules: readonly WorldRule[]) {
    for (const rule of rules) { this.instances(rule, world); }
  }
  // The world's rules once more, as the company learns something by seeing, reading or hearing it (see
  // Perceptions.settle); since is the world before it was learned. A rule is asked again only if something it reads
  // has changed since then, and fires only where it holds now and did not then: what was learned is answered in the
  // command that taught it, and nothing that held before fires twice. Asked only in the next command's watch, an
  // inference on what had just been read (the Courant's account set against Kittiwake's memory) fired after the
  // company had done something else, and an ending on what it taught later still (the Grand Tour's friction 23).
  static answer(host: TickHost, since: World): Happening[] {
    const happenings: Happening[] = [], rules = host.module.rules ?? [], at = { began: host.world, since };
    for (const rule of rules) {
      if (!rule.late && this.stirred(host.world, rule, since)) { this.fire(host, rule, happenings, at); }
    }
    for (const rule of rules) {
      const again = rule.upkeep || rule.late;
      if (again && this.stirred(host.world, rule, since)) { this.fire(host, rule, happenings, at); }
    }
    return happenings;
  }
  private static stirred(world: World, rule: WorldRule, since: World): boolean {
    const reads = this.idle.get(rule)?.reads ?? Reads.names(world.module, [rule.when]);
    return !world.agrees(reads, since.stamped(reads));
  }
  private static fire(host: RuleHost, rule: WorldRule, happenings: Happening[],
    { began, since, page, joined }: Asked) {
    // A rule said within an area waits for the company to be there: news of the city is told, and done, when the
    // company comes up from under the sea (What Tessary Owes' W1, the Road's F9). One only heard within it happens
    // regardless: the Sexton goes back up the tower whether or not anyone is under the water (the Grand Tour's 22).
    if (rule.anchor === 'within' && rule.place && !rule.heard
      && !(host.playerActor && KyrObservations.within(host.world, host.playerActor, rule.place))) { return; }
    // One held as news waits for the company to hear it: a promise's line, until the company is with the one it was
    // made to (the Grand Tour's friction 5, Perrin's 'as he asked' told wherever the company was).
    if (rule.held && !this.heard(host, rule, [host.world])) { return; }
    for (const [effects, binding] of this.instances(rule, host.world)) {
      // Each instance fires only if its condition still holds after those before it (two powers cannot both seize
      // the one stronghold left vacant).
      if (Object.keys(binding).length && !host.world.test(rule.when, binding)) { continue; }
      // Only what the learning makes hold answers it (see answer): what held before fires in a watch, as it did.
      if ((joined && !joined.own.has(rule) ? joined.stood : since)?.test(rule.when, binding)) { continue; }
      // A second story on the page waits for the next (OneStory).
      const telling = OneStory.telling(rule, binding, effects), { instance } = telling;
      if (page?.waits(host, telling, happenings, (r, b) => this.heard(host, r, [host.world], b))) { continue; }
      // Whoever follows the company comes along when a rule carries it off (a chair to the downs: the Banns at
      // Hessel's friction 6, which kept its own rule for it).
      const prior = host.world, next = Journey.along(prior, prior.apply(this.yielding(host, rule, effects)),
        host.playerActor);
      // The world itself is kept, not a copy of its facts, which the next reading of the world would build again
      // from every fact (Mission 15's profile: most of a command's time in a country of several regions).
      host.commitPaid(next, { rule: rule.id });
      if (!rule.say && !CampaignTick.witness) { continue; }
      CampaignTick.witness?.(instance, next.changes(prior));
      const told = host.tickState?.current;
      if (!rule.say || !told || RuleTelling.holds(told, rule, instance, { prior, next })) { continue; }
      if (this.heard(host, rule, [...page?.since(telling) ?? [], began, prior, next], binding)) {
        // An ending is told with any other that held where it was reached, as it was, for the journeys to warn of.
        happenings.push(Happenings.heard(instance, RuleTelling.of(told, rule, instance), rule,
          { prior, next, effects, player: host.playerActor, binding, you: Membership.you(host) }));
      }
    }
  }
  // Whether the company hears what a rule says, as a witness would: it can when the rule has done, and it perceived
  // the rule's anchor as the watch began, or just before the rule's effects, or just after them (the test seen applies
  // to an act). Judged only after them, an event near Quance that carried her to the Nexus went untold to the company
  // beside her, as did one near her in the watch her routine moved her, and its latch spent it unheard (the Grand
  // Tour's friction 2, GTR-02). What the company perceived in none of them it did not hear: that is news, told later.
  // One near a variable (`Rule r near ?who`) is heard near whoever its binding gives (Wapshott's Circus friction 3).
  private static heard(host: RuleHost, rule: WorldRule, worlds: World[],
    binding: Record<string, string> = {}): boolean {
    const player = host.playerActor, place = rule.place?.startsWith('?') ? binding[rule.place] : rule.place;
    if (!player || !worlds.at(-1)!.test(ModuleWriter.call('able', player))) { return false; }
    // Nor what is done near someone dead, unless it is told of their death: the Gaffer had come off his fleeces and
    // stretched after he died (WM-01). One who has joined the company has no members of their own, and is read as
    // dead (CreatureFacts): not them (Wat's words on the road had gone unsaid).
    const last = worlds.at(-1)!;
    if (rule.anchor === 'near' && place && last.relates('dead') && last.test(ModuleWriter.call('dead', place))
      && !(last.relates('travelsWith') && last.test(ModuleWriter.call('travelsWith', place, player)))
      && !Reads.names(host.module, [rule.when]).includes('dead')) { return false; }
    return !place || worlds.some(world => Anchoring.perceives(world, player, place, rule.anchor));
  }
  // One who follows the company goes where it goes: a rule that neither asks nor says who follows whom (an hour's
  // routine: Rupert, asked to come and tell his mother, walked off to the King's Bath at two, the Banns at Hessel's
  // friction 5, whose forty routines each said "and not following") does not take them anywhere else. One that ends
  // the following (Gosse's bear put back in her pen) does.
  private static yielding(host: RuleHost, rule: WorldRule, effects: Change[]): Change[] {
    const player = host.playerActor, world = host.world, ties = ['following', 'travelsWith'];
    const held = ties.filter(t => world.relates(t));
    if (!player || !held.length || effects.some(c => ties.includes(c.call.name))) { return effects; }
    // Whoever travels with it too: a recruit hired at the inn had been walked off by a rule placing the inn's folk
    // (WPC-X05).
    const followers = new Set(held.flatMap(t => world.related(t)).filter(r => r.args[1] === player)
      .map(r => r.args[0]!));
    const reads = this.idle.get(rule)?.reads ?? Reads.names(world.module, [rule.when]);
    if (!followers.size || reads.some(n => ties.includes(n))) { return effects; }
    // Away from it, that is: a rule that brings one along where the company is (the Parliament's Almanack) is let be.
    const here = world.one('at', player);
    const moved = new Set(effects.filter(c => c.kind === 'assert' && c.call.name === 'at' && followers.has(c.call.args[0]!)
      && c.call.args[1] !== here).map(c => c.call.args[0]!));
    return moved.size ? effects.filter(c => c.call.name !== 'at' || !moved.has(c.call.args[0]!)) : effects;
  }
  // The effect lists a rule contributes now: none, one, or one per satisfying binding of its ?variables. A rule that
  // held nowhere in a world holds nowhere in a later one of its line that has written nothing its condition reads, so
  // it is not asked again there (Mission 15's profile: every rule of every module asked again on every watch).
  // Held to the module it was found idle in: a world joined to more (an installation, a country drawn) has entities
  // its condition may range over that it had not (the review's A21).
  // And held idle by less than all it reads, where it can be: a part of its condition that asks of no variable and
  // does not hold keeps the whole from holding until something that part reads is written. Of those, the one read
  // longest ago is kept to (a sale cried at the drove, waiting on the reeve being sent, is not asked again every
  // watch because it also asks the hour: AX-10, most of a quiet watch's rules solved again for reading the clock).
  // `reads` stays all the condition reads, for whoever asks what a rule turns on (yielding, stirred).
  private static readonly idle = new WeakMap<WorldRule, Idle>();
  // The oracle (test/rule-wakeups): every rule asked and solved afresh in every pass, nothing held idle.
  static afresh = false;
  // The oracle beside play (ReadsOracle): told of every rule passed over unsolved, and why (asleep in a pass, nothing
  // it is held on written, or the part it is held on failing still), to solve it afresh. Unset in play.
  static oracle?: (rule: WorldRule, world: World, why: 'asleep' | 'unwritten' | 'still') => void;
  // A rule solved afresh, as an oracle asks (see oracle).
  static solved(rule: WorldRule, world: World): [Change[], Record<string, string>][] { return this.found(rule, world); }
  static instances(rule: WorldRule, world: World): [Change[], Record<string, string>][] {
    if (this.afresh) { return this.found(rule, world); }
    let idle = this.idle.get(rule);
    if (!idle) { idle = { reads: Reads.names(world.module, [rule.when]) }; this.idle.set(rule, idle); }
    let same = idle.mark === ModuleLine.mark(world.module);
    // Held in a module this one was joined from: held here, on what it was held on (see RuleWakes.joined).
    if (!same && RuleWakes.descends(world.module, idle.mark)) { this.carried(rule, idle, world); same = true; }
    if (same && world.agrees(idle.held ?? idle.reads, idle.stamped) && !RuleTimers.due(idle.timer, world)) {
      this.oracle?.(rule, world, 'unwritten'); return [];
    }
    // Woken by what the part it was held on reads: that part asked again first (see RuleHolds.still).
    const still = same && idle.part ? RuleHolds.still(idle.part, world) : undefined;
    if (still) {
      this.held(rule, idle, world, { reads: still, part: idle.part }); this.oracle?.(rule, world, 'still'); return [];
    }
    // One with ?variables is first read for a part that keeps it from holding at all, and solved only where none
    // does: of the rules a watch woke, four in five had been solved for every binding only for a part asking of no
    // variable, or a fact of which there is none, to fail them all (AX-10). One with none is asked whole.
    const open = World.variables(rule.when), blocked = open ? RuleHolds.stays(rule, world) : undefined;
    const solved = blocked ? undefined : WorldReads.of(() => this.found(rule, world)), found = solved?.value ?? [];
    const held = found.length ? undefined : blocked ?? (open ? undefined : RuleHolds.stays(rule, world))
      ?? { reads: RuleHolds.read(rule, world.module, solved) };
    this.held(rule, idle, world, held);
    return found;
  }
  // A rule held idle in a module this world's was joined from, filed again in this one at the stamps it was held at:
  // asleep where none of its keys has been written since, woken where one has.
  private static carried(rule: WorldRule, idle: Idle, world: World) {
    idle.module = new WeakRef(world.module); idle.mark = ModuleLine.mark(world.module);
    if (idle.held) { RuleWakes.of(world.module).file(rule, idle.held, idle.stamped!, world); }
    if (idle.timer) { this.timers(world.module).add(rule); }
  }
  // A rule asked, held idle on these keys (or none: it held), and filed by them where it is (RuleWakes).
  private static held(rule: WorldRule, idle: Idle, world: World, held: Partial<Held> | undefined) {
    const timed = RuleTimers.of(rule, world, held);
    idle.held = timed?.reads ?? held?.reads; idle.part = timed ? undefined : held?.part; idle.timer = timed?.timer;
    const timers = this.timers(world.module);
    if (timed) { timers.add(rule); } else { timers.delete(rule); }
    idle.stamped = idle.held && world.stamped(idle.held);
    const was = idle.module?.deref();
    if (was !== world.module) {
      if (was) { RuleWakes.of(was).free(rule); }
      idle.module = new WeakRef(world.module); idle.mark = ModuleLine.mark(world.module);
    }
    const wakes = RuleWakes.of(world.module);
    if (idle.held) { wakes.file(rule, idle.held, idle.stamped!, world); } else { wakes.free(rule); }
  }
  // The rules of a module held to the clock (see RuleTimers), and of those the ones its reading has come to in a world.
  private static readonly timed = new WeakMap<Module, Set<WorldRule>>();
  private static timers(module: Module): Set<WorldRule> {
    let timers = this.timed.get(module);
    if (!timers) { timers = new Set(); this.timed.set(module, timers); }
    return timers;
  }
  // Whether a rule asleep is come to its reading of the clock, asked of it alone as the pass meets it (OR-4881: the
  // module's every rule held to the clock had been read again after every write a watch made, 1,565 times over the
  // golden walk's legs, a hundred readings each, to answer for the few rules asleep there).
  private static due(rule: WorldRule, world: World): boolean {
    const timed = this.timed.get(world.module);
    return !!timed?.has(rule) && RuleTimers.due(this.idle.get(rule)?.timer, world);
  }
  private static found(rule: WorldRule, world: World): [Change[], Record<string, string>][] {
    if (!World.variables(rule.when)) { return world.test(rule.when) ? [[rule.effects, {}]] : []; }
    const seen = new Set<string>(), result: [Change[], Record<string, string>][] = [];
    for (const b of world.solve(rule.when, {})) {
      const key = JSON.stringify(Object.entries(b).sort());
      if (seen.has(key)) { continue; }
      seen.add(key);
      result.push([rule.effects.map(c => this.bound(c, b)), b]);
    }
    return result;
  }
  // A change as its binding makes it, its value and its guard (Change.when) bound as its call is.
  private static bound(c: Change, b: Record<string, string>): Change {
    const next = { ...c, call: this.bind(c.call, b) } as Change;
    if ('value' in next) { next.value = ModuleWriter.calls(next.value, v => this.bind(v, b)); }
    if (next.when) { next.when = ModuleWriter.conditionCalls(next.when, v => this.bind(v, b)); }
    return next;
  }
  private static bind(call: Call, binding: Record<string, string>): Call {
    return { ...call, args: call.args.map(a => binding[a] ?? a) };
  }
  // The history's text of what changed, the delta it is written from held beside it (EventDelta, OR-9505).
  static diff(before: World, after: World): string[] { return EventDelta.written(after.delta(before)); }
}
