import { mkdirSync, writeFileSync } from 'node:fs';
import { ModuleWriter, type World } from 'kyr-lang';
import { PlayTool } from '../../src/cli/play-tool';
import { Runner, type Aim, type Offered, type Said } from '../../src/cli/runner';
import { RunnerFight } from '../../src/cli/runner-fight';
import type { Campaign } from '../../src/campaign/campaign';
import { TalkWay } from './talk-way';
import { RunnerFind } from './runner-find';
import { MarkTruth } from './mark-truth';
import { TrustCensus } from './trust-census';
import { GoldPath } from './gold-path';
import { Kept } from './kept';
import { FavourAsked } from './favour-asked';

// The reference life's two expeditions on s0, walked and measured (the owner's focus strike, 29 November, late night:
// "make the second expedition categorically different from the first"; data/generation/town/notice.kyrt's return
// groups). A warrior buys light, takes on Thea at Finnan's fire and the first job off the tally-board, goes up through
// the woods and down under the stones, fights what the job names, and comes out; is met in town by name and deed and
// told who is overdue; takes one of the two things the Company stands (its hand, or the shrine-keeper's blessing); goes
// down again by the way chalked on the board in one act, past the portal stone, to the delver at the foot of the stair;
// and brings him up. Or, on the board's own path (main), takes the next job instead. Every act by the rows the runner
// offers. Each act is kept with its kind (a routine move, a light, a wait, a talk, an act, a fight), what it told and
// what it wrote to the world; as a gold-follower plays it (follow: the newest aim taken is followed), the gold on each
// turn and the aim that explains it; with census, the trust contracts read at every turn (MarkTruth, TrustCensus); with
// scenes (a directory), a checkpoint kept just before each moment to be pictured (scripts/expedition-sheets.ts).
export type Kind = 'move' | 'light' | 'wait' | 'talk' | 'act' | 'fight';
export interface Step { trip: string; kind: Kind; label: string; told: string[]; wrote: number; minutes: number;
  gold: string[]; aim?: string }
