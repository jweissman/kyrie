import type { CampaignView } from '../campaign-view';
import type { Screen } from './screen-types';
import { type Entity, type Objective, type Operator, Delta, EntityIndex, ModuleWriter, Spatial, ObservationText,
  Chapters } from 'kyr-lang';
import { AimAdvances } from './aim-advances'; import { AimNamed } from './aim-named';
import { Stakes } from './stakes';
import { FictionalTime } from '../time';
import { AimWords } from './aim-words'; import { SiteOutsides } from './site-outsides';
import type { Promoted } from './glance-types'; import { Outcome } from './outcome';
import { PlayerRevision } from './player-revision';
import { Stories } from './stories';
import { CompanyRecall } from './company-recall'; import { CompanyKnowledge } from './company-knowledge';
import { CompanySenses } from './company-senses'; import { Typography } from './typography';
import { ContestedOpening, Processes, type ProcessWaits } from '../process';
import { Outmatched } from './outmatched';
import { InstalledBy } from '../installed-by';
import { RegionIds } from '../region-ids';

// The aim the player follows (the owner's "a clearer currently selected quest"; Mission 19, journal and intentions):
// one of the aims the company holds, by its id, kept with the game in its save, and the one every page's "your aim"
// means. It had lived in the browser by the aim's words, apart from the engine, so the glance led toward one aim while
// the page said it followed another (the handoff's first repair).
// Followed is the player's choice, or the company's own errand, and nothing else (the owner's play of 7 November:
// "gold, dots and 'your aim' appear only for an aim the company actually holds and is following"; the evidence
// sessions saw the aim followed go over by itself to a roofless abbey the innkeeper had named among three). Until the
// player chooses one, nothing is followed, the errand included, and the page marks no way as anyone's aim (the owner,
// 12 November). An aim followed that gives way to one other is followed on into it where that is the errand's or the
// same story's next part (asking Bask for the key, then going down for the rats): never a rumour that happened to
// arise as it ended.
export class Undertakings {
  // The aims held, as their authors declared them (Processes.aims): each asker gets its own list.
  static held(campaign: CampaignView): Objective[] { return [...Processes.aims(campaign)]; }
  // What the aim followed waits on; nothing, where none is followed.
  static waits(campaign: CampaignView): Omit<ProcessWaits, 'through'> {
    const def = this.followed(campaign);
    return def ? Processes.of(campaign, def).waitsOn : this.none;
  }
  private static readonly none: Omit<ProcessWaits, 'through'>
    = { calls: [], left: [], facts: [], searched: [], learned: [], reached: [], barred: [], teachers: [], coin: false,
      short: false, supply: { kinds: new Set(), grown: [], sold: [] }, fetched: [] };
  // The chapter an event opens, none in a contested opening: its drama heads the page, not the origin's errand.
  static chapter(campaign: CampaignView, perceptions: Parameters<typeof Chapters.opened>[1]) {
    return ContestedOpening.holds(campaign) ? undefined : Chapters.opened(campaign.module, perceptions);
  }
  // Only what the player chose to follow (the owner, 12 November: gold only after Follow this; with none followed, no
  // gold at all). The company's own errand is no longer followed for them: it is held, and offered to be followed.
  static followed(campaign: CampaignView, held = this.held(campaign)): Objective | undefined {
    const kept = campaign.following;
    // A contested opening's aim is followed without being taken up: its drama leads by gold, never "Take up this aim".
    if (ContestedOpening.holds(campaign)) { return Outmatched.contested(campaign, held); }
    return kept?.chosen ? held.find(o => o.id === kept.id) : undefined;
  }
  // The campaign read as if an aim it holds were the one followed: a view of it, by which nothing is written, with
  // readings of its own (each is kept by its view). What stands in the way of an aim not followed is asked so
  // (AimAside.open), by the one reading that says it of the aim that is.
  // One view an aim for as long as the company's revision stands: made anew for each asking, every reading of it was
  // worked out again, some half dozen times a page (OR-13587).
  static as(campaign: CampaignView, id: string): CampaignView {
    return PlayerRevision.of(campaign).reading(`as if|${id}`, () =>
      Object.create(campaign, { following: { value: { id, chosen: true } },
        seenAs: { value: campaign } }) as CampaignView);
  }
  // The campaign such a view is of; none, for one that is itself.
  static under(view: CampaignView): CampaignView | undefined { return view.seenAs; }
  // Your own errand before what the country holds (the page's aim had wandered to whatever was heard of last: the lone
  // tower, then the cisterns, while the brothers' errand was under way: play 7).
  // Each in its words (say); none where they are not told, and nothing in an adventure that has none.
  static listed(campaign: CampaignView, perceiving: boolean, say: (o: Objective) => string):
    { objectives?: { id: string; text: string }[] } {
    if (!campaign.module.objectives?.length) { return {}; }
    const held = this.aiming(campaign, perceiving) ? this.held(campaign) : [];
    return { objectives: held.toSorted((a, b) => this.heard(a) - this.heard(b))
      .map(o => ({ id: o.id, text: say(o) })) };
  }
  private static heard(o: Objective): number { return InstalledBy.of(o) === InstalledBy.origin ? 0 : 1; }
  // Whether its aims are told where it stands: seen by, or a contested opening's, held in its dark too, whose first
  // step is the light (ContestedOpening); and which is followed there.
  static aiming(campaign: CampaignView, perceiving: boolean): boolean {
    return perceiving || ContestedOpening.holds(campaign);
  }
  static told(campaign: CampaignView, perceiving: boolean): string | undefined {
    return this.aiming(campaign, perceiving) ? this.followed(campaign)?.id : undefined;
  }
  // The company's own errand: the aim its origin sets (see Stakes.own); in an adventure with no origin, any it holds.
  static errand(campaign: CampaignView, o: Objective): boolean {
    return Stakes.own(o) || !this.originated(campaign);
  }
  // All of those there are, whether held or not: asked once whether it has an origin, and not of each aim there is.
  static errands(campaign: CampaignView): readonly Objective[] {
    const all = campaign.module.objectives ?? [];
    return this.originated(campaign) ? all.filter(o => Stakes.own(o)) : all;
  }
  // The errand the life itself sets, in the background of whatever it takes on: its origin's or its kin's (Stakes.own),
  // or its standing's (Earn your living: data/standing).
  static background(o: Objective): boolean { return Stakes.own(o) || InstalledBy.of(o) === InstalledBy.standing; }
  // Whether the company came into the country by an origin, a life chosen at the start: an installation of its own.
  private static originated(campaign: CampaignView): boolean {
    return campaign.installations.some(i => i.id === InstalledBy.origin);
  }
  // Whether the player chose it (in the notes), not the game for them.
  static chosen(campaign: CampaignView): boolean {
    const kept = campaign.following;
    return !!kept?.chosen && this.held(campaign).some(o => o.id === kept.id);
  }
  // The aim followed, where a journey set out for is a place it names (or within one): only such a journey ends when
  // the aim changes. One of the player's own (a march-stone on the map) had been dropped on the road when the debt
  // went on from "you owe" to "ask at the inn", and could not be gone on with.
  static aimedAt(campaign: CampaignView, destination: string): string | undefined {
    const followed = this.followed(campaign);
    if (!followed) { return undefined; }
    const def = (campaign.module.objectives ?? []).find(o => o.id === followed.id);
    const byId = EntityIndex.of(campaign.module.entities).byId;
    const within = Spatial.ancestry(byId, destination).map(e => e.id);
    return def && this.places(campaign, def).some(p => within.includes(p)) ? followed.id : undefined;
  }
  // The aims as the page shows them: the one followed first, then as they bear on where the company stands (see
  // Stakes.here); in words, and by id.
// The places of the aims held, and of the one followed: what a list of journeys leads with (TP-06: the a1 camp had
  // offered 36 set-outs by distance alone).
// Whether a place come to is one the aim followed names, or lies within one (said there on arriving: Glance).
  static bears(campaign: CampaignView, screen: Pick<Screen, 'aims'>, here: string): boolean {
    const aim = screen.aims?.find(a => a.followed);
    return !!aim && this.about(campaign, aim, here);
  }
  static about(campaign: CampaignView, { places = [] }: { places?: string[] }, here: string): boolean {
    const byId = EntityIndex.of(campaign.module.entities).byId;
    const around = new Set([here, ...Spatial.ancestry(byId, here).map(e => e.id)]);
    return places.some(p => around.has(p));
  }
    static aimed(campaign: CampaignView): { followed: string[]; held: string[] } {
    const held = this.held(campaign), followed = this.followed(campaign, held);
    return { followed: followed ? this.places(campaign, followed) : [],
      held: held.flatMap(o => this.places(campaign, o)) };
  }
    static shown(campaign: CampaignView, held: { id: string; text: string }[], here: string) {
    const followed = this.followed(campaign)?.id, chosen = this.chosen(campaign);
    const world = campaign.world;
    const defs = new Map((campaign.module.objectives ?? []).map(o => [o.id, o]));
    const at = { followed, troubles: Processes.troubles(campaign, here, Stories.at(campaign, here)) };
    // The aim followed first, the company's own errand, then the stories' aims, then the rest (see Stories): the
    // numbers every client follows by.
    const ordered = Stakes.here(campaign, held, here)
      .toSorted((a, b) => this.rank(campaign, defs.get(a.id), a.id, at)
        - this.rank(campaign, defs.get(b.id), b.id, at))
      .map(o => ({ o, def: defs.get(o.id), story: Stories.of(campaign, o.id), near: at.troubles.near(defs.get(o.id)) }))
      .map(({ o, def, story, near }) => ({ id: o.id, text: FictionalTime.prose(o.text), ...story ? { story } : {},
        ...o.id === followed ? { followed: true as const } : { follow: `follow:${o.id}` },
        ...o.id === followed && chosen ? { chosen: true as const } : {},
        ...def && o.id !== followed && this.unasked(campaign, def) ? { unasked: true as const } : {},
        ...def && Stakes.own(def) ? { own: true as const } : {}, ...near && near !== 'known' ? { near } : {},
        ...def ? { places: this.places(campaign, def) } : {}, ...def && this.who(campaign, def).length
          ? { who: this.who(campaign, def) } : {}, ...this.parts(campaign, def, world),
        ...def && o.id === followed ? this.named(campaign, def, { text: o.text, here, world }) : {} }));
    const folded = this.folded(campaign, ordered), leads = this.leads(campaign);
    return { objectives: folded.map(o => o.text), ...folded.length ? { aims: folded } : {},
      ...leads.length ? { leads } : {} };
  }
  // What the company asked after (DR-541): what somebody told it because it asked, and it has not been to see since. It
  // is kept beside what it means to do and is no aim: one of them chosen (seeks: data/rules/discovery.kyr) is an aim
  // like any other, and leaves the list; and so does one it has been to, or met whoever it was about, or whose story is
  // over, with no press. What was only told it unasked is in neither list. The champion's dog asked after at the
  // shrine was nowhere among a company's aims, and a mill never asked about stood first (returner-v3-3, P82 and P191).
  // The last asked first, each with who told it, and the aim it is once chosen, as say has its words: none to follow
  // yet where it lies past the edge of what the company has a map of; and none where an aim already leads.
  static askedAfter(campaign: CampaignView, aims: Screen['aims'] = [], say: (o: Objective) => string)
    : Pick<Screen, 'askedAfter'> {
    const open = new Map(Processes.sought(campaign).map(s => [s.fact, s]));
    const { byId } = EntityIndex.of(campaign.module.entities);
    const led = new Set(aims.filter(a => !a.unasked).flatMap(a => a.places ?? []));
    const list = this.asked(campaign, [...open.keys()]).flatMap(({ fact, who, said }) => {
      const { aim, near } = open.get(fact)!, to = aim.toward?.[0], text = Typography.curl(say(aim));
      const told = `${CompanySenses.label(campaign, who).split(',')[0]!} told you: ${Typography.curl(said)}`;
      // Of somebody and not of somewhere, whom to go to is said after it.
      return to && led.has(to) ? [] : [{ id: aim.id, text,
        told: to && byId.get(to)?.type === 'group' ? `${told} ${text}` : told,
        ...near ? { follow: `follow:${aim.id}` } : {}, ...to ? { places: [to] } : {} }];
    });
    return list.length ? { askedAfter: list } : {};
  }
  // Whether an aim is of something of the country only told the company unasked, and not chosen since.
  private static unasked(campaign: CampaignView, aim: Objective): boolean {
    const facts = Processes.unsought(campaign, aim);
    return facts.length > 0 && !this.asked(campaign, facts).length;
  }
  private static asked(campaign: CampaignView, facts: readonly string[]) {
    return CompanyKnowledge.asked(campaign, campaign.playerActor ?? 'party', new Set(facts));
  }
  // Which parts of it are done, where it is made of parts (ProcessView.parts: the Notes tell them under it, OR-468);
  // and how much of what it counts is done, where it ends at a number (ProcessView.tally).
  private static parts(campaign: CampaignView, def: Objective | undefined, world: CampaignView['world']) {
    const byId = EntityIndex.of(campaign.module.entities).byId;
    const view = def && Processes.of(campaign, def), tally = view?.tally;
    const parts = view?.parts.map(({ id, done }) =>
      ({ text: ObservationText.render(byId.get(id)?.name ?? id, world), done })) ?? [];
    return { ...parts.length ? { parts } : {}, ...tally ? { tally } : {} };
  }
  // The leads spent: stale, nothing left to ask of them (every job on the notice paid).
  static spent(w: CampaignView['world']): Set<string> {
    if (!w.relates('askedOf') || !w.relates('stale')) { return new Set(); }
    const stale = new Set(w.related('stale').map(r => r.args[0]!));
    return new Set(w.related('askedOf').map(r => r.args[0]!).filter(f => stale.has(f)));
  }
  // The leads, a record apart from the aims (US-07, HP-01): each fact the company knows that names someone to ask of
  // it (askedOf: the notice on the well-post, the one chimney smoking), with who. A lead is not held: asking gives the
  // aim, and the lead's knowing is let go then, or it is spent once every job it tells of is paid.
  static leads(campaign: CampaignView): { id: string; text: string; ask: string[] }[] {
    const w = campaign.world;
    if (!w.relates('askedOf')) { return []; }
    const byId = EntityIndex.of(campaign.module.entities).byId, asked = new Map<string, string[]>();
    for (const r of w.related('askedOf')) { asked.set(r.args[0]!, [...asked.get(r.args[0]!) ?? [], r.args[1]!]); }
    const known = new Set(w.related('knows', 'party').map(r => r.args[1]!)), spent = this.spent(w);
    return [...asked].filter(([fact]) => known.has(fact) && !spent.has(fact) && byId.get(fact)?.name)
      .map(([fact, who]) => ({ id: fact, text: ObservationText.render(byId.get(fact)!.name!, w),
        ask: who.map(g => ObservationText.label(w, g)) }));
  }
  // Where the first town leads to an adventure ranks as the story's own aims do, before the town's jobs and the deep's
  // further aims (OR-8125): sorted among those, it had come after three jobs off the board, and after the jar of day
  // that a mage come home with four hit points went back down for and died.
  // A trouble told of comes before them, and one the company has come to, or has just been told of in the town it is
  // in, before its own errand (Troubles).
  private static rank(campaign: CampaignView, def: Objective | undefined, id: string,
    at: { followed: string | undefined; troubles: ReturnType<typeof Processes.troubles> }): number {
    const by = at.troubles.near(def);
    return id === at.followed ? 0 : by === 'here' ? 1 : by === 'told' ? 2 : def && Stakes.own(def) ? 3 : by ? 4
      : Stories.of(campaign, id) || RegionIds.leadTo(id) ? 5 : 6;
  }
  // A work's own aim (somewhere named, to be gone into: its _sought) is part of another aim held for the same site,
  // not an aim beside it: "Your sister went into Albustagn" and "The springs … were held somewhere under Albustagn"
  // had stood as two quests for one place, neither saying what the other was to it (the owner's play of 10 November).
  // It is told under that aim as what is known of the place; followed, it stands alone.
  private static folded<T extends { id: string; text: string; followed?: true; places?: string[] }>(
    campaign: CampaignView, aims: T[]): (T & { about?: string[]; folds?: string[] })[] {
    const byId = EntityIndex.of(campaign.module.entities).byId, into = new Map<string, string>();
    for (const b of aims.filter(x => /_sought$/.test(x.id) && !x.followed)) {
      // The work itself: the first, most particular place its aim names (its outside, or its site).
      const work = b.places?.[0], site = work && (this.site(byId, work) ?? work);
      // Not a job asked after in a town ("Ask Peren about the old quarry"), which had been told under the crypt's aim
      // for naming the same town (round 9, Q).
      if (work && !this.site(byId, work) && Spatial.ancestry(byId, work).some(e => e.space?.kind === 'settlement')) { continue; }
      const host = work && aims.find(a => a !== b && !/_sought$/.test(a.id)
        && (a.places ?? []).some(p => p === work || p === site || this.site(byId, p) === site));
      if (host) { into.set(b.id, host.id); }
    }
    return aims.filter(a => !into.has(a.id)).map(a => {
      const folded = aims.filter(b => into.get(b.id) === a.id);
      return folded.length ? { ...a, about: folded.map(b => b.text), folds: folded.map(b => b.id) } : a;
    });
  }
  // Of the acts led, each drawn for an aim held and not followed, with which aim that is: the held aim whose places
  // hold what it is done to or where it goes (the first, where more than one does). A held act had not said whose it
  // was, so no client nor pin could tell whether it brought that aim on (the lead's ruling on PF-03).
  static heldFor(campaign: CampaignView, screen: Screen, acts: Promoted[]): Promoted[] {
    if (!acts.some(a => a.why === 'held')) { return acts; }
    const byId = EntityIndex.of(campaign.module.entities).byId, w = campaign.world;
    const places = this.held(campaign).filter(o => o.id !== this.followed(campaign)?.id)
      .map(o => ({ id: o.id, at: new Set([...this.places(campaign, o), ...Processes.of(campaign, o).about,
        ...Stakes.addresses(campaign, o, id => CompanyRecall.whereabouts(campaign, screen, id))]) }));
    return acts.map(a => {
      if (a.why !== 'held') { return a; }
      const to = screen.exits.find(e => e.id === a.exit)?.destination.id ?? a.command?.replace(/^travel:/, '')
        ?? (a.subject ? w.one('at', a.subject) : undefined) ?? screen.place.id;
      const line = new Set(Spatial.ancestry(byId, to).map(e => e.id));
      const aim = places.find(p => [...p.at].some(id => line.has(id)) || (!!a.subject && p.at.has(a.subject)))?.id;
      return aim ? { ...a, aim } : a;
    });
  }
  // The choices that would teach the company something an aim held and not followed waits on, or where it lies (a
  // fact that leads to one of its places): only for those is someone it names led as worth a look. Taklinn, whom the
  // spiders job names, had been led nineteen turns running for the next rumour of the lands beyond (b2's walk).
  static serving(campaign: CampaignView, rows: readonly { choice: { id: string }; action: Operator }[]): Set<string> {
    const w = campaign.world, followed = this.followed(campaign)?.id;
    const aims = this.held(campaign).filter(o => o.id !== followed);
    if (!aims.length) { return new Set(); }
    const waited = new Set(aims.flatMap(o => Processes.of(campaign, o).waitsOn.calls)
      .filter(c => c.name === 'knows').map(c => c.args.at(-1)!));
    const places = new Set(aims.flatMap(o => this.places(campaign, o)));
    const leading = new Set(w.relates('leadsTo') ? w.related('leadsTo').filter(l => places.has(l.args[1]!))
      .map(l => l.args[0]!) : []);
    // And what moves an aim held on, call by call, as the aim followed's are found (AimAdvances): taking up the job
    // the aim is to ask about, given(rats_job), had served no aim, and the question come to ask stood outside the four
    // while the salter was asked about the old kingdom (cold play 3, CL-25).
    const moving = aims.flatMap(o => [...AimAdvances.of(campaign, rows, o)]);
    return new Set([...rows.filter(r => (r.action.success ?? []).some(c => c.kind === 'assert' && c.call?.name === 'knows'
      && (waited.has(c.call.args[1] ?? '') || leading.has(c.call.args[1] ?? '')))).map(r => r.choice.id), ...moving]);
  }
  // The places an aim is about, by id, most particular first: where it is done, and then where its author has it gone
  // to by (so that two aims done in one place are known for it); those its words or condition name; then the outside of
  // a site among them (the barrow's outside, where the map has it); then what they lie in (the inn's town). For the
  // page to find the aim on the map and among the journeys by id, not by matching the aim's words against place names
  // (the owner, 4 November).
  private static places(campaign: CampaignView, o: Objective): string[] {
    const byId = EntityIndex.of(campaign.module.entities).byId, w = campaign.world;
    const { places: named, target, words } = Processes.of(campaign, o);
    // A site's outside: a place outside the site a way joins to one of its rooms.
    const inside = new Map(named.flatMap(id => { const s = this.site(byId, id); return s ? [[id, s] as const] : []; }));
    const joined = inside.size ? SiteOutsides.joins(w, byId).flatMap(([a, b]) => inside.has(a) ? [b] : []) : [];
    const around = named.flatMap(id => Spatial.ancestry(byId, id).slice(1)
      .filter(e => !['plane', 'region'].includes(e.space?.kind ?? '')).map(e => e.id));
    // And where whoever it names is found, where its words do not say (see AimWords): tell Kellen the dead are still.
    const sought = AimWords.strangers(w, o).flatMap(id => AimWords.whereabouts(w, id));
    // Toward someone its author names, the town or site the company knows them to be in (Naillil at Elmham, where it
    // last saw her): not the room, which the map has no business knowing before the company does, nor a town it has
    // not seen them in (OR-881).
    const at = target.subject ? CompanyRecall.where(campaign, target.subject) : undefined;
    const addressed = at ? Spatial.ancestry(byId, at).slice(1)
      .filter(e => ['settlement', 'site'].includes(e.space?.kind ?? '')).map(e => e.id) : [];
    // And the places its words say, which the company has been told ("the child at the market-place").
    const all = [...new Set([...[target.actionAt, target.routeTo].flatMap(id => id ?? []), ...named, ...joined,
      ...around, ...sought, ...addressed, ...words.places])];
    // A contested opening's aim lies in its own rooms, never the town they stand within: the town's ways had taken
    // the oubliette's gold out by the yard, past the rats and the captain.
    const own = InstalledBy.of(o), opening = own && ContestedOpening.installed(campaign)?.id === own;
    return opening ? all.filter(id => id.includes(`_${own}_`)) : all;
  }
  // Those an aim names who are someone (said with a he, a she or a they), by the names the company knows them by: who
  // might know where it is, when the map cannot show it (the product-design review's PD-12).
  // Not one the aim says where to find (see AimWords): "Kellen may know where" had been said of Kellen, whom the aim
  // was to find.
  private static who(campaign: CampaignView, o: Objective): string[] {
    const w = campaign.world, byId = EntityIndex.of(campaign.module.entities).byId;
    if (!w.relates('pronouns')) { return []; }
    const placed = new Set(AimWords.strangers(w, o));
    return Processes.of(campaign, o).participants.filter(id => byId.get(id)?.type === 'group' && id !== campaign.playerActor
      && !!w.one('pronouns', id) && !placed.has(id)).map(id => ObservationText.label(w, id));
  }
  // The aim's words linked at whom and where it names (AimNamed): besides what they refer to, what the aim is about,
  // the town the company is in, and the towns of the country made for the life, whose own aims are written with their
  // names set in them ("the fen north-west of Valerun").
  private static named(campaign: CampaignView, o: Objective,
    { text, here, world }: { text: string; here: string; world: CampaignView['world'] }) {
    const index = EntityIndex.of(campaign.module.entities), places = this.places(campaign, o);
    const around = [here, ...places].flatMap(id => Spatial.ancestry(index.byId, id))
      .flatMap(e => e.space?.kind === 'settlement' ? [e] : this.country(e) ? index.within(e.id) : [])
      .filter(e => e.space?.kind === 'settlement').map(e => e.id);
    return AimNamed.of(world, o, { text: FictionalTime.prose(text), self: campaign.playerActor,
      about: [...places, ...Processes.of(campaign, o).about, ...around],
      told: FictionalTime.prose.bind(FictionalTime) }) ?? {};
  }
  // Whether a place is the country made for the life, and no adventure's.
  private static country(e: Entity): boolean {
    return e.space?.kind === 'region' && InstalledBy.of(e) === InstalledBy.country;
  }
  private static site(byId: Map<string, Entity>, id: string): string | undefined {
    return Spatial.ancestry(byId, id).find(e => e.space?.kind === 'site')?.id;
  }
  // After a command, from the aims held before it: the aim followed, gone, goes on into the one aim that arose with
  // its going, where that is the errand's or the player chose the one gone; an aim heard of is never followed for them.
  // The story an aim is part of: the installation it was written in.
  static story(id: string): string { return id.replace(/__.*$/, ''); }
  // Of the aims an act raised, those a word with somebody gave the company to do (AimMet.given): never a thing only
  // heard of.
  static taken(campaign: CampaignView, by: string, arisen: readonly { id: string }[]): Set<string> {
    return arisen.length && campaign.operator(by)?.topic ? this.agreed(campaign, arisen) : new Set();
  }
  // The same of a word known to be one (Pursuit.after's asked), once the command is done and its acts are let go of.
  static agreed(campaign: CampaignView, arisen: readonly { id: string }[]): Set<string> {
    const aims = this.held(campaign).filter(o => arisen.some(a => a.id === o.id));
    const heard = new Set(Processes.heard(campaign, aims, campaign.playerActor ?? '').map(o => o.id));
    return new Set(aims.map(o => o.id).filter(id => !heard.has(id)));
  }
  // The one of these aims that is known of by what another's own story taught (…teaches story: the sister's pin says
  // what she went down for, and bringing that up is the country's aim, held from then).
  // Or by the answer to what that other was to ask: told by a keeper of the woods, whose stones are the country's own
  // aim, a life with a debt to pay out of them had been led by nothing from the moment that it was told.
  static opened(campaign: CampaignView, by: string, arisen: readonly Objective[]): Objective | undefined {
    const story = this.story(by), of = Processes.taught(campaign, arisen, id => this.story(id) === story);
    const asked = of.length ? undefined : (campaign.module.objectives ?? []).find(o => o.id === by);
    const [one, ...more] = asked ? Processes.answered(campaign, asked, arisen, campaign.playerActor ?? '') : of;
    return more.length ? undefined : one;
  }
  // How long until a day an aim waits for, in days.
  static until(campaign: CampaignView, watch: number): string {
    const days = FictionalTime.day(watch) - FictionalTime.day(campaign.elapsed);
    return days > 1 ? `in ${days} days` : days ? 'tomorrow' : 'today';
  }
  // Whether it is of a day after this one.
  static later(campaign: CampaignView, watch: number): boolean {
    return FictionalTime.day(watch) > FictionalTime.day(campaign.elapsed);
  }
  // The aims the company holds that whoever is here has spoken of. Those about somebody that what it was told on coming
  // in names (CompanyRecall.met): "Payn Sallow is still down there. Bring him up for twenty coin", the keeper had said
  // to a company that had met him, and the page went on with the bottom of the halls, and with an errand on the lake,
  // and had no row for him till six pages after (OR-12186); never of whoever is here, named in passing ("the map by
  // Elara's door"), who is there to be spoken to. A question raised so is a row already (TalkWeight.raised).
  // And those an answer has given it since (given): "Bring it, and I'll give you 500 coin" (OR-12187), "I need a
  // lantern and I can't go for one", another aim followed, and nothing on the page to take either up by.
  static raised(campaign: CampaignView): ReadonlySet<string> {
    const named = this.naming(campaign), given = this.given(campaign);
    if (!named.size && !given.size) { return new Set(); }
    return new Set(this.held(campaign).filter(o => this.rests(o, given) || (!!named.size
      && Processes.of(campaign, o).participants.some(id => id !== campaign.playerActor && named.has(id))))
      .map(o => o.id));
  }
  private static naming(campaign: CampaignView): ReadonlySet<string> {
    const told = CompanyRecall.of(campaign).met, { byId } = EntityIndex.of(campaign.module.entities);
    const here = CompanyRecall.where(campaign, campaign.playerActor ?? 'party');
    return new Set(told.flatMap(f => ObservationText.names(byId.get(f)?.name ?? ''))
      .filter(id => CompanyRecall.where(campaign, id) !== here));
  }
  // What each answer had since the company came here has made so, but for what it only learned by it: a rumour is no
  // offer, and its aim waits in the notes.
  private static given(campaign: CampaignView): ReadonlySet<string> {
    const actor = campaign.playerActor ?? 'party', log = campaign.history, out = new Set<string>();
    for (let i = log.length - 1; i >= 0; i--) {
      const delta = campaign.changed(log[i]!);
      if (Delta.facts(delta, 'at').some(([who]) => who === actor)) { break; }
      if (!log[i]!.speaker) { continue; }
      for (const c of delta.changes) {
        if (c.sign === '+' && c.value === undefined && !Outcome.learnt.has(c.name)) { out.add(this.key(c)); }
      }
    }
    return out;
  }
  private static rests(aim: Objective, given: ReadonlySet<string>): boolean {
    let rests = false;
    if (given.size) { ModuleWriter.conditionCalls(aim.when, c => { rests ||= given.has(this.key(c)); return c; }); }
    return rests;
  }
  private static key({ name, args }: { name: string; args: readonly string[] }): string {
    return `${name}(${args.join()})`;
  }
}
