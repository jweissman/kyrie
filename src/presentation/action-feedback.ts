import { FeedbackResources } from './feedback-resources';
import { LineMoments, type SightPart } from './line-moments'; import { FeedbackSights } from './feedback-sights';
import { CharacterFacts } from '../rules/character-facts';
import { Narration, type Tidied } from './narration'; import { FightFates } from './fight-fates'; import { YieldTold } from './yield-told';
import { Conditions } from '../ports/conditions';
import { Undertakings } from './undertakings';
import { Sentences } from './sentences';
import type { CampaignView } from '../campaign-view'; import { ToldWitness, type CampaignEvent } from '../record';
import { PlayerView, type PlayerSnapshot } from './player-view';
import { CombatPresenter } from './combat-presenter';
import { Fought } from './fought'; import { LightWaning } from './light-waning'; import { Presence } from './presence';
import { Outmatched } from './outmatched';
import { Stories } from './stories';
import { FictionalTime } from '../time';
import { EntityIndex, LineIndex, type Operator, type Predicate, ObservationText, Delta } from 'kyr-lang';
import { Itineraries } from './itinerary';
import { Telling } from '../narrative/telling'; import { Days } from '../narrative/days'; import { Answers } from '../narrative/answers';
import { RuleWords } from '../narrative/rule-words'; import { Spoken, type Greeted } from './spoken'; import { AimMet } from './aim-met'; import { LitPlace } from './lit-place'; import { ToldConsequences } from './told-consequences';
type Observed = NonNullable<CampaignView['module']['observations']>[number];

// A line of what happened, made from its event: what it is (a roll, a level, something seen through:
// LineMoments.moment), what it gained (Narration.gain), and whether it tells a roll made outside a fight (a check:
// what was rolled, against what); carried on as it is told, never read back from its words nor joined to them by
// its words (OR-5201, OR-5203).
// item: of a thing taken (a gain's), its entity, so that the telling can fold several into one (ToldConsequences).
// Told: a line of a fight's own telling, as a client gives it (CombatTelling's Telling), and whether it turned it.
// Taught: what an act taught as it was seen; credit, whose knowledge made it out (FeedbackSights.credit).
// parted: of a line of the fight's own telling told with the harm it did apart from the blow, what the flow says and
// what the log keeps (CombatTelling: Typed's parted).
// witnessed keeps the chronicle's original words beside the labelled feedback shown in isolation.
// source: the event of the record it was made from, by its identity (ToldWitness), for what the line tells.
export type FeedbackLine = Tidied & { rolled?: true; witnessed?: string; source?: string };
type Told = { text: string; turning?: true; parted?: { told: string; logged: string } };
type Taught = { id: string; text: string; credit?: true };
// How a fight's lines are made: who is named how, whether it is a fight, and, of a command of several fights, which of
// them each end and gain is of (OR-8701, OR-10309).
// used: of each event a thing's use brought about (an act whose source is a thing: a torch lit), the thing.
type At = { names: Parameters<typeof CombatPresenter.format>[1]; fight: boolean;
  bouts: ReadonlyMap<CampaignEvent['combat'][number], number>;
  used?: ReadonlyMap<CampaignEvent['combat'][number], string>; passed?: ReturnType<typeof LineMoments.passed>;
  rehearsed?: true };
