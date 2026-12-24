import { ModuleWriter } from 'kyr-lang';
import type { Campaign } from '../../src/campaign/campaign';
import { Journey } from '../../src/session/journey';
import type { PlaySession } from '../../src/session/play-session';
import { MillAlone } from './mill-alone';
import { Played } from './played';
import { Wounded } from './wounded';

// Every state the mill can come to, by the acts its pages offer, and whether a way out of it is left from each (the
// lead, 28 December: "No dead ends, proved"; DR-390). A state is where the company stands, the water, the bar, the
// bell, the gate, Wenna, Aled, the silver, the cage and Morrow's standing toward the company: two states that differ
// only in what is known, or in what else is carried, are one. From each, every act offered is played on a copy of the
// game: its check passed and failed, its fight won and lost. A state from which no road out is reached is a dead end;
// one whose page has nothing to do but wait, where it is not a cage, leads with nothing.
export interface MillState { key: string; path: string[]; acts: number }
type Read = (c: Campaign) => string;
export class MillWalk {
  readonly states = new Map<string, MillState>();
  edges = 0;
  private readonly before = new Map<string, Set<string>>();
  private readonly queue: { state: MillState; session: PlaySession }[] = [];
  private readonly checked = new Set<string>();
  private readonly fought = new Set<string>();
  private static readonly own = 'oubliette__';
  // What changes nothing a state is told by: the waits but the hour's, talk that only tells, gear shifted from hand to
  // hand, a word with someone who may let the company by (the fight had else is walked), and a blow at a friend.
  private static readonly idle = new RegExp(`^(${['wait\\(', 'wait_for_dark', 'wait_watch', 'search\\(', 'rest_',
    'talk_to', 'hold_here', '(un)?equip_item', 'light_item', 'douse_item', 'transfer_item', 'put_item', 'bind_wounds',
    'talk_round', 'face_down', 'pass_off', 'take_(from|pile)', `take_item\\(party,${MillWalk.own}held`,
    `attack\\(party,${MillWalk.own}(wenna|miller)`, `${MillWalk.own}(feel_through|why_|aled_|clear_the_weed)`,
    `${MillWalk.own}wenna_(who|silver|next|caged|father)`].join('|')})`);
  private static readonly foes = ['kell', 'rats', 'captain', 'riders'];
  // What a state is told by, each a reading of the world. In the cage, only what opens it is; and once Morrow is gone,
  // only the ways: what is still to be done in the mill then holds nobody in it.
  private static readonly ways: Record<string, Read> = {
    room: c => this.at(c, 'party'), grate: c => this.state(c, 'pitgrate'), sluice: c => this.state(c, 'sluice'),
    gate: c => this.state(c, 'bankgate'), morrow: c => this.at(c, this.id('captain')) === 'pit' ? 'Morrow at the grate'
      : this.holds(c, 'holds', this.id('captain'), this.id('yard')) ? 'Morrow holds' : 'Morrow gone' };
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
    silver: c => this.state(c, 'flagslab') === 'flagslab up' ? 'silver up' : 'silver down' };
  private static readonly hours = /^(wait_hour\(|oubliette__sit_in_the_straw)/;
  private static key(c: Campaign): string {
    const loose = this.caged['cage']!(c) === 'loose', gone = this.ways['morrow']!(c) === 'Morrow gone';
    return [this.ways, ...gone ? [] : [this.caged], ...gone || !loose ? [] : [this.mill]]
      .flatMap(of => Object.values(of).map(read => read(c))).join(', ');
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

  static async from(session: PlaySession): Promise<MillWalk> {
    const walk = new MillWalk();
    walk.found(session, [], undefined);
    while (walk.queue.length) { await walk.expand(walk.queue.shift()!); }
    return walk;
  }
  static async whole(): Promise<MillWalk> { return this.from((await MillAlone.lit()).session); }

  // The states no road out is reached from, each with the acts that led there.
  get deadEnds(): string[] {
    const out = [...this.states.keys()].filter(k => MillWalk.out(k)), leads = new Set(out);
    for (let k = out.pop(); k !== undefined; k = out.pop()) {
      for (const p of this.before.get(k) ?? []) { if (!leads.has(p)) { leads.add(p); out.push(p); } }
    }
    return [...this.states.values()].filter(s => !leads.has(s.key)).map(s => MillWalk.told(s));
  }
  // The states whose page has nothing to lead with.
  get idlePages(): string[] { return [...this.states.values()].filter(s => !s.acts).map(s => MillWalk.told(s)); }
  get rooms(): string[] { return [...new Set([...this.states.keys()].map(k => k.split(',')[0]!))].sort(); }
  private static out(key: string): boolean { return key.startsWith('road,'); }
  private static told(s: MillState): string { return `${s.key} (${s.path.join(' > ')})`; }

  private found(session: PlaySession, path: string[], from: string | undefined): void {
    const key = MillWalk.key(session.campaign);
    if (from !== undefined && from !== key) {
      const into = this.before.get(key) ?? new Set<string>();
      this.before.set(key, into.add(from));
    }
    if (this.states.has(key)) { return; }
    const state = { key, path, acts: MillWalk.out(key) ? 1 : 0 };
    this.states.set(key, state);
    if (!MillWalk.out(key)) { this.queue.push({ state, session }); }
  }
  private async expand({ state, session }: { state: MillState; session: PlaySession }): Promise<void> {
    const acts = session.campaign.offered().map(o => o.id).filter(id => !MillWalk.idle.test(id));
    state.acts = acts.length;
    for (const act of acts) {
      if (!this.fought.has(act)) { await this.play(state, session, { act, roll: 'pass' }); }
      if (this.checked.has(act)) { await this.play(state, session, { act, roll: 'fail' }); }
      if (this.fought.has(act)) {
        await this.play(state, session, { act, roll: 'pass', weak: 'us' });
        await this.play(state, session, { act, roll: 'pass', weak: 'them' });
      }
    }
  }
  // An act on a copy, its check as asked, one side of whatever fight it comes to brought to its last hit point. Hours
  // passed that change nothing are passed again, a day at most: noon comes to a cage.
  private async play(from: MillState, session: PlaySession, { act, roll, weak }: { act: string; roll: 'pass' | 'fail';
    weak?: 'us' | 'them' }): Promise<void> {
    const s = session.copy(), c = s.campaign, journey = Journey.of(s, true);
    let asked = false;
    Object.defineProperty(c, 'forced', { configurable: true, get: () => { asked = true; return roll; } });
    if (weak === 'us') { Wounded.company(c, () => 1); }
    if (weak === 'them') { MillWalk.foes.forEach(f => Wounded.at(c, MillWalk.id(f))); }
    let event = await Played.leg(s, act);
    for (let n = 0; n < 12 && MillWalk.hours.test(act) && MillWalk.key(c) === from.key; n++) {
      event = await Played.leg(s, act);
    }
    if (asked) { this.checked.add(act); }
    if (event.combat.length) { this.fought.add(act); }
    this.edges++;
    const label = act.replace(/\(party,?/, '(').replaceAll(MillWalk.own, '');
    this.found(journey.session, [...from.path, `${label}${weak === 'us' ? ' lost' : weak ? ' won' : ''} ${roll}`], from.key);
  }
}