export type Choice = 'hand' | 'bless' | 'main';
export class TwoExpeditions {
  readonly steps: Step[] = [];
  readonly breaches: string[] = [];
  readonly told: Record<string, string> = {};
  private readonly held = new Set<string>();
  private heard?: string;
  trip = 'town';
  scene?: string;
  // The gold followed, read at every act (GoldPath): a dead end, a loop, a lost fight in the aim's gold.
  readonly path: GoldPath;
  private constructor(readonly r: Runner, readonly campaign: Campaign, public s: Said,
    readonly o: { follow?: boolean; census?: boolean; scenes?: string }) { this.path = new GoldPath(campaign); }
  static async start(o: TwoExpeditions['o'] = {}): Promise<TwoExpeditions> {
    const { journey } = await PlayTool.start(PlayTool.parse(['--world', 's0', '--as', 'human/warrior/Wenna',
      '--opening', 'none']));
    const r = new Runner(journey.session);
    return new TwoExpeditions(r, journey.session.campaign, r.said('look'), o);
  }
  // The life back from its first trip, or come home to the board from it too, as whoever plays on from there finds it:
  // a gold-follower's, with the trust contracts read at every turn, walked once a process and a copy handed to each.
  private static readonly walked = new Map<string, Promise<TwoExpeditions>>();
  static async after(way: 'first' | 'home'): Promise<TwoExpeditions> {
    const walked = this.walked.get(way) ?? (async () => {
      const w = way === 'home' ? await this.after('first') : await this.start({ follow: true, census: true });
      if (way === 'home') { await w.back('main'); } else { await w.first(); }
      return w;
    })();
    this.walked.set(way, walked);
    return (await walked).copy();
  }
  // The life as it stands, with all that was kept of it, gone on from beside it.
  private copy(): TwoExpeditions {
    const session = Kept.beside(this.r.session), r = new Runner(session);
    const w = new TwoExpeditions(r, session.campaign, r.said('look'), this.o);
    w.steps.push(...this.steps); w.breaches.push(...this.breaches); Object.assign(w.told, this.told);
    for (const id of this.held) { w.held.add(id); }
    w.heard = this.heard ?? this.said(); w.trip = this.trip; w.path.as(this.path);
    return w;
  }
  get world(): World { return this.campaign.world; }
  // The life as it stands, played on beside it under another seed (its draws keyed by it: RandomStreams), for trials
  // of what comes after (scripts/second-descent-trials.ts). A harness's reach into the campaign's state, never play's.
  fork(seed: string): TwoExpeditions {
    const session = this.r.session.copy();
    (session.campaign as unknown as { current: { seed: string } }).current.seed = seed;
    const r = new Runner(session), w = new TwoExpeditions(r, session.campaign, r.said('look'), { ...this.o, census: false,
      scenes: undefined });
    w.trip = this.trip;
    return w;
  }
  // Whether the company is gone: every one of it fallen, or the life ended.
  wiped(): boolean { return !!this.s.end || !this.holds('able', 'party'); }
  // A night in the town as a careful player keeps one: a bed at the shrine, then first light.
  async night(): Promise<void> {
    await this.to('green'); await this.to('shrine'); await this.maybe('^Take a pallet|^Rest six hours');
    if (await this.maybe('^Wait until dark')) { /* (the day out first) */ }
    await this.maybe('^Wait until first light');
  }
  static P(x: string): string { return `region__s1_${x}`; }
  at(): string | undefined { return this.world.one('at', 'party'); }
  holds(name: string, ...args: string[]): boolean { return this.world.test(ModuleWriter.call(name, ...args)); }
  n(name: string, ...args: string[]): number { return this.world.number(ModuleWriter.call(name, ...args)); }
  // What the last act came to, whatever a companion asked after it and was answered (FavourAsked).
  said(): string { return this.heard ?? this.s.scene.lines.join(' '); }
  name(x: string): string {
    return this.campaign.module.entities.find(e => e.id === TwoExpeditions.P(x))?.name.split(', ')[0] ?? x;
  }
  rows(): Offered[] { return TalkWay.rows(this.s); }
  // Routine: a way gone by, a light lit, a wait.
  static routine(k: Kind): boolean { return ['move', 'light', 'wait'].includes(k); }
  count(trip: string, routine = true): number {
    return this.steps.filter(x => x.trip === trip && (!routine || TwoExpeditions.routine(x.kind))).length;
  }
  private static kind(id: string, label: string): Kind {
    if (/^(exit|travel):/.test(id) || /^(Out to|Down to|Up to|Into|To) /.test(label)) { return 'move'; }
    if (/^Light a (torch|candle)/.test(label)) { return 'light'; }
    if (/^Wait/.test(label)) { return 'wait'; }
    return /^(Ask|Tell|Pay|Give|Say|Talk)\b|: whether/.test(label) ? 'talk' : 'act';
  }
  async say(id: string, label = id): Promise<void> {
    if (this.scene && this.o.scenes) {
      mkdirSync(this.o.scenes, { recursive: true });
      writeFileSync(`${this.o.scenes}/${this.scene}.checkpoint.json`, JSON.stringify({ step: { n: 0,
        act: this.r.does(id), label }, checkpoint: this.r.session.checkpoint(), log: [] }));
      this.scene = undefined;
    }
    const before = this.world, t0 = this.n('watch', 'clock');
    this.path.offered(this.rows(), id, this.at());
    const said = await this.r.ask(JSON.stringify({ act: id }));
    if ('error' in said) { throw new Error(`${label}: ${said.error}`); }
    this.s = await RunnerFind.heard(this.r, said);
    const told = [...this.s.scene.lines];
    let fought = false;
    for (let i = 0; i < 40 && this.s.moment === 'fight' && !this.s.end; i++) {
      this.s = await this.r.ask(JSON.stringify({ act: RunnerFight.through })) as Said;
      told.push(...this.s.scene.lines); fought = true;
    }
    // One over before its first choice was a fight too: the one foe left standing put down by a companion's first blow.
    fought ||= told.some(l => /\bThe fight is (won|lost)\b/.test(l));
    const wrote = this.world.changesSince(before)
      .filter(c => !/"name":"(at|been|watch|seen|visited)"/.test(JSON.stringify(c))).length;
    await this.followed();
    this.path.after(this.s, this.rows(), this.wiped());
    if (this.o.census && this.s.moment !== 'fight') {
      const turn = `${this.trip}: ${label}`;
      this.breaches.push(...await MarkTruth.of(this.r.session, turn), ...TrustCensus.of(this.r.session, turn));
    }
    const gold = [...new Set(this.rows().filter(x => x.aspects.includes('undertaking')).map(x => x.label))];
    this.steps.push({ trip: this.trip, kind: fought ? 'fight' : TwoExpeditions.kind(id, label), label, told, wrote,
      minutes: this.n('watch', 'clock') - t0, gold, ...this.s.aim ? { aim: this.s.aim } : {} });
    this.heard = undefined;
    const asked = FavourAsked.answer(this.rows()), heard = this.said();
    // The act's own step kept the last, and what it came to what was heard, for whoever reads the walk by its acts.
    if (asked) {
      const own = this.steps.pop()!;
      await this.say(asked.id, asked.label);
      this.steps.push(own); this.heard = heard;
    }
  }
  // A gold-follower: the newest aim taken is followed, as a player follows the job just taken; else, nothing followed,
  // the first held.
  private async followed(): Promise<void> {
    if (!this.o.follow || this.s.moment === 'fight') { return; }
    const aims: Aim[] = this.s.aims ?? [], fresh = aims.find(a => !this.held.has(a.id));
    for (const a of aims) { this.held.add(a.id); }
    const pick = fresh && !fresh.followed ? fresh : !aims.some(a => a.followed) ? aims[0] : undefined;
    if (!pick) { return; }
    const f = await this.r.ask(JSON.stringify({ follow: pick.id }));
    if (!('error' in f)) { this.s = f; }
  }
  async to(place: string): Promise<void> { await this.say(`exit:${TwoExpeditions.P(place)}`, `To ${place}`); }
  private async find(words: string): Promise<Offered | undefined> {
    const way = await TalkWay.find(this.r, this.s, TalkWay.called(new RegExp(words, 'i')));
    this.s = way.said;
    return way.o;
  }
  async act(words: string): Promise<void> {
    const o = await this.find(words);
    if (!o) { throw new Error(`${words} at ${this.at()}: ${this.rows().map(x => x.label).join(' | ')}`); }
    await this.say(o.id, o.label);
  }
  async maybe(words: string): Promise<boolean> {
    const o = await this.find(words);
    if (o) { await this.say(o.id, o.label); }
    return !!o;
  }
  async lit(): Promise<void> {
    if (/pitch dark|gutters out|burns down/.test(this.said())) { await this.maybe('light a torch|light a candle'); }
  }
  private async answered(): Promise<void> {
    for (let i = 0; i < 4 && await this.maybe('^Say you (have come for|do not know|would rather not)'); i++) { /* */ }
  }
  // The first level, the way the first trip walks it to its gate: whatever is set on the way sprung or passed, whoever
  // stands in it fought (the job's band among them), and the band that holds the gate last. Which snare and which bands
  // is the world's own draw (OR-11175).
  private async down(): Promise<void> {
    await this.to('ud_barrow_mouth'); await this.job(); await this.to('ud_barrow_passage'); await this.lit();
    await this.job();
    for (const place of ['ud_barrow_chamber', 'ud_barrow_back_stone']) {
      await this.past(place); await this.lit(); await this.maybe('^Attack the'); await this.lit();
    }
  }
  // The band the first job names, put down where it lives off the way down, and the way come back to.
  private async job(): Promise<void> {
    const aim = (this.s.aims ?? []).find(a => /job1_aim$/.test(a.id))?.text ?? '', here = this.at();
    const [, band, room] = /^Put down (.+?) in the ([^,]+),/.exec(aim) ?? [];
    if (!room || /chamber|stone$/.test(room) || !await this.maybe(`^(To|Up to|Into) the ${room}$`)) { return; }
    // careful: another band may be in the room with it, so the one named is fallen on, not the first on the page.
    await this.lit(); await this.maybe(`^Attack ${band}`); await this.lit(); await this.say(`exit:${here}`, 'Back');
  }
  // Into a room by the way the page has to it, past what is set across it: looked at closely, then worked by whichever
  // act the snare offers, the pole's before another, and gone by at a risk where none clears it.
  private async past(place: string): Promise<void> {
    const way = `exit:${TwoExpeditions.P(place)}`, on = (re: RegExp) => this.rows().find(o => o.id.startsWith(way)
      && re.test(o.id.slice(way.length)));
    for (const re of [/Look closely$/, /[Pp]ole/, /[Pp]ole/]) {
      const o = on(/^(\/0:Go)?$/) ? undefined : on(re);
      if (o) { await this.say(o.id, o.label); }
    }
    const go = on(/^(\/0:Go)?$/) ?? on(/Risk/);
    if (!go) { throw new Error(`no way to ${place}: ${this.rows().map(x => x.label).join(' | ')}`); }
    await this.say(go.id, `To ${place}`);
  }
  // The opening and the first expedition: a light, Thea, the first job, the woods, the stones, the barrow, the fight
  // it names, and out.
  async first(): Promise<void> {
    await this.to('green'); await this.to('shop');
    await this.act('^(Talk to|Ask) '); await this.act('^Buy a torch'); await this.maybe('^Buy a torch');
    await this.to('green'); await this.to('taproom');
    await this.act('^(Talk to .*come along|.*: whether .* would come along)'); await this.act('to join the company');
    await this.act('who would come along$'); await this.answered();
    await this.act('what work there is');
    this.told.job = this.said();
    this.trip = 'one';
    await this.to('green'); await this.to('wood_edge'); await this.to('wood_ride');
    await this.act('^Search here'); await this.maybe('^Pick the woundwort'); await this.to('wood_stones');
    await this.act('^Wait an hour'); await this.maybe('^Light a torch'); await this.to('ud'); await this.lit();
    await this.maybe('^Search here'); await this.maybe('^Collect a hooded lantern');
    await this.down();
    await this.maybe('^Hide in the cleft|^Wait until first light');
    await this.out();
  }
  // Out to the green, and on again from wherever a band in the way stopped the company short of it.
  private async out(): Promise<void> {
    await this.act(`^Out to ${this.name('green')}`);
    for (let i = 0; i < 4 && this.at() !== TwoExpeditions.P('green') && await this.maybe('^Out to '); i++) { /* */ }
  }
  // The return: met at the board, paid, and what the Company stands asked; then the one taken.
  async back(choice: Choice): Promise<void> {
    this.trip = 'town2';
    this.scene = 'recognition';
    await this.to('taproom');
    this.told.hail = this.steps.at(-1)!.told.join(' ');
    const dealer = this.name('innkeeper');
    await this.maybe(`^(Tell ${dealer} the (lamp|mark|work)|Give ${dealer} .*tally-stick)`); await this.answered();
    if (choice === 'main') { return; }
    this.scene = 'choice';
    await this.act(`after ${this.name('overdue')}`);
    this.told.stands = this.steps.at(-1)!.told.join(' ');
    if (choice === 'hand') {
      this.scene = 'taken-hand';
      const down = 'to go down with you, on the Company';
      await this.act(`${down}|^Talk to ${this.name('cohand')}`);
      if (!this.holds(TwoExpeditions.P('kit'), 'party')) { await this.act(down); }
    } else {
      await this.to('green'); await this.to('shrine');
      this.scene = 'taken-blessing';
      await this.act(`^(Ask ${this.name('priest')}|${this.name('priest')}:) to bless`);
      this.told.blessed = this.steps.at(-1)!.told.join(' ');
    }
  }
  // The second expedition: down by the way chalked on the board in one act, the portal stone's counterweight freed,
  // the foot of the stair; the delver got up and brought out.
  // careful: after a night in the town, whatever has come in since (the deep's newcomers) is met on the way down and
  // fought where it bars the way, as the descent stops for it; the blessed, whom they will not come at (the shrine's
  // ward), go by them.
  async second(choice: Exclude<Choice, 'main'>): Promise<void> {
    await this.to('green'); await this.maybe('^Light a torch');
    this.trip = 'two';
    const fights = async () => choice !== 'bless' && await this.maybe('^Attack ');
    await this.again(fights);
    if (await fights()) { await this.lit(); }
    if (this.wiped()) { return; }
    await this.maybe('^Lever the jammed counterweight'); await this.lit();
    this.scene = `problem-${choice}`;
    await this.act('^Down to the foot of the stair');
    // What going down told, before any light made after it (whoever bore the torch may fall there); and what the page
    // holds of it for a look, where a band of the level walks in on them first and takes its room (OR-11166).
    this.told.foot = [...this.steps.at(-1)!.told, ...this.r.leaf?.glanced?.unsaid ?? []].join(' ');
    await this.lit();
    if (choice === 'hand') { await this.maybe('^Attack'); await this.lit(); }
    if (this.wiped()) { return; }
    await this.act(`^Ask ${this.name('overdue')} to come with you`);
    await this.act(`^Out to ${this.name('green')}`);
    this.trip = 'town3';
    await this.to('taproom');
    this.told.home = this.steps.at(-1)!.told.join(' ');
    // Said as he is set down there, unasked (OR-12371).
    this.told.owed = this.told.home;
  }
  // Down to the back-stone by the way chalked, and on again from wherever it is broken off: a band in the way fought, a
  // waymark seen, a companion's favour come to its hour (OR-11135).
  private async again(fights: () => Promise<boolean>): Promise<void> {
    const back = TwoExpeditions.P('ud_barrow_back_stone');
    for (let i = 0; i < 4 && this.at() !== back && !this.wiped(); i++) {
      if (await fights()) { await this.lit(); continue; }
      await this.act('^(Down to|To) the back-stone'); await this.lit();
    }
  }
  // The board's own second trip, for the census: the next job taken, gone down to, done and paid.
  async next(): Promise<void> {
    await this.act('what work there is');
    this.trip = 'two';
    await this.to('green'); await this.maybe('^Light a torch');
    await this.again(() => this.maybe('^Attack '));
    await this.maybe('^Search (here|the )'); await this.maybe('tally-stick'); await this.maybe('^Attack'); await this.lit();
    await this.act(`^Out to ${this.name('green')}`);
    this.trip = 'town3';
    await this.to('taproom');
    await this.maybe(`^(Tell ${this.name('innkeeper')} the|Give ${this.name('innkeeper')} .*tally-stick)`);
  }
}
