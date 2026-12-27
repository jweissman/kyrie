import { Beginnings } from './beginnings';
import type { CampaignView } from '../campaign-view'; import type { CampaignEvent } from '../record';
import { type Changed, type WorldDelta } from 'kyr-lang';
import type { Continuance } from './aim-answer';
import type { Candidate } from './promotion';
import type { Screen } from './screen-types';
import { LedAgain } from './led-again';
import { LedUnchosen } from './led-unchosen';
import { VisitedPlaces } from './visited-places';

// What the company has done here and that has nothing new to give, for now (the owner, 1 December, night: "in general
// we should always show things that you've done/seen/exhausted as grey text; and those options should never make it
// into the top four", and "certain things don't come back if you've tried them until 5 world days"). Read from what
// the engine already keeps, the campaign's own history, never a parallel list: an act tried here (a search, a look, a
// listen, a word put around, a pastime, an author's act) is spent once done here, until the world changes there (any
// change of the story made while the company stood there, or naming the place) or five world days have passed, when
// it is fresh again. Which acts rest so is the rules' kinds of trying (tried), and every author's act: a way, a wait,
// a talk turned to, a trade, a fight and the company's own gear never rest (a way to a place with nothing new is the
// place's: Glance.idle). The followed aim's own step is never spent (the gold stays continuous to its destination):
// the reader of a row says so (Glance, PlaceQuestion).
// Per place: each command done there, by the turn it was done at and the place's changes then; and the place's
// changes so far.
interface Done { at: number; mark: number }
interface Read { actor: string; read: number; last?: CampaignEvent; at: Map<string, string>;
  done: Map<string, Map<string, Done>>; marks: Map<string, number> }
