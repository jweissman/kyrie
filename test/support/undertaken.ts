import type { Call, Predicate } from 'kyr-lang';
import type { PlaySession } from '../../src/session/play-session';
import { AimAdvances } from '../../src/presentation/aim-advances';
import { AimAgain } from '../../src/presentation/aim-again';
import { AimAnswer } from '../../src/presentation/aim-answer';
import { AimAside } from '../../src/presentation/aim-aside';
import { AimContinuity } from '../../src/presentation/aim-continuity';
import { AimKindle } from '../../src/presentation/aim-kindle';
import { AimLed } from '../../src/presentation/aim-led';
import { AimWaits } from '../../src/presentation/aim-waits';
import { Undertakings } from '../../src/presentation/undertakings';
import type { Promoted } from '../../src/presentation/glance-types';
import { PlayerFrame } from '../../src/presentation/player-frame';
import { SceneTold } from '../../src/frame/scene-told';
import { SetAsideWaits } from '../../src/presentation/set-aside-waits';
import { PlayerView } from '../../src/presentation/player-view';
import { ProcessAsks } from '../../src/process/process-asks';
import { ToldConsequences } from '../../src/presentation/told-consequences';
import type { Glanced } from './glanced';
import { HonestPlayer } from './honest-player';

// What a page gives one who holds to an undertaking (OR-11282): a step toward it, a wait said, a bar said with its
// reason, or none of these. by: the row, the words, or why it is none.
// passed: beside words that say the aim waits, or is beyond the company (a step to help among them), an act offered
// here that would move it on (AimAdvances, asked of its own aim), no way and no blow: the words are not so. Not beside
// a danger here, which holds back what it likes.
// folded: the step is led with, and is none of the four rows shown.
export type Kept = 'step' | 'wait' | 'bar' | 'nothing';
export interface Given { kept: Kept; by: string; passed?: string; folded?: true }

