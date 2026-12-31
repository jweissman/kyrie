import { ModuleWriter } from 'kyr-lang';
import type { Campaign } from '../../src/campaign/campaign';
import { Journey } from '../../src/session/journey';
import type { PlaySession } from '../../src/session/play-session';
import { MillAlone } from './mill-alone';
import { Played } from './played';
import { Wounded } from './wounded';

// Every state the mill can come to, by the acts its pages offer, and whether a way out of it is left from each (the
// lead, 28 December: "No dead ends, proved"; DR-390). A state is where the company stands, the water, the bar, the
// bell, Wenna and her plan, Aled, the cage, Morrow's standing toward the company and the question he waits on. Two
// that differ only in what else is known, or carried, are one: so it is walked knowing all that can be learned in it
// (what each way with Morrow asks), and at each state what is offered once that is taken back is read too, which is
// what is open to one who knows nothing (unlearned). One walk answers for both: the two had been walked apart, and
// came to the same states by the same acts, but for the ways that ask it (31 December).
// From each, every act offered is played on a copy of the game: its check passed and failed, its fight won and lost.
// A state from which no road out is reached is a dead end; one whose page has nothing to do but wait, where it is not
// a cage, leads with nothing.
// Folded, since none of them can shut a way: the gate-bolt, which joins the yard to the bank and is read by nothing
// else (they are joined already, by the stones, the loft and the hoist); the silver dug up, which only opens one more
// way out (paid to Morrow: test/mill-endings); and the wounds of a fight, mended after it as the pit's straw
// mends them, for a ration and six hours (test/opening-players, OR-8805). And a room walked into from a state that
// differs from one already met by the room alone is not walked into again.
export interface MillState { key: string; path: string[]; acts: number }
type Read = (c: Campaign) => string;
export class MillWalk {
  readonly states = new Map<string, MillState>();
  edges = 0;
  // Each way a state is come to by: from which, and by what act.
  private readonly before = new Map<string, Map<string, { from: string; does: string }>>();
  private readonly unlearned = new Map<string, ReadonlySet<string>>();
  private readonly queue: { state: MillState; session: PlaySession }[] = [];
  private readonly checked = new Set<string>();
  private readonly fought = new Set<string>();
  private static readonly own = 'oubliette__';
  // What changes nothing a state is told by: the waits but the hour's, talk that only tells or warms, the gate-bolt
  // (folded, above), gear shifted from hand to hand, a word with someone who may let the company by (the fight had else
  // is walked), and a blow at a friend.
  private static readonly idle = new RegExp(`^(${['wait\\(', 'wait_for_dark', 'wait_watch', 'search\\(', 'rest_',
    'talk_to', 'take_leave', 'hold_here', '(un)?equip_item', 'light_item', 'douse_item', 'transfer_item', 'put_item', 'bind_wounds',
    'jest', 'praise', 'hearten', 'talk_round', 'face_down', 'pass_off', 'look_down', 'take_(from|pile)', `take_item\\(party,${MillWalk.own}held`,
    `attack\\(party,${MillWalk.own}(wenna|miller)`, `${MillWalk.own}(draw_the_gate_bolt|feel_through|why_|aled_|kell_|clear_the_weed|look_in|read_the_tallies)`,
    `${MillWalk.own}captain_(silence|clerk|loft)\\(party,${MillWalk.own}(yard|cellar)`,
    `${MillWalk.own}wenna_(who|silver|next|caged|father|morrow)`].join('|')})`);
  private static readonly foes = ['kell', 'rats', 'captain', 'riders'];
  // What a state is told by, each a reading of the world. In the cage, only what opens it is; and once Morrow is gone,
  // only the ways: what is still to be done in the mill then holds nobody in it.
  private static readonly ways: Record<string, Read> = {
    room: c => this.at(c, 'party'), grate: c => this.state(c, 'pitgrate'), sluice: c => this.state(c, 'sluice'),
    morrow: c => this.holds(c, 'holds', this.id('captain'), this.id('yard'))
      ? `Morrow at ${this.at(c, this.id('captain'))}` : 'Morrow gone' };
  private static readonly caged: Record<string, Read> = {
    cage: c => this.holds(c, 'captured', this.id('captain'), 'party') ? 'caged' : 'loose',
    bar: c => this.holds(c, 'recovered', this.id('bar')) ? 'bar out' : 'bar in',
    kell: c => this.holds(c, 'captured', 'party', this.id('kell')) ? 'Kell bound' : 'Kell free',
    // Noon is his word's end and the cage's, and nothing else's.
    noon: c => !this.word(c) && !this.holds(c, 'captured', this.id('captain'), 'party') ? 'any hour'
      : this.number(c, 'day') > 1 || this.number(c, 'hour') >= 12 ? 'noon' : 'morning' };
  private static readonly mill: Record<string, Read> = {
    aled: c => this.holds(c, 'travelsWith', this.id('miller'), 'party') ? 'Aled along'
      : `Aled at ${this.at(c, this.id('miller'))}${this.holds(c, 'freedBy', this.id('miller'), 'party') ? ', free' : ''}`,
    wenna: c => this.state(c, 'pengrate'), word: c => this.word(c) ? 'on his word' : 'on no word',
    bell: c => this.state(c, 'bellrope') === 'bellrope rung' ? 'bell rung' : 'bell quiet',
    // What he has asked and waits on, there before the company: who holds the light, or whether it is a bargain.
    asks: c => this.at(c, this.id('captain')) !== this.at(c, 'party') || !this.holds(c, 'asks', this.id('captain'), 'party')
      ? 'nothing asked' : this.holds(c, 'receipt', 'oubliette:act:captain_offer') ? 'his offer put' : 'asked who it is',
    // Wenna's plan told and not yet tried, which opens the ruse on Kell.
    ruse: c => this.holds(c, 'knows', 'party', this.id('plan')) && !this.holds(c, 'witnessed', this.id('kell'),
      this.id('plan')) && this.state(c, 'pitgrate') === 'pitgrate bolted' ? 'the ruse open' : 'no ruse',
    // His step on its way down, and the company lying behind the shaft from it.
    heard: c => this.holds(c, 'witnessed', 'party', this.id('tread')) ? 'his step heard'
      : this.holds(c, 'unseen', 'party', this.id('captain')) ? 'hidden' : 'in the open' };
  private static readonly hours = /^(wait_hour\(|oubliette__(sit_in_the_straw|lie_still))/;
  private static key(c: Campaign): string {
    const loose = this.caged['cage']!(c) === 'loose', gone = this.ways['morrow']!(c) === 'Morrow gone';
    return [this.ways, ...gone ? [] : [this.caged], ...gone || !loose ? [] : [this.mill]]
      .flatMap(of => Object.values(of).map(read => read(c))).join(', ');
  }
  // The company rested: whoever is hurt or down whole again, and the dead dead.
  private static mend(c: Campaign): void {
    const dead = this.facts(c, 'slain').map(f => String(f.args[0]).replace('member_', ''));
    Wounded.company(c, m => dead.includes(m.id) ? m.state.hp : m.base.maxHp);
  }
  private static word(c: Campaign): boolean { return this.holds(c, 'admits', this.id('captain'), 'party'); }
  private static id(name: string): string { return `${this.own}${name}`; }
  private static facts(c: Campaign, relation: string) { return c.world.related(relation); }
  private static holds(c: Campaign, relation: string, ...args: string[]): boolean {
    return this.facts(c, relation).some(f => args.every((a, n) => f.args[n] === a));
  }
  private static of(c: Campaign, relation: string, who: string): string {
    return String(this.facts(c, relation).find(f => f.args[0] === who)?.args[1] ?? 'nowhere').replace(this.own, '');
  }
  private static at(c: Campaign, who: string): string { return this.of(c, 'at', who); }
  private static state(c: Campaign, thing: string): string { return `${thing} ${this.of(c, 'state', this.id(thing))}`; }
  private static number(c: Campaign, clock: string): number { return c.world.number(ModuleWriter.call(clock, 'clock')); }

  // The oldest first, which tells a state by its shortest way; but each that waits holds a game, some four megabytes,
  // so past this many the newest goes first, and no more gather (a runner of the night was stopped with two such walks
  // on it, 24 December).
  private static readonly waiting = 100;
  static async from(session: PlaySession): Promise<MillWalk> {
    const walk = new MillWalk();
    walk.found(session, []);
    while (walk.queue.length) {
      await walk.expand((walk.queue.length > this.waiting ? walk.queue.pop() : walk.queue.shift())!);
    }
    return walk;
  }
  // All that can be learned in the mill, or said of oneself there, that a way with Morrow asks.
  private static readonly learned = ['knows(party, debt)', 'knows(party, charter)', 'knows(party, mark)',
    'toldBy(captain, party, clerk)'];
  static async whole(): Promise<MillWalk> { return this.from((await MillAlone.lit({ given: this.learned })).session); }
  // What is offered here, by the act done, whoever of the company does it.
  private static does(act: string): string { return act.replace(/member_\w+/, 'member'); }
  private static acts(c: Campaign): Map<string, string> {
    // Whoever of the company goes first at a risk: one of them, the first to be offered it.
    const ids = c.offered().map(o => o.id).filter(id => !this.idle.test(id));
    return new Map(ids.reverse().map(id => [this.does(id), id]));
  }
  // And what would be, with all that was learned or said here taken back.
  private static untaught(session: PlaySession): Set<string> {
    const c = session.copy().campaign, facts = this.learned.map(f => /^(\w+)\(.*?(\w+)\)$/.exec(f)!);
    c.commitWorld(c.world.apply(facts.flatMap(([, relation, fact]) => this.facts(c, relation!)
      .filter(f => String(f.args.at(-1)).replace(this.own, '') === fact)
      .map(f => ({ kind: 'retract' as const, call: ModuleWriter.call(relation!, ...f.args.map(String)) })))));
    c.refreshProjection();
    return new Set(this.acts(c).keys());
  }

  // The states no road out is reached from, each with the acts that led there; of one who knows nothing (taught false),
  // of those come to by nothing that asks what is learned, and out by no way that does.
  deadEnds(taught = true): string[] {
    const reached = this.reached(taught), out = [...reached].filter(k => MillWalk.out(k)), leads = new Set(out);
    for (let k = out.pop(); k !== undefined; k = out.pop()) {
      for (const { from, does } of this.before.get(k)?.values() ?? []) {
        if (!leads.has(from) && this.open(from, does, taught)) { leads.add(from); out.push(from); }
      }
    }
    return [...reached].filter(k => !leads.has(k)).map(k => MillWalk.told(this.states.get(k)!));
  }
  // The states whose page has nothing to lead with.
  idlePages(taught = true): string[] {
    return [...this.reached(taught)].filter(k => !MillWalk.out(k)).map(k => this.states.get(k)!)
      .filter(s => !(taught ? s.acts : this.unlearned.get(s.key)!.size)).map(s => MillWalk.told(s));
  }
  reached(taught = true): Set<string> {
    if (taught) { return new Set(this.states.keys()); }
    const ways = [...this.before].flatMap(([to, by]) => [...by.values()].map(b => ({ ...b, to })));
    const on = Map.groupBy(ways, e => e.from);
    const seen = new Set<string>(), left = [[...this.states.keys()][0]!];
    for (let k = left.pop(); k !== undefined; k = left.pop()) {
      if (seen.has(k)) { continue; }
      seen.add(k);
      left.push(...(on.get(k) ?? []).filter(e => this.open(k!, e.does, taught)).map(e => e.to));
    }
    return seen;
  }
  private open(from: string, does: string, taught: boolean): boolean {
    return taught || this.unlearned.get(from)!.has(does);
  }
  rooms(taught = true): string[] { return [...new Set([...this.reached(taught)].map(k => k.split(',')[0]!))].sort(); }
  private static out(key: string): boolean { return key.startsWith('road,'); }
  private static told(s: MillState): string { return `${s.key} (${s.path.join(' > ')})`; }

  private come(key: string, from: string, does: string): void {
    if (from === key) { return; }
    this.before.set(key, (this.before.get(key) ?? new Map()).set(`${does} ${from}`, { from, does }));
  }
  private found(session: PlaySession, path: string[], by?: { from: string; does: string }): void {
    const key = MillWalk.key(session.campaign);
    if (by) { this.come(key, by.from, by.does); }
    if (this.states.has(key)) { return; }
    const state = { key, path, acts: MillWalk.out(key) ? 1 : 0 };
    this.states.set(key, state);
    if (!MillWalk.out(key)) { this.queue.push({ state, session }); }
  }
  private async expand({ state, session }: { state: MillState; session: PlaySession }): Promise<void> {
    const acts = MillWalk.acts(session.campaign);
    this.unlearned.set(state.key, MillWalk.untaught(session));
    state.acts = acts.size;
    for (const [does, act] of acts) {
      if (this.met(state.key, act)) { continue; }
      const passed = !this.fought.has(does) && await this.play(state, session, { act, does, roll: 'pass' });
      if (this.checked.has(does)) { await this.play(state, session, { act, does, roll: 'fail' }); }
      // A fight an act comes to at some hours and not others is lost, and only then won.
      if ((passed || this.fought.has(does)) && await this.play(state, session, { act, does, roll: 'pass', weak: 'us' })) {
        await this.play(state, session, { act, does, roll: 'pass', weak: 'them' });
      }
    }
  }
  // A room gone into, all else as it is: a state already met is come to from this one too, and not played again.
  private met(from: string, act: string): boolean {
    const to = /^go\(party,\w+,\w+,(\w+)\)$/.exec(act)?.[1]?.replace(MillWalk.own, '');
    const key = to && from.replace(/^\w+/, to);
    if (!key || !this.states.has(key)) { return false; }
    this.come(key, from, MillWalk.does(act));
    return true;
  }
  // An act on a copy, its check as asked, one side of whatever fight it comes to brought to its last hit point, and
  // whether it came to one. Hours passed that change nothing are passed again, a day at most: noon comes to a cage.
  private async play(from: MillState, session: PlaySession, { act, does, roll, weak }: { act: string; does: string;
    roll: 'pass' | 'fail'; weak?: 'us' | 'them' }): Promise<boolean> {
    const s = session.copy(), c = s.campaign, journey = Journey.of(s, true);
    let asked = false;
    Object.defineProperty(c, 'forced', { configurable: true, get: () => { asked = true; return roll; } });
    if (weak === 'us') { Wounded.company(c, () => 1); }
    if (weak === 'them') { MillWalk.foes.forEach(f => Wounded.at(c, MillWalk.id(f))); }
    let event = await Played.leg(s, act);
    // Passed again only while it is still offered: an hour that brings somebody up to them is waited out no further.
    const waits = () => MillWalk.hours.test(act) && MillWalk.key(c) === from.key && c.offered().some(o => o.id === act);
    for (let n = 0; n < 12 && waits(); n++) {
      event = await Played.leg(s, act);
    }
    if (asked) { this.checked.add(does); }
    // A fight, and not a trap's harm: one of them strikes.
    const fought = MillWalk.foes.some(f => JSON.stringify(event.combat).includes(`"actor":"${MillWalk.id(f)}`));
    if (fought) { this.fought.add(does); }
    if (fought || weak === 'us') { MillWalk.mend(c); }
    this.edges++;
    const label = act.replace(/\(party,?/, '(').replaceAll(MillWalk.own, '');
    this.found(journey.session, [...from.path, `${label}${weak === 'us' ? ' lost' : weak ? ' won' : ''} ${roll}`], { from: from.key, does });
    return fought;
  }
}