export class Spent {
  // Five world days, in turns of ten minutes.
  static readonly days = 5;
  static readonly turns = Spent.days * 144;
  // The rules' kinds of trying (data/rules): looking and searching, listening and prodding, a word put about, a
  // pastime. Every author's act (a region's, an origin's) rests too; the rules' others (ways, waits, talk, trade,
  // fights, gear) never do.
  static readonly tried = new Set(['search', 'look_closely', 'examine', 'listen', 'prod', 'push', 'pry', 'look_down',
    'read_feeling', 'read_thought', 'make_venom', 'make_goodberry', 'read_item', 'watch_sky', 'pet', 'gather', 'ask', 'tell', 'sing_supper', 'experiment', 'appraise',
    'appraise_beyond', 'draw_out', 'rouse']);
  private static readonly logs = new WeakMap<readonly CampaignEvent[], Read>();
  // Whether an act of this command rests once tried: one of the rules' kinds of trying, or an author's own.
  static rests(command: string): boolean {
    const schema = command.split('(')[0]!;
    return this.tried.has(schema) || /^[a-z0-9]+__/.test(schema);
  }
  // The commands spent where the company stands, now (the turn: Screen.elapsed).
  static here(campaign: CampaignView, now: number): Set<string> {
    const r = this.of(campaign), here = r.at.get(r.actor);
    if (!here) { return new Set(); }
    const mark = r.marks.get(here) ?? 0;
    return new Set([...r.done.get(here) ?? []].filter(([, d]) => d.mark === mark && now - d.at < this.turns)
      .map(([command]) => command));
  }
  // The candidates, those spent marked: an act done here with nothing new (its command, or what it is led for), and a
  // way to a place with nothing new for now (Glance.idle); never what cannot wait, nor the followed aim's own step.
  static mark(campaign: CampaignView, screen: Pick<Screen, 'elapsed'>, at: { idle?: ReadonlySet<string>; aimed: boolean },
    cands: Candidate[]): Candidate[] {
    const spent = this.here(campaign, screen.elapsed);
    return cands.map(c => this.is(c, spent, at) ? { ...c, spent: true as const } : c);
  }
  private static is(c: Candidate, spent: ReadonlySet<string>, at: { idle?: ReadonlySet<string>; aimed: boolean }):
    boolean {
    // Never what cannot wait (a danger, the way back from it, the dark: LedUnchosen.kept), nor the aim's own step.
    if (c.whys.some(w => LedUnchosen.kept.has(w) || (at.aimed && LedUnchosen.aimed.has(w)))) { return false; }
    const to = /^to:(.+)$/.exec(LedUnchosen.key(c))?.[1];
    // A way to an idle place is spent only where nothing else leads by it (the way on through it to somewhere not yet
    // seen, out of a site, deeper: those are leads, not what is exhausted).
    return [c.command, c.for, this.undoes(c.binds)].some(x => !!x && spent.has(x))
      || (!!to && LedUnchosen.ways.has(c.kind) && !!at.idle?.has(to) && !c.whys.length);
  }
  // Putting a thing back as it was, by what is put back and from what to what: done with once the company has itself
  // put it so (a sluice swung open: "Swing the sluice-gate back" had led the page it was opened on, OR-12832), until
  // the place changes again, as any act tried here is.
  private static undoes({ thing, origin, result }: Record<string, string> = {}): string | undefined {
    return thing && origin && result ? `back:${thing}:${origin}:${result}` : undefined;
  }
  private static undone(campaign: CampaignView, event: CampaignEvent): string | undefined {
    const act = event.result === 'success' ? campaign.operator(event.action) : undefined;
    if (act?.schema !== 'change_thing') { return undefined; }
    const { thing, origin, result } = act.bindings ?? {};
    return thing && origin && result ? this.undoes({ thing, origin: result, result: origin }) : undefined;
  }
  // What the glance carries to be drawn grey: every spent candidate's choice id and command (Glance.spent), and every
  // place with nothing new for now (Glance.idle). Never the row the aim is led by, nor where it goes, whatever was read
  // of the place: the gold led to a turf-hut read as done with, and was grey on every page of forty (OR-12533).
  static said(cands: readonly Candidate[], idle?: ReadonlySet<string>, led?: Continuance):
    { spent?: string[]; idle?: string[] } {
    const by = led && 'witness' in led ? led.witness : undefined, to = /^(?:exit|travel):([^/]+)/.exec(by ?? '')?.[1];
    const ids = cands.filter(c => c.spent && c.choice !== by).flatMap(c => [c.choice, ...c.command ? [c.command] : []]);
    const places = [...idle ?? []].filter(id => id !== to);
    return { ...places.length ? { idle: places } : {}, ...ids.length ? { spent: [...new Set(ids)] } : {} };
  }
  private static of(campaign: CampaignView): Read {
    const actor = campaign.playerActor ?? 'party', log = campaign.history;
    let r = this.logs.get(log);
    if (!r || r.actor !== actor || log.length < r.read || (r.read > 0 && log[r.read - 1] !== r.last)) {
      r = { actor, read: 0, at: new Map(), done: new Map(), marks: new Map() };
      this.logs.set(log, r);
    }
    Beginnings.into(r.at, campaign.module);
    for (; r.read < log.length; r.read++) { this.take(r, log[r.read]!, campaign); }
    r.last = log[r.read - 1];
    return r;
  }
  // One command: the places its changes touched marked, and the act kept where it was done, after its own changes.
  private static take(r: Read, event: CampaignEvent, campaign: CampaignView) {
    const here = r.at.get(r.actor), delta: WorldDelta = campaign.changed(event);
    VisitedPlaces.moves(delta, r.at);
    const touched = new Set(delta.changes.flatMap(c => this.touched(c, here)));
    for (const p of touched) { r.marks.set(p, (r.marks.get(p) ?? 0) + 1); }
    const over = this.rests(event.action) ? event.action : this.undone(campaign, event);
    if (!here || !over) { return; }
    const done = r.done.get(here) ?? r.done.set(here, new Map()).get(here)!;
    done.set(over, { at: event.elapsed, mark: r.marks.get(here) ?? 0 });
  }
  // The places a change of the story touches: where the company stood as it was made, and any place it names; never
  // where the company stands, the attention paid it in passing, its body's hours (LedAgain.passing), the clock or the
  // world's own state (the dark).
  private static touched(c: Changed, here: string | undefined): string[] {
    if (LedAgain.passing.has(c.name)) { return []; }
    const args = c.args.filter(Boolean);
    // The world's own hours and skies (dark(), the clock) are no change of the place's.
    if (!args.length || args.includes('clock')) { return []; }
    return [...here ? [here] : [], ...args];
  }
}
