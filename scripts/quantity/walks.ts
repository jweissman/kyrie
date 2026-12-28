import { PlayTool } from '../../src/cli/play-tool';
import { Runner, type Said } from '../../src/cli/runner';
import { RunnerOffer } from '../../src/cli/runner-offer';
import { Attest } from '../../src/presentation/attest';
import { Indicator } from '../../src/presentation/indicator';
import { Undertakings } from '../../src/presentation/undertakings';
import { Stakes } from '../../src/presentation/stakes';
import { StockOpenings } from '../../src/world/stock-openings';
import type { Aspect } from '../../src/presentation/glance-types';
import { type Objective, type Predicate, ModuleWriter } from 'kyr-lang';
import type { PlaySession } from '../../src/session/play-session';
import { AsMeant } from '../../test/support/as-meant';
import { GoldenWalk } from '../../test/support/golden-walk';
import { HonestPlayer } from '../../test/support/honest-player';
import { BoredomCensus } from '../boredom-census';
import { DifferenceCensus } from '../difference-census';
import { NoviceCountry } from '../novice-country';
import { QuantityPlaces, type Grounds } from './places';
import { QuantityDays, type Lived } from './days';
import type { CampaignEvent } from '../../src/record/command-event';
import type { ActConsequence } from '../../src/record/act-consequence';
import { Processes } from '../../src/process';
import { LeadAims } from '../../src/process/lead-aims';

// A turn as the Atlas drew it: its rows' colours by tone (the runner's rows, each by the one indicator its aspects
// make: Indicator), whether none was coloured, and the coloured rows the glance attests nothing for (Attest). A turn in
// a fight's own frame is the fight's menu, not the Atlas, and is kept apart.
export interface Turned { tones: Record<string, number>; none: boolean; unwitnessed: string[]; fight: boolean }
// An aim held on the walk: its template (DifferenceCensus.key), its structural kind (what its condition asks), the
// minutes travelled while it was followed, whether it was seen through, and by an arrival alone.
export interface AimRead {
  id: string; key: string; kind: string; text: string; travelled: number; done: boolean; arrived: boolean;
  anchor?: string;
  // Taken up in the first town, and whether by investigation (a question asked of someone, a search, a check) or
  // handed out (a notice read, a word on arriving, a rule): the owner, 24 November, "initial quests folded behind
  // investigation checks rather than just given out constantly". Unsaid for the aims held as the walk began.
  town?: 'investigated' | 'handed';
  // How it was come by, wherever: its first part's way for a next part (OR-9000), the life's own, or as town is said.
  line?: 'investigated' | 'handed' | 'own';
}
// Someone who came to matter on the walk: one who joined the company, or someone an aim was about.
export interface Mattered { id: string; name: string; why: 'joined' | 'anchor' }
export interface Walked {
  name: string; seed: string; minutes: number; turns: Turned[]; fights: number; aims: AimRead[]; people: Mattered[];
  // Its time and fights at combat places and on the roads, and its expeditions (QuantityPlaces).
  grounds?: Grounds;
  // Its presses as a life's days are read (QuantityDays): the colours offered and taken, the words new at each.
  days?: Lived;
}
// How an aim ended, and by what, as an act's record has it (ActConsequence).
export type Ending = Pick<Extract<ActConsequence, { kind: 'aim' }>, 'ended' | 'by'>;
interface State { s: PlaySession; w: Walked; aims: Map<string, AimRead>; from: number; start: Set<string>;
  town?: string; seen: Set<string>; shown?: Said;
  // The minutes the last turn stood to be told where it had stopped, asked of it by no page (HonestPlayer.paused).
  paused?: number }

