import { CreatureDelta, type CampaignEvent } from '../record';
import type { CampaignView } from '../campaign-view';
import { Delta, type Changed, type WorldDelta } from 'kyr-lang';
import type { Candidate } from './promotion';
import type { Promoted, Why } from './glance-types';
import { CompanyRecall } from './company-recall';
import { PlayerFrame } from './player-frame'; import { VisitedPlaces } from './visited-places';

// What the page led with, what of it the company did where, and how much of its story had happened when it did
// (OR-417: no lead goes round). A lead taken here twice, for the same reason, with nothing happened since, is never
// led again, wherever the lead comes from: a way, an onward or advance step, one of the place's own acts, a talk led
// for a question. The owner's playtest of main had bounced between two adjacent hexes endlessly; over fifteen seeds
// seven walks by the page's own lead went round (the quarry pit and the green, Stonehold and its gate-passage, the
// same questions to Honoria Bulstrode again and again). This is OR-416's rule for a question asked again, made general.
// Once round is allowed: fled back up from the rats, the way down to face them is still the aim's
// (test/small/idle-aim); fled again, the way down is not led a third time, and what else there is to do leads.
//
// The story's mark counts the commands that changed something: anything but where the company stands and the
// attention a place pays it on the way (warned, patience), or the clock; and for a step from one place to another,
// only what it brought the company itself (somewhere first been, something learnt, someone met), so that the world
// going about its hours (a cook gone to the larder) is no reason to walk the same way again. Only what was led counts:
// what the company chose for itself is its own (and a need new since, a light lost, is a reason of its own).
// A change counts once: one that brings back what has been so before is no part of the story (OR-2096: an ear laid to
// the humming stone on every visit, its listening let go on leaving, had moved the mark each time, and the way down to
// the stair and back up again had been led four times over).
// A way is led round sooner than an act: taken from here once, and the page leading the company back here, nothing
// happened since, it is not led again, for it would only go round (OR-2096: the forecourt to the back-stone and back,
// twice over, nothing changed). Come back by its own choice, the company is led as before: what it chose for itself is
// its own (gone from Osric on the lane without a word, the way back to him is still the aim's: test/small/
// gold-whereabouts); nor where it has turned to another aim since (an aim followed in the chamber, the back room it
// had just come from is the step toward it: World › The step toward another level). An act may be tried twice (a fresh
// try at what failed: test/small/failed-led-round).
// Each act led, by the command it was led as, with every reason it was led for (Done.whys).
interface Done { mark: number; times: number; whys: Set<Why>; aim: string; aimed: boolean; step: boolean }
// A step taken as one the place led, where a journey led beside it begins the same way (see take): the record it
// replaced, should the next command be the journey's second leg.
interface Stepped { here: string; step: string; was?: Done; journey: readonly [string, Set<Why>]; aim: string }
// The company's last move, where the page led it for the aim: from where, to where, and how the story stood then; and
// whether only for an aim held, not the one followed (held).
interface Gold { from: string; to: string; mark: number; aim: string; held: boolean }
// Where the page said that the aim followed goes no further (AimContinuity's frontier): what it said, and whether what
// holds the aim there is beyond the company (held), or nothing was known there to go on by; and what bars its way, if
// anything does (bar): the thing, where it stands, and whether something could be done to it then (works). hands: that
// more of them would do, whom to ask said already in it (asked) or not (more). kept: that the world says so of the
// place itself, from wherever it is asked, so that it is asked again (WaysOfAim.stopped). risks: the place its way goes
// on to at a risk, where that alone stopped it: no stop to a company that stands there (OR-11778).
export interface Bar { thing: string; at: string; works?: true }
export interface Stop { said: string; held: boolean; bar?: Bar; hands?: 'asked' | 'more'; kept?: true;
  risks?: string }
// stops: each by the aim and the place, with how much had been done when the company was last shown it (acted: the mark
// without the steps that brought only somewhere new, and with each rest, which may put a fight within reach), and how
// many times running it has come to the same stop there.
// ticks: the measures that move by themselves, seen to while the company only walked or waited (LedAgain.ticks).
interface Read { actor: string; read: number; last?: CampaignEvent; mark: number; at: Map<string, string>;
  ticks: Set<string>;
  done: Map<string, Map<string, Done>>; seen: Set<string>; came: Map<string, number>; stepped?: Stepped; gold?: Gold;
  acted: number; stops: Map<string, Stop & { acted: number; times: number }> }