// One undertaking as it was taken up from the page: who or what it is of, what was promised, in the page's words, and
// what in the world ends it; and what any page after gives toward it. A step is a row that serves this undertaking:
// gold is the followed aim's, whichever that is (PursuitWalk takes any), so that gold counts only while the aim
// followed is one of this undertaking's own.
//   an aim   taken up by its row, or a job, by the question that gives it: its own aims are the job's by their ids
//            (part: …_job1_ask, …_job1_aim, …_job1_owed, as the town's drawer names them; nothing in play goes by a
//            name, OR-12937), and it is over when none of them is held;
//   a favour answered (ProcessAsks): it is no aim, and has none; the answer is the whole of what is asked, done as it
//            is pressed, and what comes of it comes hours after (favourDue). It is over when that has come to pass, or
//            at once where nothing is to come of the answer given.
export class Undertaken {
  // What in the world ends a favour: of each thing to come of the answer, the first fact it writes.
  readonly ends: Call[];
  readonly kind: 'aim' | 'job' | 'favour';
  readonly of: string;
  readonly promised: string;
  readonly id: string;
  private constructor(private readonly session: PlaySession,
    taken: Pick<Undertaken, 'kind' | 'of' | 'promised'> & { id: string }) {
    ({ kind: this.kind, of: this.of, promised: this.promised, id: this.id } = taken);
    this.ends = this.kind === 'favour' ? this.toCome() : [];
  }
  // The row pressed, and what was undertaken by it; none where it took nothing up.
  static async by(g: Glanced, command: string): Promise<Undertaken | undefined> {
    const c = g.campaign, held = new Set(Undertakings.held(c).map(o => o.id));
    const row = PlayerView.choices(c).find(r => r.choice.id === command);
    const act = g.glance.acts.find(a => a.command === command || a.for === command);
    const label = act?.label ?? row?.choice.name ?? command;
    const story = row && ProcessAsks.answers(c, row.action) ? row.action.identity?.installation : undefined;
    await g.perform(command);
    if (story) {
      return new Undertaken(g.s, { kind: 'favour', of: Undertaken.asker(g.s, story), promised: label, id: story });
    }
    // By a row of its own, or the way out of here that is its step (HeldWay).
    const aim = command.startsWith('follow:') ? command.slice('follow:'.length) : act?.takes ? act.aim : undefined;
    const topic = /^\w+\((\w+)/.exec(command)?.[1] ?? '';
    const own = Undertakings.held(c).find(o => aim ? o.id === aim : !held.has(o.id)
      && [command, topic, row?.action.schema ?? ''].some(asked => Undertaken.part(o.id, asked)));
    const text = own && PlayerView.observe(c).objectives?.find(o => o.id === own.id)?.text;
    return own && new Undertaken(g.s, { kind: aim ? 'aim' : 'job', promised: text ?? label, id: own.id,
      of: row?.action.speaker ?? own.toward?.[0] ?? own.id });
  }
  // Whether one id is of the same job as another, as these instruments count a job: of one installation, their names
  // alike but for the last word.
  static part(id: string, of: string): boolean {
    const [a, b] = [id, of].map(x => x.replace(/^.*?__/, '').split('_')) as [string[], string[]];
    return Undertakings.story(id) === Undertakings.story(of) && a.length === b.length && a.length > 1
      && a.slice(0, -1).join('_') === b.slice(0, -1).join('_');
  }
  // The aim the page follows now, as undertaken: for a life read from where one aim has led on into another.
  static now(g: Glanced): Undertaken | undefined {
    const aim = g.screen.aims?.find(a => a.followed);
    const def = aim && Undertakings.held(g.campaign).find(o => o.id === aim.id);
    return def && new Undertaken(g.s, { kind: 'aim', of: def.toward?.[0] ?? def.id, promised: aim!.text, id: def.id });
  }
  // Whoever asked a favour: whom the story's own rules wait on (favourDue).
  private static asker(s: PlaySession, story: string): string {
    return this.rules(s, story).flatMap(r => r.and).flatMap(p => this.due(p) ? [p.args[0]!] : [])[0] ?? story;
  }
  // The rules of a story that wait on the hour its favour is wanted by, each by the conditions it wants together.
  private static rules(s: PlaySession, story: string) {
    return (s.campaign.module.rules ?? []).filter(r => r.id.startsWith(`${story}__`) && r.when)
      .map(r => ({ rule: r, and: this.all(r.when!) })).filter(r => r.and.some(p => this.due(p)));
  }
  private static due(p: Predicate): p is Call { return p.kind === 'call' && p.name === 'favourDue'; }
  private static all(p: Predicate): Predicate[] {
    return p.kind === 'and' ? [...this.all(p.left), ...this.all(p.right)] : [p];
  }
  // Of those rules, the ones the answer given has left to come: what each wants is so already, but for the hour and
  // where the company then stands.
  private toCome(): Call[] {
    const { world } = this.session.campaign, place = (p: Predicate) => JSON.stringify(p).includes('"?');
    return Undertaken.rules(this.session, this.id)
      .filter(({ and }) => and.every(p => Undertaken.due(p) || place(p) || world.test(p)))
      .flatMap(({ rule }) => (rule.effects ?? []).flatMap(e => e.kind === 'assert' ? [e.call] : []).slice(0, 1));
  }
  // Whether an aim is this undertaking's own.
  own(aim: string | undefined): boolean {
    return !!aim && this.kind !== 'favour' && (aim === this.id || Undertaken.part(aim, this.id));
  }
  // Whether it has ended: an aim's or a job's, none of its aims held; a favour's, what was to come of it come to pass.
  get over(): boolean {
    const c = this.session.campaign;
    return this.kind === 'favour' ? !this.ends.length || this.ends.some(e => c.world.test(e))
      : !Undertakings.held(c).some(o => this.own(o.id));
  }
  // Whether its own aim is met, as the record has it and the page says it ("… is met. Now find the bottom of the
  // barrow"), and the page has gone on to the next part of it, which is an undertaking of its own from then (Held takes
  // it up in its turn): the first level's far side come to, it had been written left there for the bottom still to
  // find, and the bottom then held to again (OR-12931). Never one led on for the same end ("Your aim now: You have the
  // bell. Take it to Finnan"), which is over with its last part; nor where the page follows another aim, the next part
  // dropped, which is a thread lost and is read as one.
  wentOn(g: Glanced): boolean {
    const now = g.screen.aims?.find(a => a.followed)?.id, c = g.campaign;
    return this.kind === 'aim' && now !== this.id && this.own(now)
      && !Undertakings.held(c).some(o => o.id === this.id)
      && c.history.some(e => ToldConsequences.all(e).some(x => x.kind === 'aim' && x.aim === this.id && x.ended === 'met'));
  }
  serves(a: Promoted, followed: string | undefined): boolean {
    if (this.kind === 'favour') { return !!a.command?.includes(`${this.id}__`); }
    return a.aim ? this.own(a.aim) : !!a.continues && this.own(followed);
  }
  // What the page gives toward it. A danger here, an answer owed or the dark comes before any undertaking, and says of
  // itself why it does: a bar, by the row that leads.
  given(g: Glanced): Given {
    const given = this.read(g), said = g.glance.continuance?.said ?? '';
    const passed = /^Your aim\b/.test(said) ? this.passed(g, g.screen.aims?.find(a => a.followed)?.id) : undefined;
    return { ...given, ...passed ? { passed } : {} };
  }
  // The page's words are of the aim followed, so they are held against that aim's own acts alone: said of a vault
  // beyond the company, they had been written untrue for a drain to search, held beside it and set aside (OR-14292).
  private passed({ campaign: c, glance }: Glanced, followed: string | undefined): string | undefined {
    const def = Undertakings.held(c).find(o => o.id === followed && this.own(o.id)), { rows } = PlayerFrame.of(c);
    if (!def) { return undefined; }
    const moving = AimAdvances.of(c, rows, def), gold = glance.acts.find(a => a.continues);
    const led = new Set([gold?.command, gold?.for, ...gold?.inside?.map(i => i.command) ?? []]);
    const still = rows.filter(r => moving.has(r.choice.id) && !r.choice.id.startsWith('attack')
      && !r.action.success.some(x => x.kind === 'assert' && x.call.name === 'at'));
    return [...moving].some(id => led.has(id)) ? undefined : still[0]?.choice.name;
  }
  private read(g: Glanced): Given {
    const { glance, screen } = g, followed = screen.aims?.find(a => a.followed)?.id;
    const step = glance.acts.find(a => this.serves(a, followed)), lead = glance.acts[0];
    if (step) {
      const shown = glance.offer?.primary.some(o => o.choice === step.choice || o.continues) ?? true;
      return { kept: 'step', by: step.label, ...shown ? {} : { folded: true as const } };
    }
    const said = glance.continuance?.said;
    const told = this.own(followed) && said ? Undertaken.told(said) : undefined;
    if (told && told.kept !== 'nothing') { return told; }
    const first = lead && (HonestPlayer.urgent.has(lead.why)
      || (!!said && lead.continues && Undertaken.first.some(w => typeof w === 'string' ? w === said : w.test(said))));
    if (first) { return { kept: 'bar', by: `first: ${lead.label}` }; }
    return told ?? this.aside() ?? this.unfollowed(g) ?? { kept: 'nothing', by: this.why(g, followed) };
  }
  // Set aside for other work, and waiting still on what the page said it waited on (AimAgain, which leads back to it
  // once it does not).
  private aside(): Given | undefined {
    const c = this.session.campaign, { aside = [], waited = {} } = c.following ?? {};
    const id = aside.find(x => this.own(x) && AimAgain.waits(c, x, waited[x]));
    return id ? { kept: 'bar', by: 'set aside, and still waiting on what it waited on' } : undefined;
  }
  // Or what it was set aside for is over, nothing is followed, and the page says that it waits (SetAsideWaits): counted
  // only by the page's own line, drawn on this page. Three threads of sixteen lives had been written lost under it
  // (OR-13696).
  private unfollowed({ campaign, screen, glance }: Glanced): Given | undefined {
    const waits = this.own(SetAsideWaits.of(campaign, screen)) ? SetAsideWaits.said(campaign, screen) : undefined;
    const drawn = waits && SceneTold.wanted(glance).find(line => waits.startsWith(line) || line.startsWith(waits));
    return drawn ? { kept: 'bar', by: drawn } : undefined;
  }
  private why(g: Glanced, followed: string | undefined): string {
    if (this.kind === 'favour') { return 'no aim, and no word of what is to come of it'; }
    if (this.own(followed)) { return 'followed, and nothing said'; }
    const held = Undertakings.held(this.session.campaign).some(o => this.own(o.id));
    const noted = g.screen.aims?.some(a => this.own(a.id) || a.folds?.some(f => this.own(f)));
    return `${held ? noted ? 'held, in the Notes alone' : 'held, and not in the Notes' : 'no aim of it is held'}; ${
      followed ? `the page follows ${followed}` : 'nothing is followed'}`;
  }
  // The page's sentences where an aim has no step, by what each gives: a time or a state that will pass; what bars the
  // way, named, and so what would lift it; or no more than that nothing goes on (each a loss: a player is told that
  // the thread is lost, and not why). A sentence that is none of these is a loss until somebody lists it. What is led
  // before it, said, is a wait: an answer somebody has a use for by an hour, an aim set aside that can be tried again.
  private static readonly waits = [AimWaits.slept, AimWaits.light, /^Your aim waits (for|until) /,
    /^Your aim wants \d+ coin/, /^You are (weary|hurt)/, /^You are ready for level/,
    /^What .+ of you will not wait/, /can be tried again\.$/];
  // What comes before any undertaking, followed or not, by the page's own words over the row it leads with: a light
  // where an aim's way goes on into the dark, and whoever is down tended (OR-13697).
  private static readonly first = [AimKindle.said, / (is|are) down[,:] /];
  private static readonly bars = [AimLed.dark, AimAside.unmapped, AimAnswer.forked, AimAnswer.either,
    / stands? in your aim's way/,
    /^Your aim waits: (?!nothing)/, /^Your aim's fight is beyond/, / bars? the way/, /^The way on is held by/,
    /^The way on, to .+ (is held by|goes into) /, / lies past a fight you may not /, /as (it|you) stands?: /,
    /(beyond (it|them|you)|there), and (beyond|you could)/, / here (are|is) (beyond (the company|you)|no fight)/,
    /^The way toward .+ is shut now\. ./, /^The way (out|to a light) is by .+, where ./,
    /what keeps it is more than (the company|you) can/, /your aim's way\b.*, at a risk\.$/i,
    /that try did not come off/, / warns? you off/, / (is|are) down[,:]? /];
  private static readonly empty = [AimAside.unfound, AimAside.idled, AimWaits.now, /nothing here goes on along it now/,
    /(is|are) still to be explored/, /^You have been everywhere in /, /^You do not know the way to/,
    /bears on your aim now/, AimContinuity.unfollowed, AimContinuity.noted];
  static told(said: string): Given {
    const has = (words: readonly (string | RegExp)[]) =>
      words.some(w => typeof w === 'string' ? w === said : w.test(said));
    if (has(this.waits)) { return { kept: 'wait', by: said }; }
    if (has(this.bars)) { return { kept: 'bar', by: said }; }
    return { kept: 'nothing', by: `${has(this.empty) ? 'said without a reason' : 'said, and unlisted'}: ${said}` };
  }
}