// The walked runs scripts/quantity reads (see quantity.md): the warrior's golden walk (its kept lines through the
// runner, as the quality gate plays it), and the gold-follower (HonestPlayer: the page's lead, every step) on each
// seed, from its first town (Iscoed's from its stock opening, as a new life begins there).
export class QuantityWalks {
  static readonly as = 'human/warrior/Wenna';
  static async golden(): Promise<Walked> {
    const { journey } = await PlayTool.start(PlayTool.parse(GoldenWalk.args()));
    const st = this.state(journey.session, 'golden walk', 'iscoed'), r = new Runner(journey.session);
    for (const line of GoldenWalk.lines()) {
      const before = this.before(st), said = await AsMeant.ask(r, line);
      if ('error' in said) { continue; }
      this.after(st, before, r, said);
    }
    return this.done(st);
  }
  static async gold(seed: string, steps = 80): Promise<Walked> {
    const opening = seed === 'iscoed' ? GoldenWalk.opening : StockOpenings.none;
    const { journey } = await PlayTool.start(PlayTool.parse(['--world', seed, '--as', this.as, '--opening', opening]));
    const s = journey.session, st = this.state(s, `gold-follower ${seed}`, seed), h = new HonestPlayer(s);
    const r = new Runner(s);
    for (let i = 0; i < steps && s.campaign.running; i++) {
      const before = this.before(st), paused = h.paused;
      if (!await h.step().catch(() => false)) { break; }
      st.paused = (h.paused - paused) * 10;
      this.after(st, before, r, r.said());
    }
    return this.done(st);
  }
  private static state(s: PlaySession, name: string, seed: string): State {
    const c = s.campaign, w: Walked = { name, seed, minutes: 0, turns: [], fights: 0, aims: [], people: [],
      grounds: QuantityPlaces.empty(), days: QuantityDays.empty() };
    const here = c.world.one('at', c.playerActor ?? 'party') ?? '';
    const town = NoviceCountry.containing(c, here, 'settlement')?.id;
    return { s, w, aims: new Map(), from: c.history.length, start: new Set(c.readout.partyIds), seen: new Set(),
      ...town ? { town } : {} };
  }
  private static before(st: State) {
    const c = st.s.campaign, held = Undertakings.held(c);
    this.hold(st, held);
    return { at: BoredomCensus.here(st.s), minute: BoredomCensus.minutes(st.s), history: c.history.length,
      held: new Set(held.map(o => o.id)), followed: Undertakings.followed(c, held)?.id, gold: this.coin(st) };
  }
  private static after(st: State, b: ReturnType<typeof QuantityWalks.before>, r: Runner, said: Said) {
    const c = st.s.campaign, moved = BoredomCensus.here(st.s) !== b.at, took = BoredomCensus.minutes(st.s) - b.minute;
    const events = c.history.slice(b.history), held = Undertakings.held(c), now = new Set(held.map(o => o.id));
    if (moved && b.followed) { st.aims.get(b.followed)!.travelled += took - (st.paused ?? 0); }
    const arrivedOnly = moved && events.every(e => /^(go|travel|enter|leave|wait|ascend|descend)\b/.test(e.action));
    const finished = [...b.held].filter(id => !now.has(id)).map(id => st.aims.get(id)!).filter(a => !a.done);
    this.hold(st, held, events, finished);
    for (const a of finished) { this.close(a, st.aims, arrivedOnly, this.ending(events, a.id)); }
    QuantityPlaces.turn(c, st.w.grounds!, { from: b.at, to: BoredomCensus.here(st.s), minutes: took, events,
      gold: this.coin(st) - b.gold });
    st.w.turns.push(this.turned(r, said));
    QuantityDays.press(st.w.days!, st.seen, { ...st.shown ? { prev: st.shown } : {}, events, now: said });
    st.shown = said;
  }
  // How an aim the turn ended came to its end, as the act's own record has it (AimsConcluded).
  private static ending(events: readonly CampaignEvent[], aim: string): Ending | undefined {
    return events.flatMap(e => e.consequences ?? []).flatMap(c => c.kind === 'aim' && c.aim === aim ? [c] : []).at(-1);
  }
  // Seen through, but where the record says otherwise: past doing (lapsed), it never was; and led on, it is the first
  // part of the one held for the same end, which its minutes go to. a1's dragon had been read as slain by a company
  // that had crossed a march-stone on the way to it, 490 minutes, and by arriving alone (OR-12234).
  static close(a: AimRead, aims: ReadonlyMap<string, AimRead>, arrived: boolean, end?: Ending) {
    const next = end?.ended === 'led-on' ? aims.get(end.by) : undefined;
    if (next) { next.travelled += a.travelled; a.travelled = 0; }
    if (end && end.ended !== 'met') { return; }
    a.done = true; a.arrived = arrived;
  }
  private static coin(st: State): number {
    const c = st.s.campaign;
    return c.world.number(ModuleWriter.call('quantity', c.playerActor ?? 'party', 'gold'));
  }
  // Every aim held, kept once it is first held, with whoever it is about.
  private static hold(st: State, held: Objective[], events?: CampaignEvent[], finished: AimRead[] = []) {
    const c = st.s.campaign, here = c.world.one('at', c.playerActor ?? 'party') ?? '';
    // The town itself, not the ground under it: an aim taken up below by coming on what it is about (the rats come up
    // into the old working face, OR-413) is uncovered by going there, where the town's own rooms had held it as handed
    // out, the combat place under the town being within it (QuantityPlaces.place).
    const inTown = !!events && !!st.town && NoviceCountry.containing(c, here, 'settlement')?.id === st.town
      && !QuantityPlaces.place(c, here);
    // Not the life's own errand, its origin's (the drove's, on iscoed), which is what it came for; nor whom to ask
    // about what a notice says (LeadAims, DR-499), which hands out no job: the job is had by the asking.
    const origin = st.s.transcript.drawn?.origin;
    for (const o of held.filter(x => !st.aims.has(x.id))) {
      const own = Stakes.own(o) || (!!origin && o.id.startsWith(`${origin}__`));
      const anchor = Processes.of(c, o).target.subject;
      const line = this.come(o.id, own, finished, () => !!events && this.investigated(c, events));
      st.aims.set(o.id, { id: o.id, key: DifferenceCensus.key(o.id), kind: this.kind(o.when), text: o.text,
        travelled: 0, done: false, arrived: false, ...anchor ? { anchor } : {}, ...events ? { line } : {},
        ...inTown && line !== 'own' && !LeadAims.lead(c, o) ? { town: line } : {} });
    }
  }
  // How an aim was come by: the life's own; or, where it comes as another of its story is seen through in the same
  // act, as that one was, for it is that one's next part (OR-9000: the old ways going on, said as the quarry's job is
  // paid, follow from the den cleared below, not from a job handed out at the counter; thorn's u_onward_sought_pit had
  // been read as handed out by the paying, a question no stranger is offered). The acts that gave it come first: the
  // rats' job, had by asking of what a notice says, is uncovered, though the notice's own aim ends with the asking and
  // was handed out (DR-499).
  static come(id: string, own: boolean, finished: AimRead[], investigated: () => boolean): AimRead['line'] {
    if (own) { return 'own'; }
    return investigated() ? 'investigated'
      : finished.find(a => a.line && a.id.split('__')[0] === id.split('__')[0])?.line ?? 'handed';
  }
  static readonly looking = new Set(['search', 'look_closely', 'examine']);
  // Whether the acts that gave an aim were investigation: a check, a search, a look closer, or a question asked of
  // someone that only something learned first opens (a Topic that knows of something, or answers a question put). A
  // question offered to anyone who walks in ("Ask Cyril about the old quarry") is the job handed out by its label.
  // Or an act that read something closely, its author's reading of it perceived (Observe … as reading): looking under
  // the cloth at the drowned man in the shrine, his bruise read, is the body examined, not the job handed out.
  private static investigated(c: PlaySession['campaign'], events: CampaignEvent[]): boolean {
    const readings = new Set((c.module.observations ?? []).filter(o => o.aspect === 'reading').map(o => o.id));
    return events.some(e => {
      const op = c.operator(e.action);
      if (e.perceptions?.some(p => readings.has(p.id.split('@')[0]!))) { return true; }
      return !!op && (!!op.resolve || this.looking.has(op.schema ?? '') || (!!op.speaker && (!!op.answers
        || this.learned(op.requires))));
    });
  }
  // Whether a condition asks that something be known (not that it is not).
  private static learned(p: Predicate): boolean {
    if ('name' in p) { return p.name === 'knows'; }
    if (p.kind === 'and' || p.kind === 'or') { return this.learned(p.left) || this.learned(p.right); }
    return false;
  }
  private static done(st: State): Walked {
    const c = st.s.campaign, w = st.w, events = c.history.slice(st.from);
    w.fights = events.filter(e => e.combat.some(x => x.type === 'initiative')).length;
    w.minutes = events.length ? BoredomCensus.minutes(st.s) - this.first(st) : 0;
    w.aims = [...st.aims.values()];
    w.people = this.mattered(st);
    return w;
  }
  // The minute the walk began at (the clock as the start stood, read back from its first event's).
  private static first(st: State): number {
    const c = st.s.campaign, e = c.history[st.from];
    return e ? e.elapsed * 10 : BoredomCensus.minutes(st.s);
  }
  private static mattered(st: State): Mattered[] {
    const c = st.s.campaign, byId = new Map(c.module.entities.map(e => [e.id, e.name]));
    const joined = c.readout.partyIds.filter(id => !st.start.has(id)).map(id => ({ id,
      name: c.readout.creatures.find(k => k.id === id)?.name ?? id, why: 'joined' as const }));
    const anchors = [...new Set(st.w.aims.flatMap(a => a.anchor ? [a.anchor] : []))]
      .filter(id => id !== c.playerActor && !st.start.has(id))
      .map(id => ({ id, name: byId.get(id) ?? id, why: 'anchor' as const }));
    return [...joined, ...anchors];
  }
  // The rows of a turn by the Atlas's colours, and those the glance attests nothing for.
  static turned(r: Runner, said: Said): Turned {
    const g = r.leaf?.glance, rows = RunnerOffer.flat([...said.offer.primary, ...said.offer.rest]);
    const fight = said.moment === 'fight' || rows.some(o => o.id.startsWith('fight:'));
    const tones: Record<string, number> = {}, unwitnessed: string[] = [];
    // A row is marked by its indicator: a colour, or an icon with none (somewhere worth a look is drawn as an icon and
    // no colour, the owner's ruling of 15 November, TP-03). Counted by colour alone, a turn whose one lead was a way
    // further in had read as unmarked (OR-325: ten of iscoed's seventeen).
    let iconed = false;
    for (const o of fight ? [] : rows) {
      const shown = Indicator.of({ aspects: o.aspects as Aspect[] }), tone = shown.tone;
      iconed ||= !tone && shown.icons.length > 0;
      if (!tone) { continue; }
      tones[tone] = (tones[tone] ?? 0) + 1;
      if (!this.vouched(g, o)) { unwitnessed.push(`${tone} ${o.label}`); }
    }
    return { tones, none: !fight && !Object.keys(tones).length && !iconed, unwitnessed, fight };
  }
  // Whether a row's mark has a witness: one of those its mark was made of (Offered.witnessed: the fold's, which Attest
  // alone issues), or, where it was made of none, one the glance gives under its keys. A talk's leave bears the aim's
  // step, witnessed under the step's id (OR-9501); its Something else… bears a reply past the page, witnessed by the
  // talk (Attest.reply) and in no index of the glance's: looked for there, it had counted as unwitnessed at a1's
  // innkeeper (OR-12164), the measure's reading and not the mark unsound.
  static vouched(g: Parameters<typeof Attest.witness>[0],
    o: { id: string; does?: string; witnessed?: string[] }): boolean {
    return !!o.witnessed?.length || this.keys(o).some(k => !!Attest.witness(g, k));
  }
  // The ids a row may stand under in the glance: its own, its command's, the choice it was made of (an exit's way, a
  // journey on the map), the one it is inside.
  private static keys(o: { id: string; does?: string }): string[] {
    const id = o.id.replace(/\/\d+:.*$/, ''), does = o.does ?? '';
    return [o.id, id, does, does.replace(/^view:map:/, 'travel:'), id.replace(/^map:/, 'travel:'),
      `subject:${id.replace(/#.*$/, '')}`, ...does ? [does.replace(/\(.*$/, '')] : []].filter(Boolean);
  }
  // What an aim's condition asks, by the relations it reads: to kill, to fetch or bring, to tell or learn, to reach
  // or find, to see someone through, or a story's own stage (a relation of its own, none of these).
  static readonly kinds: [string, RegExp][] = [['kill', /^(dead|slain|defeated|killed|cleared|down|destroyed)/i],
    ['fetch', /^(carries|owns|ownedItem|holds|has|quantity|recovered|returned|brought|delivered|gave|given)/i],
    ['tell', /^(told|reported|knows|learned|heard|warned|asked)/i],
    ['reach', /^(at|visited|arrived|found|reached|been|seen|entered)/i],
    ['escort', /^(travelsWith|memberOf|follows|escorted|rescued|freed|joined)/i]];
  static kind(p: Predicate): string {
    const names = this.names(p).map(n => n.replace(/^[\w-]+__/, ''));
    const found = [...new Set(names.flatMap(n => this.kinds.filter(([, re]) => re.test(n)).map(([k]) => k)))].sort();
    return found.length ? found.join('+') : 'stage';
  }
  private static names(p: Predicate): string[] {
    if ('name' in p) { return [p.name]; }
    if (p.kind === 'not') { return this.names(p.value); }
    if (p.kind === 'and' || p.kind === 'or') { return [...this.names(p.left), ...this.names(p.right)]; }
    if (p.kind === 'compare') {
      return [p.left, p.right].flatMap(v => v.kind === 'call' ? [v.name] : v.kind === 'count' ? this.names(v.of) : []);
    }
    return [];
  }
}