// ends: where each aim followed since the last command was shown to stop here (taking up another is no command: the
// page of the one taken up had stood for both, and s7's commoner was led back in to where the first had stopped).
interface Shown { acts: Map<string, Set<Why>>; aim: string; ends: Map<string, Stop> }
export class LedAgain {
  private static readonly logs = new WeakMap<readonly CampaignEvent[], Read>();
  // What the page led with before each command, by the command's place in the log: each act and its reasons, and the
  // aim followed then (none: '').
  private static readonly leads = new WeakMap<readonly CampaignEvent[], Map<number, Shown>>();
  // Where the company stands, the attention paid it in passing, and its body's own hours (hungry, weary, slept, when it
  // eats next): no part of its story (a need come on is a reason of its own, see again). Nor are its creatures' own
  // bodies and packs (CreatureDelta, OR-10214: a wound, a slot spent, a thing carried), which a command's delta holds
  // beside the world's: what is led again is read from the world's story, as it was before they were joined to it.
  static readonly passing = new Set(['at', 'stoodAt', 'tookWay', 'arrivedAt', 'lingered', 'warned', 'patience',
    'hungry', 'nextMeal', 'weary', 'lastSlept', ...CreatureDelta.names]);
  // The reasons that are the aim's (see Why).
  static readonly aimed = new Set<Why>(['advance', 'bound', 'kin', 'about', 'named', 'toward', 'held', 'help']);
  // What is led for the time it takes (a wait for the day, a night's camp): its time is what changes.
  private static readonly timed = new Set(['wait', 'rest', 'camp', 'study']);
  // A command that lets time pass and does nothing else.
  private static readonly idle = /^(wait|rest|camp)\w*\(/;
  // One that lets enough of it pass for something to have come within reach: a night slept, the dark waited for; never
  // the moment stood after a journey.
  private static readonly long = /^(wait_|rest|camp)\w*\(/;
  private constructor(private readonly r: Read, private readonly aim = '') {}
  // What the page shown leads with now, kept against the next command (see LedPages): each act, what it is led for,
  // and every reason its candidate had; and where the aim goes no further from here, that it does not (stop).
  static led(campaign: CampaignView, acts: readonly Promoted[], cands: readonly Candidate[], stop?: Stop) {
    const log = campaign.history, by = this.leads.get(log) ?? this.leads.set(log, new Map()).get(log)!;
    // Every candidate's reasons for one choice: a keeper's warning is answered by an act that is a candidate of its own
    // too (OR-482: the word to the man with the black candle, led for the danger and for the warning, kept only one).
    const whys = new Map<string, Why[]>();
    for (const c of cands) { whys.set(c.choice, [...whys.get(c.choice) ?? [], ...c.whys]); }
    const aim = this.following(campaign), ends = by.get(log.length)?.ends ?? new Map<string, Stop>();
    if (stop) { ends.set(aim, stop); } else { ends.delete(aim); }
    by.set(log.length, { aim, ends,
      acts: new Map(acts.flatMap(a => [a.for, a.command].filter((c): c is string => !!c)
        .map(c => [c, new Set([a.why, ...whys.get(a.choice) ?? []])] as const))) });
  }
  private static following(campaign: CampaignView): string {
    const f = campaign.following;
    return f?.chosen ? f.id : '';
  }
  static of(campaign: CampaignView): LedAgain {
    const actor = campaign.playerActor ?? 'party', log = campaign.history;
    let r = this.logs.get(log);
    if (!r || r.actor !== actor || log.length < r.read || (r.read > 0 && log[r.read - 1] !== r.last)) {
      r = { actor, read: 0, mark: 0, at: new Map(), ticks: new Set(), done: new Map(), seen: new Set(), came: new Map(),
        acted: 0, stops: new Map() };
      for (const c of campaign.module.initial) {
        if (c.kind === 'assert' && c.call.name === 'at') { r.at.set(c.call.args[0]!, c.call.args[1]!); }
      }
      this.logs.set(log, r);
    }
    const company = this.company(campaign, actor), leads = this.leads.get(log);
    for (; r.read < log.length; r.read++) {
      const event = log[r.read]!;
      this.take(r, event, { company, delta: campaign.changed(event), step: this.step(campaign, event),
        whom: CompanyRecall.whom(campaign, event), led: leads?.get(r.read)?.acts,
        aim: leads?.get(r.read)?.aim ?? '', ends: leads?.get(r.read)?.ends });
    }
    r.last = log[r.read - 1];
    return new LedAgain(r, this.following(campaign));
  }
  // How much of the story has happened: the commands that changed something.
  get mark(): number { return this.r.mark; }
  // Whether this was led and done here twice, come off or not, with nothing happened since, and no reason to lead it
  // now that it was not led for then.
  // A way, once, where the page led the company back here (see the mark), unless it was the aim's: once round is
  // allowed the aim's way (fled back up from the rats, the way down to them: test/weir-route).
  // And a walk led on to somewhere for nothing of the aim's (travel:, LeadsOn), once, nothing having happened since,
  // however the company came back (a journey's last leg is no step the page led): a weary commoner, nothing at the
  // store she could do, had been led out to the woods' edge and the aim led her straight back, over and over
  // (gold-rounds, 3 December). A walk led for an aim only held, not the one followed, is such a walk: the aim followed
  // waiting behind a fight too grave for the company, two held aims had led a commoner's heir from the store to the
  // fallen stones and back, twice over (gold-rounds, life 5).
  again(place: string, command: string, whys: readonly Why[]): boolean {
    const back = this.r.came.get(place) === this.r.mark;
    const waits = command.startsWith('travel:') && LedAgain.waits(whys);
    const journey = waits || (command.startsWith('travel:') && !whys.some(w => LedAgain.aimed.has(w)));
    return [...this.r.done.get(place) ?? []].some(([led, d]) => d.mark === this.r.mark
      && d.times >= (d.aim === this.aim && (d.aimed ? waits : journey || (d.step && back)) ? 1 : 2)
      && whys.every(w => d.whys.has(w)) && CompanyRecall.same(command, led));
  }
  // What stood where the aim followed came to a stop, at a place, while nothing but walking has happened since: the aim
  // has no more to do there than it had, from wherever the company now stands (OR-11102: with the levy's clerk to be
  // paid in a torc nobody had, every shop of a town led its gold back to the market-place, which said each time that
  // nothing there bore on the aim, twenty-nine moves of two lives' hundred; and a hall held by what was beyond a
  // warrior had been led back to from each way out of it). Come back to when something else has been done, and the same
  // said again, it stands twice as long each time: what is done elsewhere has been shown to be nothing to it (a wheel
  // that nothing opened held the way up a shaft, and after each thing looked at in the next room the gold went back to
  // it, fourteen times in talirawe's mage's last forty moves).
  // And where something barred it that nothing could be done to, until something has changed of that thing (take),
  // whatever is done meanwhile: the gold had gone back to the gap in the Shift Bridge after a tray carried and a ribbon
  // bought, eleven times in twenty lives (OR-11542).
  // Of one the world can be asked of, it is, and nothing counted (WaysOfAim.stopped).
  stopped(place: string): Stop | undefined {
    const stop = this.stop(place), shut = !!stop?.bar && !stop.bar.works;
    return stop && (shut || this.r.acted - stop.acted < 2 ** (stop.times - 1)) ? stop : undefined;
  }
  // The same, lapsed or not.
  stop(place: string): (Stop & { acted: number; times: number }) | undefined {
    return this.r.stops.get(`${this.aim}|${place}`);
  }
  // Where the aim followed was stopped by what is beyond the company, or bars its way, then or now.
  get halts(): Set<string> {
    return new Set([...this.r.stops].flatMap(([at, stop]) => {
      const i = at.lastIndexOf('|');
      return at.slice(0, i) === this.aim && (stop.held || stop.bar) ? [at.slice(i + 1)] : [];
    }));
  }
  // The aim's journey back to a place the company was led away from for nothing of the aim's, nothing having happened
  // since: the aim had nothing to do there then, and would have nothing now (the town's encounters of 6 December: a
  // commoner led from the store out toward the flattened barley, and the aim's way straight back, over and over).
  // Nor, for an aim only held, to a place whose own way out was the page's lead: led down to the back-stone for a held
  // aim, a mage was led out of it, nothing there to do, up to the stones, and straight down again (OR-2096's walk).
  private left(command: string, whys: readonly Why[]): boolean {
    const to = command.startsWith('travel:') ? command.slice('travel:'.length) : undefined, waits = LedAgain.waits(whys);
    return !!to && whys.some(w => LedAgain.aimed.has(w)) && [...this.r.done.get(to) ?? []]
      .some(([led, d]) => d.mark === this.r.mark && !d.aimed && (led.startsWith('travel:') || (waits && d.step)));
  }
  // Whether something is led for an aim held alone, and for nothing of the aim followed.
  private static waits(whys: readonly Why[]): boolean {
    return whys.includes('held') && !whys.some(w => w !== 'held' && LedAgain.aimed.has(w));
  }
  // A journey for an aim only held, led once already from anywhere, nothing having happened since: it had nothing to do
  // there then. The store and the fallen stones had led to each other from the green, the woods' edge and the shrine in
  // turn, once from each (OR-10869: a commoner of pufopude, her two aims held).
  private gone(command: string, whys: readonly Why[]): boolean {
    return command.startsWith('travel:') && LedAgain.waits(whys)
      && [...this.r.done.values()].some(led => {
        const d = led.get(command);
        return d?.mark === this.r.mark && d.whys.has('held');
      });
  }
  // The aim's step straight back to where the aim's own lead has just brought the company from, nothing having happened
  // since: gold that turns back on itself, which goes round from its first turn (OR-8125: up on Wrayford's gatehouse
  // leads there was nothing the aim could do yet and the gold led out to look further, and on the road below it led
  // back up, for the leads are the place the aim names; talirawe's warrior). Fled from a place, or come out of it by a
  // way that was not the aim's, the aim's way back is once allowed, as it was (again).
  // Nor is the way back for the aim followed one that turns, where an aim only held led out: taken from the light-box
  // to the stones for the one, a thief who had the other was told how far off its barrow was, by the light-box, and
  // shown no row that went there (OR-11780).
  private turned(campaign: CampaignView, place: string, c: Candidate): boolean {
    return c.whys.some(w => LedAgain.aimed.has(w)) && this.back(campaign, place, c.command, LedAgain.waits(c.whys));
  }
  back(campaign: CampaignView, place: string, command: string | undefined, held = false): boolean {
    const g = this.r.gold;
    return !!g && !!command && (held || !g.held) && g.to === place && g.mark === this.r.mark && g.aim === this.aim
      && PlayerFrame.of(campaign).row(command)?.action.bindings?.destination === g.from;
  }
  // A step from one place to another by a way of the place, not a journey (travel:): a journey's legs pass hours, and
  // what waits at its end may be open by then (Gatesend's merchant, met on a third walk from the march-stone of
  // Brynach: test/porthalen-hall), so that it goes round as an act does. A way slipped along past whoever bars it is
  // one (OR-11176: down a held stair and up it again, twice over).
  static step(campaign: CampaignView, event: CampaignEvent): boolean {
    return ['go', 'slip_past'].includes(event.act?.declaration ?? campaign.operator(event.action)?.schema ?? '');
  }
  // Whether a candidate has gone round here: what it is led for, or a talk, itself or all that it could be led for.
  private round(place: string, c: Candidate): boolean {
    const leaves = Object.values(c.leaves ?? {});
    if (c.command && (this.left(c.command, c.whys) || this.gone(c.command, c.whys))) { return true; }
    if (c.for) { return this.again(place, c.for, c.whys); }
    return (!!c.command && this.again(place, c.command, c.whys))
      || (!!leaves.length && leaves.every(a => this.again(place, a, c.whys)));
  }
  private taken(place: string, c: Candidate): boolean {
    const done = c.command && (c.kind === 'way' || c.kind === 'travel') ? [...this.r.done.get(place) ?? []] : [];
    return done.some(([led, d]) => d.mark === this.r.mark && CompanyRecall.same(c.command!, led));
  }
  // The candidates, those led round held: never led, not even bare, though each is still where it is drawn (Go…, the
  // lenses). What a talk is led for is what is done again, not the talk: held when all it could be led for is.
  // And a way taken once as it was led, nothing having happened since, is the last of the bare ways to lead again
  // (taken): the store, nothing left to do in it, had been led to over and over from the landing, the first of them.
  static hold(campaign: CampaignView, place: string, cands: Candidate[]): Candidate[] {
    if (!campaign.history.length) { return cands; }
    const led = this.of(campaign);
    return cands.map(c => !this.timed.has(c.kind) && (led.round(place, c) || led.turned(campaign, place, c))
      ? { ...c, held: true }
      : led.taken(place, c) ? { ...c, taken: true } : c);
  }
  private static company(campaign: CampaignView, actor: string): Set<string> {
    const w = campaign.world;
    return new Set([actor, ...['memberOf', 'travelsWith'].flatMap(n => w.related(n)
      .filter(f => f.args[1] === actor).map(f => f.args[0]!))]);
  }
  private static take(r: Read, event: CampaignEvent,
    at: { company: Set<string>; delta: WorldDelta; step: boolean; whom?: string;
      led?: Map<string, Set<Why>>; aim: string; ends?: Map<string, Stop> }) {
    this.onward(r, at.step && !at.led);
    const here = r.at.get(r.actor), { delta } = at;
    const grown = this.stronger(delta, at.company) ? [...r.stops.values()].filter(stop => stop.held) : [];
    for (const stop of grown) { Object.assign(stop, this.lapsed); }
    for (const [aim, stop] of here ? at.ends ?? [] : []) { this.stops(r, `${aim}|${here}`, stop); }
    this.changed(r, delta);
    VisitedPlaces.moves(delta, r.at);
    // A step, or time let pass (a wait, a rest): only what it brought the company is its story, not the world going
    // about its hours meanwhile (a walker waited after each journey, and the town's comings and goings had hidden a
    // round of Brockminster, the road and Windtower).
    const moved = r.at.get(r.actor) !== here, passed = moved || this.idle.test(event.action);
    const ticks = this.ticks(r, delta, passed);
    const fresh = delta.changes.filter(c => !ticks.has(c)).map(c => [Delta.line(c), c] as const)
      .filter(([key, c]) => !r.seen.has(key) && this.story(c, passed, at.company));
    for (const [key] of fresh) { r.seen.add(key); }
    if (fresh.length) { r.mark++; }
    if (moved ? fresh.some(([, c]) => c.name !== 'been') : fresh.length || this.long.test(event.action)) { r.acted++; }
    // The act as it was led: by its command; a talk led for nothing in it, by whatever was said to them in it (b2's
    // Honoria asked how the larder stands again and again, the talk led each time); or a journey led about the town
    // or across the country (travel:) whose first leg this is.
    const led = [...at.led ?? []], to = r.at.get(r.actor), who = at.whom;
    const journey = moved ? led.find(([c]) => c === `travel:${to}`) ?? led.find(([c]) => c.startsWith('travel:'))
      : undefined;
    const as = led.find(([c]) => CompanyRecall.same(c, event.action))
      ?? (who ? led.find(([c]) => c === `talk_to(${who})`) : undefined) ?? journey;
    // A try that failed is done as one that came off: led again with nothing changed, it would only fail again (OR-482:
    // "Tell the man with the black candle the town knows what he has done", failed, led a second and a third time).
    // Where the company now stands, come to by a step the page led, as the story stood then.
    if (moved && to) { if (as) { r.came.set(to, r.mark); } else { r.came.delete(to); } }
    // Somewhere new, or something learnt on the way, is the story moved on: the way back from it is the aim's again.
    const gold = moved && !fresh.length && !!as && this.aimed.has([...as[1]][0]!);
    if (moved) {
      r.gold = gold && here && to
        ? { from: here, to, mark: r.mark, aim: at.aim, held: this.waits([...as[1]]) } : undefined;
    }
    if (!here || !as) { return; }
    const was = r.done.get(here)?.get(as[0]);
    this.record(r, here, as, { aim: at.aim, step: at.step && as !== journey });
    if (journey && as !== journey) { r.stepped = { here, step: as[0], ...was ? { was } : {}, journey, aim: at.aim }; }
  }
  // A measure that has moved while the company only walked or waited moves by itself, and is no part of the story when
  // it moves during an act (Tamaun's gardens, greener or browner by the watch, and the light a body has taken: the
  // great mirror, cranked to and fro, was led to seventeen times running, OR-11776); never what is carried, coin among
  // it, which is spent on a road as at a counter.
  private static ticks(r: Read, delta: WorldDelta, passed: boolean): Set<Changed> {
    const own = delta.changes.filter(c => c.value !== undefined && c.name !== 'quantity')
      .map(c => [`${c.name}(${c.args.join()})`, c] as const);
    if (passed) { own.forEach(([key]) => r.ticks.add(key)); }
    return new Set(own.filter(([key]) => r.ticks.has(key)).map(([, c]) => c));
  }
  // Someone come along, or a level gained: what was beyond the company is to be reckoned again, and no stop for it
  // stands for having been said (s7's warrior came to a stop in the barrow alone, "more hands first", got a friend at
  // the stair for it, and was told there that nothing more of the barrow was open to him, and led up out of it into the
  // woods).
  private static stronger(delta: WorldDelta, company: Set<string>): boolean {
    return delta.changes.some(c => c.sign === '+' && company.has(c.args[0]!)
      && ['memberOf', 'travelsWith', 'creatureLevel'].includes(c.name));
  }
  // What barred the aim's way, something now changed of it (the water run down, the door unlocked): no stop for it
  // stands, here or on the way to it. That it was tried, or is no longer listened at, is no change in it: s7's mage
  // went out from a buried portal, and for the ear taken from it was led straight back (OR-11691).
  private static changed(r: Read, delta: WorldDelta): void {
    const changes = delta.changes.filter(c => c.name !== 'tried');
    r.stops.forEach(({ bar }, k) => {
      if (bar && changes.some(c => c.args.includes(bar.thing))) { r.stops.delete(k); }
    });
  }
  private static readonly lapsed = { acted: Number.NEGATIVE_INFINITY, times: 0 };
  private static stops(r: Read, at: string, stop: Stop): void {
    const was = r.stops.get(at), same = was?.said === stop.said;
    r.stops.set(at, { ...stop, acted: r.acted, times: !same ? 1 : was.acted === r.acted ? was.times : was.times + 1 });
  }
  // A journey's first leg goes the way a step of the place led beside it goes: taken as that step, until the next
  // command is the journey's second leg (a step with nothing led before it: a journey's legs are taken one after
  // another, the page leading nothing between them), and then the journey led. From the fallen stones, the way back
  // to Garret's store (a held aim's) had been taken for the onward step up the slope it begins with, never counted,
  // and the store and the stones led to each other for good (s7's commoner, OR-9574). Read as the command comes, the
  // first leg is read before the second is taken.
  private static onward(r: Read, unledStep: boolean): void {
    const s = r.stepped;
    r.stepped = undefined;
    if (!s || !unledStep) { return; }
    const done = r.done.get(s.here)!;
    if (s.was) { done.set(s.step, s.was); } else { done.delete(s.step); }
    this.record(r, s.here, s.journey, { aim: s.aim, step: false });
  }
  private static record(r: Read, here: string, as: readonly [string, Set<Why>],
    { aim, step }: Pick<Done, 'aim' | 'step'>): void {
    const done = r.done.get(here) ?? r.done.set(here, new Map()).get(here)!, was = done.get(as[0]);
    const again = was?.mark === r.mark, whys = new Set([...again ? was.whys : [], ...as[1]]);
    // Led for the aim, by the reason it was led with (the first of them: see led).
    const aimed = (again && was.aimed) || this.aimed.has([...as[1]][0]!);
    done.set(as[0], { mark: r.mark, times: again ? was.times + 1 : 1, whys, aim, aimed, step });
  }
  // Whether one change is part of the story (see the mark).
  private static story(c: Changed, moved: boolean, company: Set<string>): boolean {
    const args = c.args;
    if (this.passing.has(c.name) || args.includes('clock')) { return false; }
    // Nor a ration eaten on the road as the meal comes round: each had been the story moving on, so that a walk of a
    // day or more was led round for good (the landing and the barrow, three times over, a mage's first hour on s0).
    if (moved && c.name === 'quantity' && args[1] === 'rations') { return false; }
    return !moved || args.some(a => company.has(a));
  }
}