// A count the act moved (coin, rations): what it is called, what there was and what there is (OR-5201: kept by its
// fields where it is made, never written as words and read back).
export interface Tally { name: string; from: number; to: number }
export interface ActionFeedback {
  // A plain arrival is already told by the destination. An authored result can begin the same way.
  attempt: string; result: string; fallback?: 'arrival' | 'wait';
  // immediate keeps each line with what it was when made.
  resources: Tally[]; time: string; immediate: FeedbackLine[]; discoveries: string[];
  observations: string[]; available: string[]; unavailable: string[]; events: NonNullable<CampaignEvent['perceptions']>;
  // Of the observations, each one's part of a view from up high, where it is one (its observation's ObservationView,
  // or whose knowledge made it out), in step with them; given only where one is (OR-5204).
  viewed?: (SightPart | null)[];
  // Of the discoveries, each one's fact, in step with them (Spoken.kept keeps a talk's by the facts its topic teaches).
  learned?: string[];
  fromFacts?: { ids: string[]; warning?: string };
  // Of the events, what came with the purse changing (RuleWords.paying): told as a change, never held for room.
  paid?: string[];
  // Whether the result is how a fight ended, which is told after its blows; and who of the company it left down, said
  // in it (LineMoments: down).
  // fates: what became of each of the company in it (FightFates.left): told, with its end; after, on the page after.
  ended?: boolean; downed?: string[]; fates?: { told?: string; after?: string };
  // Of a command of several fights (OR-8700), which the result ends: the last, its end's place among the command's
  // ends (Typed: bout), so that it is said once with that fight's own end and not taken for another's (OR-8701).
  bout?: number;
  // Of the immediate, what lasting conditions ran out while it was done (a torch guttering out in the middle of a
  // search): told as what happened, not as a blow of a fight it fell beside (round 7: "the torch died silently").
  lapsed?: string[];
  // What the legs of a journey before its last brought, one line each, told before where it came (see Travel.way).
  way?: NonNullable<CampaignEvent['way']>;
  // Of a word said as its talk opened, what the opening told (Spoken.greeted).
  greeted?: Greeted;
  // Aims taken up or come to by it: reading the makers' marks made the brothers' errand "You have copied the old
  // writing at Riwustagn. Ruven at Faennsīe should see it.", and only the notes said so (play 7).
  aims?: string[];
  // Aims that arose and were not taken up: neither the company's own nor now followed (see Noted: OR-248).
  offered?: string[];
  // The same, each by its id, in their order: what a note of one is known by (AR-05), never its words.
  offeredIds?: string[];
  // Aims that take up one just gone, told as it stands now: a quarrel heard from its other side (play 9 was told "A new
  // aim" of the brood's when only what Odile said had been added to it).
  amended?: string[];
  // The same aims, each by its id with its words: what the page follows and counts by (the owner, 11 November: an
  // undertaking known by the game's state, never by its sentence).
  // begins: the title of the story it begins, where no aim of that story was held before (see Stories).
  taken?: { id: string; text: string; now?: true; begins?: string }[];
  // Places something learned leads to that nothing said where they are, now somewhere to set out for.
  leads?: string[];
  // What the company was told and has now seen for itself (come to the place, or the thing in its hands), and who told
  // it: following the innkeeper's word to the mound, it is borne out where it is come to (Friday's surprise).
  borne?: { text: string; from?: string }[];
  // The ids of the choices it opened, where the company stayed: what it has made possible (see DecisionFrame).
  opened?: string[];
  // The aim followed, by its id, seen through by it with nothing to follow on into (see Succession, PL-06); and shown,
  // the words of what the place showed before it (PlayerSnapshot.observations): what a life's first page showed is
  // not told again where the first act teaches by it (TaughtSigns).
  closed?: string; shown?: string[];
  // The aim followed, met by it (AimMet): on, the aim followed now in its place, in its words.
  met?: { on?: string };
  // The aim followed, gone without being met (its story gone on to the next), and the one followed in its place.
  turned?: { on: string };
  // What a word with somebody gave it to do, not followed (AimMet.given), each in its words.
  given?: string[];
  // The aim followed, past doing: what it stood on has gone (AimsConcluded).
  past?: string;
  // The aim followed, put off by one that comes before it (AimsConcluded).
  waits?: string;
  // The aim followed, over by nothing the record can name, with none followed in its place (AimMet).
  over?: string;
  // Light brought by it to where the company stood in the dark (LitPlace).
  lit?: true;
}
export class ActionFeedbackView {
  // An aim is new when it was not one before: the same aim told again with its count gone up (graves opened, five,
  // six, seven) is not "A new aim" (the cold evaluation); one that takes up an aim just gone, opening as it did, is
  // that aim as it stands now.
  // One that arose is taken where it is the company's own errand or is now followed (the next part of the one
  // followed); any other is offered, to be taken up by the player's choice (OR-248), and is not among those taken.
  static aims(before: PlayerSnapshot, after: PlayerSnapshot, own: ReadonlySet<string> = new Set()): {
    aims: string[]; offered: string[]; offeredIds: string[]; amended: string[];
    taken: { id: string; text: string; now?: true }[]; arisen: { id: string }[] } {
    const had = before.objectives ?? [], now = after.objectives ?? [];
    const gone = new Set(had.filter(b => !now.some(o => o.id === b.id)).map(b => this.opening(b.text)));
    const fresh = now.filter(o => !had.some(b => b.id === o.id));
    const arisen = fresh.filter(o => !gone.has(this.opening(o.text)));
    const taken = arisen.filter(o => own.has(o.id) || o.id === after.followed);
    const aims = taken.map(o => this.told(o));
    const untaken = arisen.filter(o => !taken.includes(o)), offered = untaken.map(o => this.told(o).text);
    const amended = [...fresh.filter(o => gone.has(this.opening(o.text))), ...this.resumed(before, after)]
      .map(o => this.told(o));
    return { aims: aims.map(a => a.text), offered, offeredIds: untaken.map(o => o.id),
      amended: amended.map(a => a.text),
      taken: [...aims, ...amended.map(a => ({ ...a, now: true as const }))], arisen };
  }
  // The company's own errands, by id (see Undertakings.errand): what arises of them is taken, not offered. And, where
  // the act answered a lead (its knowing let go by asking the one it named: the reeve asked about the sea-gate the
  // well-post's notice told of), every aim that arose of it: that was asked for (HP-01: seen, a story is a lead with
  // who to ask; asked, it begins). Gek, asked what the old workings are worth, answered no lead (OR-248).
  static errands(campaign: CampaignView, before?: PlayerSnapshot, after?: PlayerSnapshot): Set<string> {
    const own = (campaign.module.objectives ?? []).filter(o => Undertakings.errand(campaign, o)).map(o => o.id);
    return new Set([...own, ...before && after && this.answered(campaign, before, after)
      ? (after.objectives ?? []).map(o => o.id) : []]);
  }
  // Whether an act let go of a lead the company knew (Undertakings.leads): it asked the one the lead names.
  private static answered(campaign: CampaignView, before: PlayerSnapshot, after: PlayerSnapshot): boolean {
    const w = campaign.world;
    if (!w.relates('askedOf')) { return false; }
    const leads = new Set(w.related('askedOf').map(r => r.args[0]!)), now = new Set(after.knowledge.map(k => k.id));
    return before.knowledge.some(k => leads.has(k.id) && !now.has(k.id));
  }
  // A story begun by it: an aim taken up of a story none of whose aims was held before, told as the story's beginning
  // (the owner, 18 November, OR-74: onboarding to an adventure proper made plain, not a seventh aim among six).
  static begun(campaign: CampaignView, before: PlayerSnapshot, taken: { id: string; text: string; now?: true }[]) {
    const had = new Set((before.objectives ?? []).map(o => Stories.of(campaign, o.id)?.id));
    return taken.map(t => {
      const story = t.now ? undefined : Stories.of(campaign, t.id);
      return story && !had.has(story.id) ? { ...t, begins: story.title } : t;
    });
  }
  // The aim followed again when the one followed has ended: the company's own errand taken up once more, said as the
  // aim now (round 4's talker saw the aim followed go back to a dungeon on its own, with nothing to say so).
  private static resumed(before: PlayerSnapshot, after: PlayerSnapshot): { id: string; text: string }[] {
    const had = before.objectives ?? [], now = after.objectives ?? [];
    const was = before.followed;
    if (!was || was === after.followed || now.some(o => o.id === was)) { return []; }
    return now.filter(o => o.id === after.followed && had.some(b => b.id === o.id));
  }
  private static told(o: { id: string; text: string }): { id: string; text: string } {
    return { id: o.id, text: FictionalTime.prose(o.text) };
  }
  // An aim's first sentence, which says what it is about.
  static opening(text: string): string { return Sentences.first(text); }
  static readonly probes = ['look_closely', 'prod', 'pry', 'burn', 'push', 'listen', 'search'];
  // What a try that finds nothing says, in the words of the try (the cold playtest heard "Nothing comes of it." from
  // a speaking door, a mural and a casket alike, and stopped looking at things).
  static readonly nothing: Record<string, string> = { look_closely: 'Looked at closely, it is just as it seems.',
    listen: 'There is nothing to hear from it.', prod: 'Nothing gives, and nothing answers.',
    pry: 'The bar finds no purchase, and nothing gives.', push: 'It does not shift, either way.',
    // A search that finds nothing is told so by its own result (discovery.kyr), once: said here too, it had read
    // "Nothing is put away or hidden here. You have been over the whole of it, and nothing is hidden here." (cold play
    // 3, CL-18).
    burn: 'It does not take the flame.' };
  // Where something learned leads, when nothing said where it is: somewhere to set out for now, and how far (the lone
  // tower joined the journeys unsaid, after the opened graves: play 7, M17-42).
  private static leads(campaign: CampaignView, learned: { id: string; text: string; placed?: true }[],
    known: Set<string>): { leads?: string[] } {
    const world = campaign.world;
    if (!learned.length || !world.relates('leadsTo')) { return {}; }
    const said = learned.map(k => k.text).join(' ').toLowerCase(), told = world.related('leadsTo');
    // A sight from somewhere high says itself where the place lies and how far ("To the north, not far off: …").
    const placed = new Set(learned.filter(k => k.placed).map(k => k.id));
    const places = [...new Set(told.filter(r => learned.some(k => k.id === r.args[0]) && !placed.has(r.args[0]!))
      .map(r => r.args[1]!))].filter(place => !told.some(r => r.args[1] === place && known.has(r.args[0]!)));
    const leads = places.flatMap(place => {
      const name = ObservationText.label(world, place), plan = Itineraries.plan(campaign, place);
      if (!plan || said.includes(`way to ${name.toLowerCase()}`)) { return []; }
      const hours = Math.round(plan.minutes / 30) / 2, half = hours % 1 ? '½' : '', whole = Math.floor(hours);
      const far = hours < 1 ? 'under an hour off' : hours === 1 ? 'about an hour off' : `about ${whole}${half} hours off`;
      return [`${name.charAt(0).toUpperCase()}${name.slice(1)}: somewhere to set out for now, ${far}`];
    });
    return leads.length ? { leads } : {};
  }
  // What was heard and not yet seen before, and is borne out now: told once, when it is (a fact heard after its place
  // was already come to is borne out as it is learned, and is noted as learned, not as borne out).
  // Of several borne out by coming to one place (a site's name, and the way to it, both told by the innkeeper), the
  // first is said for it.
  private static borne(campaign: CampaignView, before: PlayerSnapshot, after: PlayerSnapshot):
    Pick<ActionFeedback, 'borne'> {
    const heard = new Set(before.knowledge.filter(k => k.source === 'heard' && !k.confirmed).map(k => k.id));
    const world = campaign.world, leads = world.relates('leadsTo') ? world.related('leadsTo') : [];
    const said = new Set<string>();
    const borne = after.knowledge.filter(k => k.confirmed && heard.has(k.id)).filter(k => {
      const to = leads.filter(r => r.args[0] === k.id).map(r => r.args[1]!);
      const fresh = !to.length || to.some(p => !said.has(p));
      to.forEach(p => said.add(p));
      return fresh;
    }).map(k => ({ text: k.text, ...k.from ? { from: k.from } : {} }));
    return borne.length ? { borne } : {};
  }
  // A recovery that removes a status the member never had is not news.
  private static lacked(before: PlayerSnapshot, target: string, status: string): boolean {
    const member = before.party.find(p => p.id === target);
    return !!member && !member.conditions.includes(status);
  }
  // Whether one of the company before the act is of it no longer: the carter gone home with his uncle's body had been
  // told as mending in the night beside the company he had left ("Hamo recovers 2 HP.").
  private static parted(before: PlayerSnapshot, id: string, now: At['names']): boolean {
    return before.party.some(p => p.id === id) && now.combatants.find(f => f.id === id)?.team !== 'fighters';
  }
  private static taught(campaign: CampaignView, event: CampaignEvent): Taught[] {
    // Whatever the command taught, a mark with no words included (the brother kneeling by the cart, seen once).
    const learned = new Set(Delta.facts(campaign.changed(event), 'knows').flatMap(a => a.length === 2 ? [a[1]!] : []));
    return (event.perceptions ?? []).filter(p => p.kind === 'observation').flatMap(p => {
      const o = this.observation(campaign, p.id);
      if (!o?.teaches || !learned.has(o.teaches)) { return []; }
      const credit = FeedbackSights.credit(campaign, o.when, s => CharacterFacts.given.skills()[s]);
      return [{ id: p.id, text: p.text }, ...credit ? [{ id: `${p.id}:credit`, text: credit, credit: true as const }] : []];
    });
  }
  // An observation by the id a perception of it has (its own, or `id@where`), the module's first of that id: found by
  // an index made once for the module's list, not by going through every observation of the world for every one
  // perceived (still-1201: the feedback's largest own time on a still turn).
  private static observation(campaign: CampaignView, perceived: string): Observed | undefined {
    const all = campaign.module.observations ?? [];
    let kept = this.observed.get(all);
    if (kept?.length !== all.length) {
      const by = new Map<string, Observed>();
      for (const o of all) { if (!by.has(o.id)) { by.set(o.id, o); } }
      kept = { length: all.length, by };
      this.observed.set(all, kept);
    }
    return kept.by.get(perceived.split('@')[0]!);
  }
  private static readonly observed = new WeakMap<readonly Observed[], { length: number; by: Map<string, Observed> }>();
  // What was seen and taught the company something says it: the cuts in the turf are told, and what they mean is
  // noted in the margin, not said before them as well (see PlayTranscript). Of those, a fact learned in the very words
  // that taught it (a sight from a tower, "To the north, not far off: …") is said once, as it was seen: not noted
  // again by the name it goes by once learned.
  private static shown(campaign: CampaignView, taught: { id: string; text: string }[]):
    Map<string, string | undefined> {
    const { byId } = EntityIndex.of(campaign.module.entities);
    return new Map(taught.flatMap(t => {
      const o = this.observation(campaign, t.id);
      const fact = o?.teaches ? byId.get(o.teaches) : undefined;
      return o && fact ? [[fact.id, fact.name === o.text ? t.text : undefined] as const] : [];
    }));
  }
  // Whether an observation shows because the company has come to know something it knows now: its condition holds
  // that the company knows it (not that it does not).
  private static follows(campaign: CampaignView, id: string, known: Set<string>): boolean {
    const o = this.observation(campaign, id);
    return !!o && this.knowing(o.when).some(f => known.has(f));
  }
  private static knowing(p: Predicate): string[] {
    if (p.kind === 'call') { return p.name === 'knows' ? [p.args[1]!] : []; }
    return p.kind === 'and' || p.kind === 'or' ? [...this.knowing(p.left), ...this.knowing(p.right)] : [];
  }
  // What came to be seen, in the order it was seen: the town below from the top of the tower, then what lies each way.
  // What shows only because of what was just learned is the short of what was just said ("Her coat is stiff with
  // ditch-mud"): the place shows it from now on, and it is not told again; nor is what was seen, by the name the
  // seeing taught (the doorway a ruin known for what it is).
  private static changed(campaign: CampaignView, event: CampaignEvent, { before, after, taught, known }: { before:
    PlayerSnapshot; after: PlayerSnapshot; taught: Taught[]; known: Set<string> }) {
    const fresh = after.observations.filter(o => !taught.some(t => t.text === o.text || t.id === o.id)
      && !before.observations.some(b => b.id === o.id && b.text === o.text) && !this.follows(campaign, o.id, known));
    return [...taught, ...fresh].map((o, i) => ({ o, i, at: this.seenAt(event, o.id) }))
      .sort((a, b) => a.at - b.at || a.i - b.i).map(x => x.o);
  }
  // Where among what was seen something was (a skill's credit with what it made out), or after it all.
  private static seenAt(event: CampaignEvent, id: string): number {
    const i = (event.perceptions ?? []).findIndex(p => p.id === id.replace(/:credit$/, ''));
    return i < 0 ? Number.MAX_SAFE_INTEGER : i;
  }
  // How long it took, and the time it is now, to the minute.
  private static time(before: PlayerSnapshot, after: { elapsed: number; minutes?: number }): string {
    const spent = (after.elapsed - before.elapsed) * FictionalTime.minutesPerTick + (after.minutes ?? 0)
      - (before.minutes ?? 0);
    return `${FictionalTime.duration(0, spent)} · ${FictionalTime.at(after.elapsed, after.minutes)}`;
  }
  // How a fight went, blow by blow; set upon after a fight of its own, that fight, then who came at the company ("The
  // bone hounds come at you."), then theirs.
  private static fights(event: CampaignEvent, before: PlayerSnapshot,
    names: Parameters<typeof CombatPresenter.format>[1]): FeedbackLine[] {
    // Set upon in the midst of something done with no fight of its own (a firebomb thrown through a crack), what came
    // of it is told before the fight, not lost (two cold players learned the brood was burned only from the reward).
    const split = event.prelude?.fought ?? 0, onset = event.prelude?.response;
    const at = { names, fight: event.combat.some(e => e.type === 'initiative'), bouts: LineMoments.bouts(event.combat),
      passed: LineMoments.passed(event), ...event.rehearsed ? { rehearsed: event.rehearsed } : {} };
    if (!event.prelude) { return this.blows(event.combat, before, at); }
    // And the roll of what was done, before what came of it: a warning-off failed into a fight told no roll (CL-10).
    const rolled = event.combat.slice(0, split).filter(e => e.type === 'check').map(e => this.line(e, at));
    // Each band met after another in the same command, after the fight before it (OR-8700).
    const onsets = [{ fought: split, told: onset ? [onset] : [] }, ...event.prelude.onsets ?? []];
    return [...this.blows(event.combat.slice(0, split), before, at), ...rolled, ...onsets.flatMap((o, i) => [
      ...o.told.map(text => ({ text })),
      ...this.blows(event.combat.slice(o.fought, onsets[i + 1]?.fought), before, at)])];
  }
  // A line of what happened made from its event (dice: whether a blow's are said), with what it is and gained; a roll
  // made outside a fight (a check; a save where the act was no fight) is marked as one.
  private static line(e: CampaignEvent['combat'][number], at: At, dice = true): FeedbackLine {
    const text = CombatPresenter.format(e, at.names, dice), { left, ...moment } = LineMoments.moment(e, at.names);
    // What a bout with straw or a glass's doubles did is nobody's loss: "It cost you 5 HP (5 left)", of one unhurt.
    return { text, ...ToldWitness.line(e), ...moment, ...left && !at.rehearsed ? { left } : {},
      ...Narration.gain(e, at.names), ...e.type === 'gain' && e.item ? { item: e.item } : {},
      ...at.bouts.has(e) ? { bout: at.bouts.get(e)! } : {},
      ...e.type === 'status' && at.used?.get(e) ? { used: at.used.get(e)! } : {},
      ...e.type === 'check' || (e.type === 'save' && !at.fight) ? { rolled: true as const } : {} };
  }
  private static blows(events: CampaignEvent['combat'], before: PlayerSnapshot, was: At): FeedbackLine[] {
    const at = { ...was, used: LineMoments.used(events) };
    // Without who moved first nor a blow's dice: a flight had been told "Initiative: the third wolf 14, … The third
    // wolf misses Wynn (rolled 5, needed 14)" (the laboratory's matrix: 33 arrivals past six sentences, all retreats).
    const told = YieldTold.once(events).filter(e => e.type !== 'action' && e.type !== 'initiative' && !was.passed?.has(e)
      && !('amount' in e && e.amount === 0 && e.type !== 'damage')
      && !(e.type === 'remove' && ActionFeedbackView.lacked(before, e.target, e.detail))
      && !(e.type === 'heal' && ActionFeedbackView.parted(before, e.target, was.names)));
    // Out of a fight only: in one, each turn's heat is told as the turn's.
    return events.some(e => e.type === 'initiative') ? told.map(e => this.line(e, at, false)) : this.laws(told, at);
  }
  // A place's law felt watch after watch (the Fire's heat, the Positive's mending) is told once for whoever felt it,
  // in all (a change in the telling, not the rules): an hour in the Fire had told "Ama takes 1 fire damage" six times
  // over. So are the things one of the company learns at once, at a level gained.
  private static laws(events: CampaignEvent['combat'], at: At): FeedbackLine[] {
    const lines: FeedbackLine[] = [], names = at.names;
    for (let i = 0; i < events.length; i++) {
      const e = events[i]!, run = [e];
      while (LineMoments.again(e, events[i + run.length])) { run.push(events[i + run.length]!); }
      i += run.length - 1;
      const last = run.at(-1)!, told = ToldWitness.line(last);
      if (run.length < 2 || (last.type !== 'damage' && last.type !== 'heal')) {
        const text = run.length > 1 ? { text: CombatPresenter.learnt(run, names) } : {};
        lines.push({ ...this.line(e, at, false), ...text }); continue;
      }
      const sum = run.reduce((n, x) => n + (x.type === 'damage' || x.type === 'heal' ? x.amount : 0), 0);
      lines.push({ ...told, text: CombatPresenter.format({ ...last, amount: sum, rolled: sum }, names, false)
        .replace(/; roll \d+\)\.$/, ').').replace(/ (damage|HP) \(/, ' $1 in all, a watch at a time (') });
    }
    return lines;
  }
  // What lasting conditions ran out in an event, in the words they are told by (a leg of a journey: see Travel).
  static lapses(campaign: CampaignView, event: CampaignEvent): string[] {
    if (!event.combat.length) { return []; }
    const names = Fought.told(campaign, [event], Fought.called(campaign));
    return this.lapsed(event, names).lapsed ?? [];
  }
  // What ran out in it, and what a journey's legs before it brought, where it is a journey's last (see Travel.way).
  // What of the world's words came with the purse changing (see RuleWords.paying).
  private static paid(campaign: CampaignView, event: CampaignEvent): Pick<ActionFeedback, 'paid'> {
    const paying = RuleWords.paying(campaign), paid = RuleWords.said(event)
      .filter(p => paying.has(p.id.split('@')[0]!)).map(p => p.id);
    return paid.length ? { paid } : {};
  }
  // waning: a light in its last minutes, told as one run out is.
  private static ran(event: CampaignEvent, names: Parameters<typeof CombatPresenter.format>[1], waning: string[]):
    Pick<ActionFeedback, 'lapsed' | 'way'> {
    const lapsed = [...this.lapsed(event, names).lapsed ?? [], ...waning];
    return { ...lapsed.length ? { lapsed } : {}, ...event.way?.length ? { way: [...event.way] } : {} };
  }
  // What lasting conditions ran out (a light, a ward): by the event, and the condition's lifetime; and what the company
  // lost once its fight was over (ToldWitness.after), which the fight's own page, closed at its end, does not tell.
  private static lapsed(event: CampaignEvent, names: Parameters<typeof CombatPresenter.format>[1]):
    { lapsed?: string[] } {
    const after = ToldWitness.after(event), passed = LineMoments.passed(event);
    const lapsed = event.combat.filter(e => e.type === 'expire' && !passed.has(e)
      && (Conditions.of(e.detail)?.lifetime === 'persistent' || after.has(e)))
      .map(e => CombatPresenter.format(e, names)).filter(Boolean);
    return lapsed.length ? { lapsed } : {};
  }
  // Of several fights in one command, the last's place among its ends (see bout).
  private static bout(event: CampaignEvent): { bout?: number } {
    const ends = event.combat.filter(e => e.type === 'end').length;
    return ends > 1 ? { bout: ends - 1 } : {};
  }
  // What was learned from words said in the moment (a rule that says and teaches): those words stand for it, and the
  // fact's own text is the journal's (the page read the fact before the rule's words: the register's NAR-10).
  private static spoken(campaign: CampaignView, event: CampaignEvent): Set<string> {
    const heard = new Set((event.perceptions ?? []).filter(p => p.kind === 'event').map(p => p.id.split('@')[0]!));
    return new Set(LineIndex.of(campaign.module.rules).picked(heard).flatMap(r => r.teaches ?? []));
  }
  private static session(event: CampaignEvent, after: PlayerSnapshot, before: PlayerSnapshot): ActionFeedback {
    return { attempt: event.response ?? event.action, result: event.response ?? '', resources: [], time: '',
      immediate: [], discoveries: [], observations: [], events: [],
      available: after.choices.filter(c => !before.choices.some(b => b.id === c.id)).map(c => c.name),
      unavailable: [] };
  }
  // A fought act, its fight told turn by turn on its own page (or the runner's turns): told by the fight's own lines
  // where they are given, then only what was witnessed meanwhile, and what ran out in it, a light above all: the
  // torch gone out in the fight in the bone hall had been told nowhere, and the dark came on with no word (cold play 4,
  // CL-42). keep: what else is told (how it ended). opened: what the fight opened on (FightBegun), told as it began and
  // not again after it is won (GR-05: "The fight is won." and then "The conger comes at you out of the silt").
  static fought(feedback: ActionFeedback, told: readonly Told[] = [], keep: string[] = [], opened: string[] = [])
    : ActionFeedback {
    const lapsed = new Set(feedback.lapsed ?? []), said = new Set(opened);
    // The fight's own lines (its page's, or the runner's turns) are given as it said them: each the line made of its
    // event where the act made one so (what it is goes with it), else as said.
    return { ...feedback, immediate: [...told.map(t => ActionFeedbackView.made(feedback, t)),
      ...feedback.immediate.filter(l => l.witnessed !== undefined || (lapsed.has(l.text) && !said.has(l.text))
        || keep.includes(l.text))],
    events: feedback.events.filter(t => !said.has(t.text)), ...FeedbackSights.unsaid(feedback, said) };
  }
  // A line of the fight's own telling not made of one event is an exchange of it (from its action), a turning point
  // where its events were one (Telling: turning).
  private static made(feedback: ActionFeedback, t: Told): FeedbackLine {
    return feedback.immediate.find(l => l.text === t.text)
      ?? { text: t.text, from: 'action' as const, ...t.turning ? { turning: true as const } : {},
        ...t.parted ? { parted: { made: t.text, ...t.parted } } : {} };
  }
  // A fight told after it names a band's members by the band (see BandNames), not by their numbers in it: drawn only
  // where something of a fight is told (every creature the world holds had been drawn as a fighter for each act).
  private static named(campaign: CampaignView, event: CampaignEvent): Parameters<typeof CombatPresenter.format>[1] {
    return Fought.told(campaign, [event], event.combat.length > 0 ? Fought.called(campaign) : undefined);
  }
  // after: what is perceived now, as the one who asks has it read (a journey's leg, PlayerView.glimpse).
  static read(campaign: CampaignView, event: CampaignEvent, before: PlayerSnapshot,
    after = PlayerView.observe(campaign)): ActionFeedback {
    const action = campaign.operator(event.action), split = event.prelude?.fought;
    // A command of the session that is no act of the world (an aim chosen to follow): said as it was.
    if (!action) { return this.session(event, after, before); }
    const names = this.named(campaign, event), combat = this.fights(event, before, names);
    const waning = LightWaning.told(before, after, !!after.location && Presence.unlit(campaign, after.location.id));
    const learned = after.knowledge.filter(k => !before.knowledge.some(b => b.id === k.id));
    // What taught the company something is what it saw, though once it knows, the place no longer shows it so.
    const taught = ActionFeedbackView.taught(campaign, event)
      .filter(t => !before.observations.some(b => b.text === t.text));
    const shown = ActionFeedbackView.shown(campaign, taught), spoken = ActionFeedbackView.spoken(campaign, event);
    const unsaid = learned.filter(k => !spoken.has(k.id) && !shown.has(k.id));
    const changed = this.changed(campaign, event, { before, after, taught, known: new Set(learned.map(k => k.id)) });
    const old = this.standing(event, before), now = new Set(after.choices.map(c => c.id));
    const arose = ActionFeedbackView.aims(before, after, ActionFeedbackView.errands(campaign, before, after));
    const { aims, offered, offeredIds, amended } = arose, taken = this.begun(campaign, before, arose.taken);
    const battleResult = FightFates.ended(event.combat, before, after, names);
    // A try or a search that turns up nothing says so, rather than leaving the player to wonder.
    const quiet = ActionFeedbackView.probes.includes(action.schema ?? '') && action.schema !== 'search' && !learned.length && !changed.length
      && !combat.length && !RuleWords.said(event).length;
    const nothing = quiet ? ` ${ActionFeedbackView.nothing[action.schema ?? ''] ?? 'Nothing comes of it.'}` : '';
    // Who came at the company is told between the fights, not before the first.
    // A wait's first light or dark is told as the voice tables told it this time (see Days).
    // And an answer given again word for word, as given again (see Answers).
    const response = split ? undefined : Days.told(event) ?? Answers.told(event) ?? event.response;
    const answered = response ? `${response}${nothing}` : battleResult ?? (event.result === 'failure'
      ? 'Your attempt did not succeed.' : undefined);
    // Several things picked up on the way somewhere are noted, not recited where the walk ends: a wolf's killer, wax
    // under a door, why boats put in and the oldest family had been told in one breath on coming into the first house
    // (OR-11198). Each is still there to be seen where it was learned.
    const passed = before.location?.id !== after.location?.id && unsaid.length > 1;
    const facts = answered === undefined && unsaid.length && !passed ? unsaid.map(k => k.text).join(' ') : undefined;
    const fallback = answered !== undefined || facts !== undefined ? undefined
      : before.location?.id !== after.location?.id ? 'arrival'
      : !combat.length && action.schema === 'wait' ? 'wait' : undefined;
    // Otherwise the change tells what happened, or the act said is enough.
    const result = answered ?? facts ?? (fallback === 'arrival' ? `You arrive at ${after.location?.name}.` :
      fallback === 'wait' ? FictionalTime.waited(before.elapsed, after.elapsed) : !combat.length && changed[0] ? FictionalTime.prose(changed[0].text) : '');
    const resources = FeedbackResources.changed(before, after);
    // An aim given whose fight is beyond a company alone is said so by whoever gave it (OR-64; see Outmatched), taken
    // or offered to take up (OR-248): Eamon warns a lone mage of the quarry as he tells of it.
    const warned = Outmatched.warning(campaign, event, [...taken, ...arose.arisen]);
    return { resources, attempt: this.attempt(campaign, event, before),
      result: FictionalTime.prose(warned ? `${result} ${warned}`.trim() : result), ...fallback && !warned ? { fallback } : {},
      time: this.time(before, { elapsed: event.elapsed, minutes: after.minutes }),
      immediate: [...combat, ...waning.map(text => ({ text })), ...PlayerView.chronicle(campaign).filter(e => e.kind === 'npc'
        && e.at > before.elapsed && e.at <= event.elapsed).map(e => ({ text: `You witness: ${e.text}`, witnessed: e.text }))],
      ...this.ran(event, names, waning), discoveries: learned.map(k => shown.get(k.id) ?? k.text),
      ...facts !== undefined ? { fromFacts: { ids: unsaid.map(k => k.id), warning: warned } } : {},
      learned: learned.map(k => k.id), ...this.leads(campaign, learned, new Set(before.knowledge.map(k => k.id))),
      ...!response && battleResult ? { ended: true, ...FightFates.downed(event.combat, before, after),
        ...this.bout(event) } : {}, ...FightFates.told(event.combat, before, after),
      ...aims.length ? { aims } : {}, ...offered.length ? { offered, offeredIds } : {},
      ...amended.length ? { amended } : {}, ...taken.length ? { taken } : {}, ...this.borne(campaign, before, after),
      // Not the world's words held back as told lately (see RuleWords).
      events: RuleWords.said(event), ...this.paid(campaign, event), ...Spoken.greeted(campaign, event),
      observations: changed.map(o => FictionalTime.prose(o.text)),
      ...FeedbackSights.viewed(campaign, changed, this.observation.bind(this)),
      available: before.location?.id === after.location?.id ?
        after.choices.filter(c => !old.has(c.id)).map(c => c.name) : [],
      unavailable: before.location?.id === after.location?.id ?
        before.choices.filter(c => !now.has(c.id)).map(c => c.name) : [],
      ...this.opened(before, after, old), ...this.closed(before, after),
      ...AimMet.of(before, after, () => ToldConsequences.units(campaign, event)),
      ...AimMet.given(after, Undertakings.taken(campaign, event.action, arose.arisen)),
      shown: before.observations.map(o => o.text), ...LitPlace.lit(before, after) };
  }
  // What could be done before it: to talk again to somebody whose talk it ended (TalkOver) is nothing an act opened.
  private static standing(event: CampaignEvent, before: PlayerSnapshot): Set<string> {
    return new Set([...before.choices.map(c => c.id), ...(event.parted ?? []).map(who => `talk_to(${who})`)]);
  }
  private static closed(before: PlayerSnapshot, after: PlayerSnapshot): { closed?: string } {
    const was = before.followed;
    return was && !after.followed && !(after.objectives ?? []).some(o => o.id === was) ? { closed: was } : {};
  }
  private static opened(before: PlayerSnapshot, after: PlayerSnapshot, old: Set<string>): { opened?: string[] } {
    const opened = before.location?.id === after.location?.id ? after.choices.filter(c => !old.has(c.id)) : [];
    return opened.length ? { opened: opened.map(c => c.id) } : {};
  }
  // What the company did, in the words it was offered in (a name it learns by doing it is not echoed back), where
  // the offer was one; several offered under one id (buy it for one of the company or another) say it as done. One's
  // own mother or father is "your mother" in it, as in what is said of her (see Telling.called): talked to as "your
  // mother", she had been left with "You take your leave of Jassin Galanodel" (M17-93).
  private static attempt(campaign: CampaignView, event: CampaignEvent, before: PlayerSnapshot): string {
    const action = campaign.operator(event.action)!, offered = before.choices.filter(c => c.id === event.action);
    const world = campaign.world, said = offered.length === 1 ? offered[0]!.name : PlayerView.aliased(world,
      PlayerView.measured(world, action.name, action.bindings), new Set(before.knowledge.map(k => k.id)));
    const kin = Object.values(action.bindings ?? {})
      .map(id => [ObservationText.label(world, id), Telling.called(campaign, id)] as const)
      .filter(([name, word]) => name !== word);
    const told = this.own(campaign, action, kin.reduce((t, [name, word]) => t.replaceAll(name, word), said));
    return told === said ? said : `${told.charAt(0).toUpperCase()}${told.slice(1)}`;
  }
  // Done by one who came alone, what is done for them is not said to be for them: the one the act is for, bound by
  // name, is the only one there is (the cold playtest's "You collect a garnet for Hild", Hild being the one
  // collecting it: CO-10).
  private static own(campaign: CampaignView, action: Operator, said: string): string {
    const w = campaign.world, actor = campaign.playerActor ?? 'party';
    const members = w.related('memberOf').filter(r => r.args[1] === actor).map(r => r.args[0]!);
    const self = members.length === 1 && Object.values(action.bindings ?? {}).includes(members[0]!)
      ? members[0] : undefined;
    return self ? said.replace(` for ${ObservationText.label(w, self)}`, '') : said;
  }
}
