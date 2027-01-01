import { Beginnings } from './beginnings';
import type { CampaignView } from '../campaign-view'; import type { CampaignEvent } from '../record';
import { VisitedPlaces } from './visited-places';
import { EntityIndex, Spatial, type Entity, type Module, type WorldDelta, Delta } from 'kyr-lang';
import { CampaignReading } from './campaign-reading';
import { CompanySenses } from './company-senses';
import { Knowing } from './knowing'; import { KnownWays } from './known-ways';
import { Presence } from './presence';
import type { Screen } from './screen-types';
import { FictionalTime } from '../time';
import { Tries, type Try } from './tries';

// Where a company stands, and who and what is in view there: all that is read of a page here; none in view, of a place
// it is not at (Onward).
export interface Standing { place: { id: string }; people: readonly { id: string }[];
  things: readonly { id: string }[] }
// What the company remembers of its own story, for the glance (see Glance): where it has been, whom it has spoken
// with, what it has done where, and what it has seen, as of the command before the last (so that what the last one
// showed is new) and with the last. Read from the event log as VisitedPlaces reads it: kept per log, read on from where
// the last reading stopped, and from the start again if the log was cut back or its last entry rewritten.
interface Read {
  actor: string; read: number; last?: CampaignEvent; at: Map<string, string>;
  // Up to the command before the last: the places been to, the observations seen (by id and by their words).
  visited: Set<string>; seen: Set<string>; texts: Set<string>;
  // Up to the command before the last: whom the company has spoken with, whom it has said a word to past their greeting
  // (a talk opened and no more is a greeting: OR-12958), and what it has done where.
  talked: Set<string>; asked: Set<string>; done: Map<string, Set<string>>;
  // Where the company last spoke with each one it has spoken with: its own experience, not where they are now.
  spoke: Map<string, string>;
  // Where the company last stood in a place with each one and each thing it has been in a place with: where it last
  // saw them, which is all it knows of where they are (OR-880).
  saw: Map<string, string>;
  // And where it last saw each one it has since seen to be gone from there, knowing no more where they are (OR-13417).
  left: Map<string, string>;
  // Who was not where the company had been told they were, as it stood there, by that place (OR-12948).
  absent: Set<string>;
  // Whom it has been beside with light to see them by, and whether it has a light now (Strangers).
  sighted: Set<string>; lit: boolean;
  // The places it has been in with light to see them by.
  seenIn: Set<string>;
  // Where the company came from to where it was before the last command.
  came?: string;
  // The rooms behind the company on its way here, the nearest last, none of them twice: come again to one of them, it
  // has gone back to it, and what lay behind it then lies behind it now (OR-8550: the way back had been wherever the
  // company was last, so that followed twice, from a dead end and from the room before it, it led into the dead end
  // again, round and round).
  behind: string[];
  // How many of its commands brought news (something learnt, someone joined, a level), how many it has given where it
  // now stands, and each place it left having done nothing there, at that count and how many times: a place left so
  // twice, with no news since, has nothing to go back for (the page had led a company from the churchyard to the
  // corn-store and back for days; a candle bought between is no reason to go back).
  acts: number; stay: number; idle: Map<string, { at: number; times: number }>;
  // What it tried where and failed at, and how often the company had grown when it did (someone joined, a level): a
  // try failed is done until the company is more than it was (the sea-gate's windlass, too stiff for a mage alone, had
  // dropped from the four for good though Gesk had been hired to put his back to it: cold play 5's 10, CL-33).
  failed: Map<string, Map<string, number>>; grown: number;
  // And how that try stands: how many times running, and what it turned on then (Tries). rested: the nights it has
  // slept and the days turned; till: when its last command was done.
  tries: Map<string, Map<string, Try>>; rested: number; till: number;
  // And how many times each command came off where it was given (see undone).
  cameOff: Map<string, Map<string, number>>;
  // The words it saw as it came somewhere, and how many times each line (a return's lines: OR-5444).
  arrived: Set<string>; recalled: Map<string, number>;
  // The day it last came somewhere, and how many times that day it saw each line so, by its id and by its words
  // (OR-11250).
  today: { day: number; lines: Map<string, number> };
  // How many commands there had been when it last spoke with each, that one among them; and what each has said of their
  // own (Greets …), by its words and whose they are (Anew).
  lately: Map<string, number>; heard: Set<string>;
  // What it learned as it came where it now stands: what whoever is there said to it on coming in (OR-12177).
  met: string[];
  // Whether where it now stands was new to it as it came.
  fresh?: boolean;
}
// The memory last made of a log, for as long as its last command and what is declared are what they were, all that it
// reads: a page asks where each trader and each thing of an aim was last seen, and had put the last command together
// again for every one.
interface Made { module: Module; last?: CampaignEvent; is: CompanyRecall }
export class CompanyRecall {
  private static readonly logs = new WeakMap<readonly CampaignEvent[], { r: Read; now?: Made }>();
  private constructor(private readonly r: Read, private readonly lastly: { talked: Set<string>; asked?: string;
    done: Set<string>; from?: string; came?: string; behind?: string; left?: string; acted?: boolean; grown: number;
    failed?: boolean; met?: string[]; heard: Set<string>; went: Map<string, string | undefined>;
    rested: number; tried?: Try }) {}
  get met(): readonly string[] { return this.lastly.met ?? this.r.met; }
  private static learned(delta: WorldDelta): string[] { return Delta.facts(delta, 'knows').map(args => args[1]!); }
  // In an enclosed place (indoors, under the ground, in a building or a site: one rule with the compass, see
  // Itineraries.enclosed), the way the company came, open to it, for the page to keep in sight beside Go… (PR-08: five
  // cold players in three rounds could not find the way back or up, and walked out step by step through Go…; inside a
  // building there had been none, the site's rule apart from the compass's).
  // Come in again to where its way began, with nothing behind it there, the way back is the way out it came in by;
  // never a room it only looked into from there.
  back(screen: Screen, enclosed: (place: string) => boolean): { back?: string } {
    const { behind, came: last } = this.lastly, came = behind ?? (last && !enclosed(last) ? last : undefined);
    const exit = came ? screen.exits.find(e => e.destination.id === came && !e.blocked) : undefined;
    return exit ? { back: exit.id } : {};
  }
  static of(campaign: CampaignView): CompanyRecall {
    const actor = campaign.playerActor ?? 'party', log = campaign.history;
    // With nothing done, it is how the world begins, made once for each reading of the campaign and never read on from:
    // a page asks for it of each trader and each thing of an aim, and each asking of a first page had gone through
    // every first fact of the world (OR-7850).
    if (!log.length) {
      return CampaignReading.derived(campaign, 'company begun', [actor],
        () => this.made(campaign, this.begun(campaign, actor), undefined));
    }
    let kept = this.logs.get(log), r = kept?.r;
    if (!r || r.actor !== actor || log.length - 1 < r.read || (r.read > 0 && log[r.read - 1] !== r.last)) {
      r = this.begun(campaign, actor); this.logs.set(log, kept = { r });
    }
    this.joined(r, Beginnings.into(r.at, campaign.module));
    for (; r.read < log.length - 1; r.read++) { this.take(campaign, r, log[r.read]!); }
    r.last = log[r.read - 1];
    const last = log.at(-1), { module } = campaign;
    if (kept!.now?.module !== module || kept!.now.last !== last) {
      kept!.now = { module, ...last ? { last } : {}, is: this.made(campaign, r, last) };
    }
    return kept!.now.is;
  }
  // What it remembers before anything is done: where each thing begins, and whom and what it begins beside.
  private static begun(campaign: CampaignView, actor: string): Read {
    const r: Read = { actor, read: 0, at: new Map(), visited: new Set(), seen: new Set(), texts: new Set(),
      talked: new Set(), asked: new Set(), done: new Map(), spoke: new Map(), saw: new Map(), left: new Map(),
      absent: new Set(), sighted: new Set(), lit: false, seenIn: new Set(), behind: [], acts: 0, stay: 0,
      idle: new Map(), failed: new Map(), grown: 0, tries: new Map(), rested: 0, till: 0, cameOff: new Map(),
      arrived: new Set(), recalled: new Map(), today: { day: 0, lines: new Map() },
      lately: new Map(), heard: new Set(), met: [] };
    Beginnings.into(r.at, campaign.module);
    if (r.at.has(actor)) { r.visited.add(r.at.get(actor)!); this.met(r, r.at.get(actor)!); this.sight(campaign, r); }
    return r;
  }
  private static made(campaign: CampaignView, r: Read, last: CampaignEvent | undefined): CompanyRecall {
    const { actor } = r, talked = new Set<string>(), done = new Set<string>(), from = r.at.get(actor);
    if (last) {
      const whom = this.whom(campaign, last);
      if (whom) { talked.add(whom); }
      done.add(last.action);
    }
    const moved = !!last && !!from && Delta.has(campaign.changed(last), '-', 'at', [actor, from]);
    const gone = new Map<string, string>();
    if (moved) { VisitedPlaces.moves(campaign.changed(last), gone); }
    const to = gone.get(actor);
    const behind = (from && to ? CompanyRecall.gone(r.behind, from, to) : r.behind).at(-1);
    const came = moved ? from : r.came, left = moved && !r.stay ? from : undefined;
    const went = last && from && !moved ? this.went(r, campaign.changed(last), from)
      : new Map<string, string | undefined>((to ? this.missing(r, to, gone) : []).map(id => [id, undefined]));
    const asked = last && this.asking(campaign, last);
    const grown = r.grown + (last && this.grew(campaign.changed(last)) ? 1 : 0);
    const rests = last ? Tries.rests(campaign.changed(last), r.till, last) : 0;
    const tried = last?.result === 'failure' && from && !this.eased(campaign, last)
      ? Tries.failed(r.tries.get(from)?.get(last.action), last, r, rests) : undefined;
    return new CompanyRecall(r, { talked, ...asked ? { asked } : {}, done, went, rested: r.rested + rests,
      ...tried ? { tried } : {}, heard: new Set(last ? this.own(last) : []),
      ...from ? { from } : {}, ...came ? { came } : {},
      ...behind ? { behind } : {}, ...left ? { left } : {},
      ...moved ? { met: this.learned(campaign.changed(last)) } : {},
      acted: !!last && !moved && CompanyRecall.news(campaign.changed(last)), grown,
      ...last?.result === 'failure' ? { failed: true } : {} });
  }
  // One command: what it was done to, where, and what it showed; and where it left the company.
  private static take(campaign: CampaignView, r: Read, event: CampaignEvent) {
    const here = r.at.get(r.actor), whom = this.whom(campaign, event), delta = campaign.changed(event);
    if (whom) { r.talked.add(whom); r.lately.set(whom, r.read + 1); }
    const asked = this.asking(campaign, event);
    if (asked) { r.asked.add(asked); }
    for (const own of this.own(event)) { r.heard.add(own); }
    if (whom && here) { r.spoke.set(whom, here); r.saw.set(whom, here); }
    const rests = Tries.rests(delta, r.till, event);
    if (here && event.result === 'failure') {
      r.failed.set(here, (r.failed.get(here) ?? new Map()).set(event.action, r.grown));
      const tries = r.tries.get(here) ?? new Map<string, Try>();
      if (this.eased(campaign, event)) { tries.delete(event.action); }
      else { r.tries.set(here, tries.set(event.action, Tries.failed(tries.get(event.action), event, r, rests))); }
    } else if (here) {
      r.done.set(here, (r.done.get(here) ?? new Set()).add(event.action));
      const off = r.cameOff.get(here) ?? new Map<string, number>();
      r.cameOff.set(here, off.set(event.action, (off.get(event.action) ?? 0) + 1));
    }
    if (CompanyRecall.grew(delta)) { r.grown++; }
    r.rested += rests; r.till = event.elapsed;
    for (const p of event.perceptions ?? []) { r.seen.add(p.id); r.texts.add(p.text); }
    VisitedPlaces.moves(delta, r.at);
    const there = r.at.get(r.actor);
    if (there && there !== here) { r.fresh = !r.visited.has(there); }
    if (there) { r.visited.add(there); }
    if (there && there !== here) {
      r.met = this.learned(delta);
      this.met(r, there);
      const day = FictionalTime.day(event.elapsed);
      if (r.today.day !== day) { r.today = { day, lines: new Map() }; }
      for (const p of event.perceptions ?? []) {
        for (const key of [p.id, p.text]) { r.today.lines.set(key, (r.today.lines.get(key) ?? 0) + 1); }
        r.arrived.add(CompanyRecall.come(there, p.text));
        r.recalled.set(p.id, (r.recalled.get(p.id) ?? 0) + 1);
      }
    } else if (there) {
      this.arrived(r, delta, there);
      for (const [id, to] of this.went(r, delta, there)) { if (to) { r.saw.set(id, to); } else { this.lose(r, id); } }
    }
    this.sight(campaign, r, delta);
    this.looked(campaign, r, delta);
    if (here && there && there !== here) {
      if (!r.stay) { r.idle.set(here, { at: r.acts, times: CompanyRecall.times(r, here) + 1 }); }
      r.stay = 0;
    } else {
      // A wait is no stay: done nothing there, it leaves a place as idle as it found it (OR-9575: the pause on arrival
      // after each journey had kept Garret's store and the fallen stones from ever going idle, and the two aims held
      // led to each other's places five times running on s7).
      if (!/^wait\(/.test(event.action)) { r.stay++; }
      if (CompanyRecall.news(delta)) { r.acts++; }
    }
    if (here && there && there !== here) { r.came = here; r.behind = CompanyRecall.gone(r.behind, here, there); }
  }
  // The rooms behind it, gone from one to another.
  private static gone(behind: string[], here: string, to: string): string[] {
    const at = behind.indexOf(to);
    return at < 0 ? [...behind, here] : behind.slice(0, at);
  }
  // Come to a place: everyone and everything in it seen there.
  private static met(r: Read, place: string) {
    for (const id of this.missing(r, place)) { this.lose(r, id); }
    for (const [id, at] of r.at) { if (at === place && id !== r.actor) { r.saw.set(id, place); } }
  }
  private static lose(r: Read, id: string) {
    const at = r.saw.get(id);
    if (at) { r.left.set(id, at); r.saw.delete(id); }
  }
  // Whoever begins where the company stands, in what has been taken up since it came there: seen there.
  private static joined(r: Read, begun: readonly string[]) {
    const here = r.at.get(r.actor);
    for (const id of begun) { if (here && id !== r.actor && r.at.get(id) === here) { r.saw.set(id, here); } }
  }
  // Those beside the company where there is light to see them by: no unlit place, or a light with it (capable).
  private static sight(campaign: CampaignView, r: Read, delta?: WorldDelta) {
    const there = r.at.get(r.actor);
    if (delta && Delta.has(delta, '+', 'capable', [r.actor, 'light'])) { r.lit = true; }
    if (there && (r.lit || !Presence.unlit(campaign, there))) {
      r.seenIn.add(there);
      for (const [id, at] of r.saw) { if (at === there) { r.sighted.add(id); } }
    }
    if (delta && Delta.has(delta, '-', 'capable', [r.actor, 'light'])) { r.lit = false; }
  }
  // Somebody it was told is to be found where it stands is there, or is not: told so again, it may look there again.
  private static looked(campaign: CampaignView, r: Read, delta: WorldDelta) {
    const here = r.at.get(r.actor), learnt = this.learned(delta);
    for (const { fact, who, place } of Knowing.tells(campaign)) {
      if (learnt.includes(fact)) { r.absent.delete(CompanyRecall.come(place, who)); }
      if (place === here && r.at.get(who) !== here) { r.absent.add(CompanyRecall.come(place, who)); }
    }
  }
  // Those last seen in the place it comes to who are elsewhere now: it sees that they are gone, and knows no more where
  // they are. The gold had led a warrior on from where Garret was last seen into the rooms beyond, and from each of
  // them back to where he was last seen (gold-rounds-c, the warrior from the oubliette). moved: where the last command
  // took anyone, not yet read into the record.
  private static missing(r: Read, place: string, moved?: ReadonlyMap<string, string>): string[] {
    return [...r.saw].filter(([id, at]) => at === place
      && ![undefined, place].includes(moved?.get(id) ?? r.at.get(id))).map(([id]) => id);
  }
  // Staying in a place: those come to it while the company stood there seen there.
  private static arrived(r: Read, delta: WorldDelta, place: string) {
    for (const [who, where, ...more] of Delta.facts(delta, 'at')) {
      if (where === place && !more.length && who !== r.actor) { r.saw.set(who!, place); }
    }
  }
  // Staying in a place: those gone from it while the company stood there seen to go, to a place the company has been
  // to (Bran let out of the customs-house goes back to his drove at the pens); elsewhere, only known to be gone (none,
  // as undefined). Something taken up, gone to no place, is not gone. The gold had held the company at the
  // customs-house, where it had last seen Bran, long after he had walked out of it (OR-971).
  private static went(r: Read, delta: WorldDelta, place: string): Map<string, string | undefined> {
    const out = new Map<string, string | undefined>(), to = new Map<string, string>();
    for (const [who, where, ...more] of Delta.facts(delta, 'at')) {
      if (where && !more.length) { to.set(who!, where); }
    }
    for (const [id, from, ...more] of Delta.facts(delta, 'at', '-')) {
      const dest = id && from === place && !more.length && id !== r.actor ? to.get(id) : undefined;
      if (dest && dest !== place) { out.set(id!, r.visited.has(dest) ? dest : undefined); }
    }
    return out;
  }
  // Whom a command said a word to past their greeting: whom it spoke with, but for a talk opened.
  private static asking(campaign: CampaignView, event: CampaignEvent): string | undefined {
    return campaign.operator(event.action)?.schema === 'talk_to' ? undefined : this.whom(campaign, event);
  }
  // Whom a command spoke with: talking to them, asking them something, or one of the things written to be asked them.
  static whom(campaign: CampaignView, event: CampaignEvent): string | undefined {
    if (event.speaker) { return event.speaker; }
    const op = campaign.operator(event.action), b = op?.bindings ?? {};
    return op?.schema === 'talk_to' ? b.person : op?.schema === 'ask' ? b.informant : undefined;
  }
  // Whether a command made the company more than it was: someone come along, a level gained.
  private static grew(delta: WorldDelta): boolean {
    return delta.changes.some(c => c.name === 'level'
      || (c.sign === '+' && ['memberOf', 'travelsWith'].includes(c.name)));
  }
  // Whether a try failed and its failure eased its own check: what it must beat fell (the oubliette's grate, "looser
  // than it was", two easier at each pull that fails). The next try is a fresh one, at a check the world has changed:
  // never a try done twice with nothing changed (OR-8094: owner10's commoner, the grate pulled twice at a likely chance
  // and failed, had been told nothing in the pit bore on the aim, the wrench out of the four).
  static eased(campaign: CampaignView, event: CampaignEvent): boolean {
    if (event.result !== 'failure') { return false; }
    const act = campaign.module.actions.find(a => a.id === event.action.split('(')[0]);
    const dc = act?.resolve?.name === 'check' ? act.resolve.args[2] : undefined;
    const [before, after] = dc ? (['-', '+'] as const).map(sign => Delta.named(campaign.changed(event), 'toBeat', sign)
      .find(c => c.args.join(', ') === dc)?.value) : [];
    return before !== undefined && after !== undefined && after < before;
  }
  // Whether a command brought the company news: something it knows now, someone with it, a level gained.
  private static news(delta: WorldDelta): boolean {
    return delta.changes.some(c => c.name === 'level'
      || (c.sign === '+' && ['knows', 'memberOf'].includes(c.name)));
  }
  // Whether the company has left this place twice having done nothing there, with no news since: once is passing
  // through, or not yet getting to what is there (the ruts at the bridge, still to be looked at).
  idle(place: string): boolean {
    const times = CompanyRecall.times(this.r, place) + (this.lastly.left === place ? 1 : 0);
    return !this.lastly.acted && times >= 2;
  }
  private static times(r: Read, place: string): number {
    const was = r.idle.get(place);
    return was && was.at === r.acts ? was.times : 0;
  }
  // Whether the company had been here before the last command.
  been(place: string): boolean { return this.r.visited.has(place); }
  // Whether it has only stood there in the dark, and not gone back to no purpose: what is there is still to be seen,
  // by one with a light (SiteRest).
  dim(place: string): boolean {
    return this.been(place) && !this.r.seenIn.has(place) && CompanyRecall.times(this.r, place) < 2;
  }
  // Whether it had been here before it came: set upon as it came in, the fight is a command after the coming, and the
  // place is told once it is over, for the first time (the pipe gallery, a crocodile springing out of it, had been told
  // as a place come back to: its bronze warden told nowhere and to be pushed over by the first row; OR-12528).
  knew(place: string): boolean {
    return this.been(place) && !(this.r.fresh && this.r.at.get(this.r.actor) === place);
  }
  // What the company had perceived before the last command; or, that having brought it somewhere (moved), before it
  // came there, though it was set upon as it came in and fought since.
  static past(campaign: CampaignView, moved: boolean): NonNullable<CampaignEvent['perceptions']> {
    const log = campaign.history, at = [campaign.playerActor ?? 'party', Knowing.here(campaign) ?? ''];
    const came = moved ? log.findLastIndex(e => Delta.has(campaign.changed(e), '+', 'at', at)) : -1;
    return log.slice(0, came < 0 ? -1 : came).flatMap(e => e.perceptions ?? []);
  }
  // Where the company stood when the last command was given, and where it had come there from (or, the last command
  // having brought it here, where it came from).
  get from(): string | undefined { return this.lastly.from; }
  get came(): string | undefined { return this.lastly.came; }
  // Whether this was seen before the last command, by its id or by its words.
  saw(id: string): boolean { return this.r.seen.has(id); }
  // How many times a line was seen as the company came somewhere (which of its sentences a return recalls).
  seenOnArrival(id: string): number { return this.r.recalled.get(id) ?? 0; }
  // And how many times it has recalled it: every coming but the first there ever was.
  recalledSince(id: string): number { return Math.max(0, this.seenOnArrival(id) - 1); }
  // Whether it was told these words that day before it came where it is, there or elsewhere.
  toldToday(text: string, elapsed: number): boolean { return this.today(text, elapsed) > 0; }
  private today(key: string, elapsed: number): number {
    const { day, lines } = this.r.today;
    return day === FictionalTime.day(elapsed) ? lines.get(key) ?? 0 : 0;
  }
  // Whether words were seen as the company came to this place (said on a return, they are not said again on the next:
  // OR-5444). By the place: a way's own line, told at its one end, is news at its other (OR-10864: the wall broken from
  // the stair's foot, the room above it had said nothing of the way now open).
  cameTo(place: string, text: string): boolean { return this.r.arrived.has(CompanyRecall.come(place, text)); }
  private static come(place: string, text: string): string { return `${place}|${text}`; }
  // Whether words were seen before the last command, anywhere.
  told(text: string): boolean { return this.r.texts.has(text); }
  // Those the company last spoke with at a place, before the last command.
  spokeAt(place: string): string[] { return [...this.r.spoke].filter(([, at]) => at === place).map(([who]) => who); }
  // Where the company last saw someone or something, before the last command: in the place it last stood in with
  // them. Never where they are now unseen (OR-880: the gold had led to where a person truly stood, moved since).
  sawAt(id: string): string | undefined {
    return this.lastly.went.has(id) ? this.lastly.went.get(id) : this.r.saw.get(id);
  }
  // Where it last saw somebody it has since seen to be gone from there, who is known to be nowhere else.
  lastAt(id: string): string | undefined {
    return this.sawAt(id) ? undefined : this.lastly.went.has(id) ? this.r.saw.get(id) : this.r.left.get(id);
  }
  // Where the company knows what an aim names to be: a place is where it is; someone or something, here where it is
  // seen now, else where the company last saw it (sawAt), or was told they are (Knowing.toldAt). Else nowhere: the
  // aim's other words (the town it names, who is to be asked) lead instead, never the world's truth (OR-880).
  static whereabouts(campaign: CampaignView, screen: Standing, id: string): string | undefined {
    if (EntityIndex.of(campaign.module.entities).byId.get(id)?.space) { return id; }
    if ([...screen.people, ...screen.things].some(t => t.id === id)) { return screen.place.id; }
    return CompanyRecall.of(campaign).sawAt(id) ?? Knowing.toldAt(campaign, id) ?? this.home(campaign, id);
  }
  // Never seen in this life, the company's own family where they keep: a son knows the inn his mother cooks at before
  // he sets out (the kin opening's way home to tell her had been lost with OR-880, test/honest-start; OR-951).
  // And whoever keeps a house of trade, a bed let or wares sold in it, there, by their sign, once the company knows a
  // way to its door: never met, or met and seen since to be out. In a village with "To Finnan's house" a row of its
  // green, a company was told that nobody had said where Finnan was (OR-13417).
  private static home(campaign: CampaignView, id: string): string | undefined {
    if (CompanySenses.family(campaign, id)) { return CompanySenses.kept(campaign.module, id); }
    const house = CompanySenses.house(campaign, id);
    return house && this.doorSeen(campaign, house) ? house : undefined;
  }
  // The same without a screen, for the gold's parts that read an aim apart from any one place drawn (AimLeading,
  // Threshold, Outmatched and the rest: OR-881): someone or something standing where the company stands now is seen
  // there (as coming to a place sees what is in it: see met), else where the company last saw them.
  static where(campaign: CampaignView, id: string): string | undefined {
    if (EntityIndex.of(campaign.module.entities).byId.get(id)?.space) { return id; }
    const actor = campaign.playerActor ?? 'party', at = CompanySenses.standing(campaign, [actor, id]);
    const here = [...at].find(([, who]) => who.includes(actor))?.[0];
    return here && at.get(here)!.includes(id) ? here
      : CompanyRecall.of(campaign).sawAt(id) ?? Knowing.toldAt(campaign, id) ?? this.home(campaign, id);
  }
  // Where what an aim is toward is to be come to: as its author says, else where the company knows it to be; or, never
  // seen nor told of, at the one place that the aim's own words say (said: "ask Finnan at Finnan's house about them",
  // of a debt whose life had not met him: it had been led off the green into the woods, and straight back).
  static toward(campaign: CampaignView, t?: { actionAt?: string; subject?: string }, said: readonly string[] = []):
    string | undefined {
    const at = t?.actionAt ?? (t?.subject ? this.where(campaign, t.subject) : undefined);
    return at ?? (t?.subject && said.length === 1 ? said[0] : undefined);
  }
  // The same, of somebody to be asked along: never where they were only said to be, once the company has stood there
  // and they were not (DR-510: the hands of a village keep hours, and one told of on a life's first page, on the green,
  // is in the fields from noon; the gold had led to the green for him from every place but the green).
  static found(campaign: CampaignView, id: string): string | undefined {
    const at = this.where(campaign, id), recall = this.of(campaign);
    if (!at || recall.r.absent.has(this.come(at, id))) { return undefined; }
    return at === Knowing.here(campaign) && !CompanySenses.standing(campaign, [id]).has(at) ? undefined : at;
  }
  // A trader, or a thing for sale, where the company knows it to be (where), or, never seen, at the shop it keeps in a
  // town the company has been in: a town's shops are known by their signs (the herb-shop a door off the green, as the
  // walks about a town are offered), never by whoever stands in them now (OR-881).
  static shop(campaign: CampaignView, id: string): string | undefined {
    const at = this.where(campaign, id), kept = at ? undefined : CompanySenses.kept(campaign.module, id);
    return at ?? (kept && this.townBeen(campaign, kept) ? kept : undefined);
  }
  // Whether the company has stood in a house, or knows a way into it (KnownWays): the keeper of an inn whose green it
  // had not stood on was known to be there, by no way it knew, and a debtor was led nowhere (test/honest-start).
  private static doorSeen(campaign: CampaignView, house: string): boolean {
    return Knowing.of(campaign).visited.has(house) || KnownWays.every(campaign).some(w => w.to === house);
  }
  // Whether the company has been in the town a place is in.
  private static townBeen(campaign: CampaignView, place: string): boolean {
    const byId = EntityIndex.of(campaign.module.entities).byId, town = this.town(byId, place);
    return !!town && [...Knowing.of(campaign).visited].some(p => this.town(byId, p) === town);
  }
  static town(byId: Map<string, Entity>, place: string): string | undefined {
    return Spatial.ancestry(byId, place).find(e => e.space?.kind === 'settlement')?.id;
  }
  // Each where the company knows it to be (see whereabouts), or itself where it knows nowhere.
  static placed(campaign: CampaignView, screen: Screen, ids: Iterable<string>): string[] {
    return [...ids].map(id => this.whereabouts(campaign, screen, id) ?? id);
  }
  read(text: string): boolean { return this.r.texts.has(text); }
  // Whether the company has been beside them with light to see them by, before the last command.
  sighted(id: string): boolean { return this.r.sighted.has(id); }
  // Whether the company has spoken with them, the last command included.
  talkedTo(id: string): boolean { return this.r.talked.has(id) || this.lastly.talked.has(id); }
  // Whether it has opened a talk with them and said nothing in it yet, the last command included.
  greeted(id: string): boolean { return this.talkedTo(id) && !this.r.asked.has(id) && this.lastly.asked !== id; }
  // How many commands there had been when it last spoke with them, that one among them, the last command included.
  talkedAt(id: string): number | undefined {
    return this.lastly.talked.has(id) ? this.r.read + 1 : this.r.lately.get(id);
  }
  // Whether they have said these words of their own to it, the last command included (Telling's, `own:`).
  heard(words: string, who: string): boolean {
    const own = `own:${words}:${who}`;
    return this.r.heard.has(own) || this.lastly.heard.has(own);
  }
  private static own(event: CampaignEvent): string[] {
    return (event.voiced ?? []).filter(v => v.kind === 'greet' || v.kind === 'address').map(v => `${v.id}:${v.actor ?? ''}`);
  }
  // Whether it has done this here, the last command included.
  did(place: string, command: string): boolean {
    const done = [...this.r.done.get(place) ?? [], ...this.lastly.from === place ? this.lastly.done : []];
    const failed = [...this.r.failed.get(place) ?? []].flatMap(([d, at]) => at === this.lastly.grown ? [d] : []);
    return [...done, ...failed].some(d => CompanyRecall.same(command, d));
  }
  // Whether it was only tried here, the last command included, and never came off: done, but a fresh try at the aim's
  // step is still its step (OR-241: failed at the sea-gate's windlass, "or a fresh try", it had gone from the four).
  // One fresh try, as things stand: tried twice and not come off, it is spent until something it turned on has changed
  // (Tries). chance: its chance now, where the caller can reckon it (TriedAgain).
  missed(place: string, command: string, chance?: () => number | undefined): boolean {
    if (!this.failing(place, command)) { return false; }
    const tried = this.trying(place, command);
    return !tried || Tries.open(tried, this.lastly, chance?.());
  }
  // Whether it was tried here and has never come off, the last command included.
  failing(place: string, command: string): boolean {
    const last = this.lastly.from === place && !this.lastly.failed ? this.lastly.done : [];
    return this.did(place, command)
      && ![...this.r.done.get(place) ?? [], ...last].some(d => CompanyRecall.same(command, d));
  }
  // How a try that failed here stands: none where its failure eased it, which makes the next a fresh one.
  private trying(place: string, command: string): Try | undefined {
    const { from, failed, done, tried } = this.lastly;
    if (failed && from === place && [...done].some(d => CompanyRecall.same(command, d))) { return tried; }
    return [...this.r.tries.get(place) ?? []].findLast(([act]) => CompanyRecall.same(command, act))?.[1];
  }
  // Whether it came off here once, and once only, before the last command: what it brought about and the world has
  // undone since is done again by it (the three cut down from the rail at Wrayford, taken with them, and put back on it
  // by morning: the act had counted as done, and the page had led off the leads and back to them, round and round).
  // Once more, not for as long as something undoes it.
  undone(place: string, command: string): boolean {
    return [...this.r.cameOff.get(place) ?? []].filter(([done]) => CompanyRecall.same(command, done))
      .reduce((n, [, t]) => n + t, 0) === 1;
  }
  // Whether a command as the page offers it is one done: the same, or the same act with the page's arguments among the
  // engine's, in order (the page leaves out those its label does not show, the company first): "work_keep(innkeeper)"
  // is "work_keep(party,innkeeper)". Without it nothing offered in that form had ever counted as done. So with a
  // question offered by its name alone ("h__father", done as "h__father(party,h__kitchen)"): asked and answered, "Ask
  // Wat about Father" had been what Wat was led for still (the household's kitchen, 15 November: TB-04).
  static same(offered: string, done: string): boolean {
    if (offered === done) { return true; }
    const [a, b] = [/[()]/.test(offered) ? offered : `${offered}()`, done].map(c => /^([^(]+)\((.*)\)$/.exec(c));
    if (!a || !b || a[1] !== b[1]) { return false; }
    const want = a[2] ? a[2].split(',') : [], have = b[2]!.split(',');
    // Its words name who is slipped past before the way, the engine the way before them (OR-11176).
    if (a[1] === 'slip_past') { return want.every(x => have.includes(x)); }
    let at = 0;
    for (const x of want) { at = have.indexOf(x, at); if (at < 0) { return false; } at++; }
    return true;
  }
}
