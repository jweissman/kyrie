import type { Campaign } from '../campaign/campaign';
import type { Screen } from './screen-types';
import { type Entity, type Objective, type Operator, EntityIndex, Spatial, ObservationText, Chapters, WorldMemo }
  from 'kyr-lang';
import { AimAdvances } from './aim-advances';
import { Stakes } from './stakes';
import { FictionalTime } from '../campaign/fictional-time';
import { AimWords } from './aim-words'; import { SiteOutsides } from './site-outsides';
import type { Promoted } from './glance-types';
import { Stories } from './stories';
import { AimParts } from './aim-parts';
import { CompanyRecall } from './company-recall';
import { ContestedOpening } from '../campaign/contested-opening';
import { ContestedLead } from './contested-lead';
import { KeptParts } from './kept-parts';
import { WordsBeyond } from '../campaign/words-beyond';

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
  // Worked out once for a world and its aims (asked some thirty times a turn on the golden walk, by the screen, the
  // glance and the talk alike): each asker gets its own list. What it read (each aim's condition) noted again wherever
  // it is used again (WorldMemo): a journey's part kept by the aims held had read none of them.
  private static readonly holding = new WorldMemo<readonly Objective[]>();
  static held(campaign: Campaign): Objective[] {
    const w = campaign.world, of = campaign.module.objectives ?? [];
    return [...this.holding.of(w, KeptParts.token(of), () => {
      // In a contested opening only its own aims, its drama (ContestedOpening): the origin's errand waits for the town.
      const own = ContestedOpening.installed(campaign)?.id;
      // Nor an aim given on a word of a place across the hex while no map is carried (WordsBeyond, OR-8852): held
      // until a map is had. Never the life's own errand, which leads to the map (AimContinuity.mapless).
      const actor = campaign.playerActor;
      const at = { module: campaign.module, world: w, ...actor ? { playerActor: actor } : {} };
      return of.filter(o => (!own || o.id.startsWith(`${own}__`)) && w.test(o.when)
        && (this.background(o) || !WordsBeyond.aim(at, o)));
    })];
  }
  // The chapter an event opens, none in a contested opening: its drama heads the page, not the origin's errand.
  static chapter(campaign: Campaign, perceptions: Parameters<typeof Chapters.opened>[1]) {
    return ContestedOpening.holds(campaign) ? undefined : Chapters.opened(campaign.module, perceptions);
  }
  // Only what the player chose to follow (the owner, 12 November: gold only after Follow this; with none followed, no
  // gold at all). The company's own errand is no longer followed for them: it is held, and offered to be followed.
  static followed(campaign: Campaign, held = this.held(campaign)): Objective | undefined {
    const kept = campaign.tickState.current.following;
    // A contested opening's aim is followed without being taken up: its drama leads by gold, never "Take up this aim".
    if (ContestedOpening.holds(campaign)) { return ContestedLead.followed(campaign, held); }
    return kept?.chosen ? held.find(o => o.id === kept.id) : undefined;
  }
  // The company's own errand: the aim its origin sets (see Stakes.own); in an adventure with no origin, any it holds.
  static errand(campaign: Campaign, o: Objective): boolean {
    return Stakes.own(o) || !this.originated(campaign);
  }
  // The errand the life itself sets, in the background of whatever it takes on: its origin's or its kin's (Stakes.own),
  // or its standing's (Earn your living: data/standing).
  static background(o: Objective): boolean { return Stakes.own(o) || /^standing__/.test(o.id); }
  // Whether the company came into the country by an origin, a life chosen at the start (its parts are origin__'s).
  // Kept by the module it was read of: asked for each aim several times a turn, it had scanned the whole module each
  // time (an eighth of a golden-walk turn, the performance map's profile of 24 November), and a module is not changed
  // only by what play adds (an item found, a recipe), never an origin's part, which are there from the install.
  private static readonly origins = new WeakMap<object, boolean>();
  private static originated(campaign: Campaign): boolean {
    const m = campaign.module, known = this.origins.get(m);
    if (known !== undefined) { return known; }
    const is = [...m.objectives ?? [], ...m.observations ?? [], ...m.entities].some(x => /^origin__/.test(x.id));
    this.origins.set(m, is);
    return is;
  }
  // Whether the player chose it (in the notes), not the game for them.
  static chosen(campaign: Campaign): boolean {
    const kept = campaign.tickState.current.following;
    return !!kept?.chosen && this.held(campaign).some(o => o.id === kept.id);
  }
  // The aim followed, where a journey set out for is a place it names (or within one): only such a journey ends when
  // the aim changes. One of the player's own (a march-stone on the map) had been dropped on the road when the debt
  // went on from "you owe" to "ask at the inn", and could not be gone on with.
  static aimedAt(campaign: Campaign, destination: string): string | undefined {
    const followed = this.followed(campaign);
    if (!followed) { return undefined; }
    const def = (campaign.module.objectives ?? []).find(o => o.id === followed.id);
    const byId = EntityIndex.of(campaign.module.entities).byId;
    const within = Spatial.ancestry(byId, destination).map(e => e.id);
    return def && this.places(campaign, def).some(p => within.includes(p)) ? followed.id : undefined;
  }
  // What an aim names: its places, people and things (Stakes.named).
  static names(campaign: Campaign, o: Objective): Set<string> { return Stakes.named(campaign, o); }
  // The aims as the page shows them: the one followed first, then as they bear on where the company stands (see
  // Stakes.here); in words, and by id.
// The places of the aims held, and of the one followed: what a list of journeys leads with (TP-06: the a1 camp had
  // offered 36 set-outs by distance alone).
// Whether a place come to is one the aim followed names, or lies within one (said there on arriving: Glance).
  static bears(campaign: Campaign, screen: Pick<Screen, 'aims'>, here: string): boolean {
    const byId = EntityIndex.of(campaign.module.entities).byId;
    const around = new Set([here, ...Spatial.ancestry(byId, here).map(e => e.id)]);
    return (screen.aims?.find(a => a.followed)?.places ?? []).some(p => around.has(p));
  }
    static aimed(campaign: Campaign): { followed: string[]; held: string[] } {
    const held = this.held(campaign), followed = this.followed(campaign, held);
    return { followed: followed ? this.places(campaign, followed) : [],
      held: held.flatMap(o => this.places(campaign, o)) };
  }
    static shown(campaign: Campaign, held: { id: string; text: string }[], here: string) {
    const followed = this.followed(campaign)?.id, chosen = this.chosen(campaign);
    const defs = new Map((campaign.module.objectives ?? []).map(o => [o.id, o]));
    // The aim followed first, the company's own errand, then the stories' aims, then the rest (see Stories): the
    // numbers every client follows by.
    const ordered = Stakes.here(campaign, held, here)
      .toSorted((a, b) => this.rank(campaign, defs.get(a.id), a.id, followed)
        - this.rank(campaign, defs.get(b.id), b.id, followed))
      .map(o => ({ o, def: defs.get(o.id), story: Stories.of(campaign, o.id) }))
      .map(({ o, def, story }) => ({ id: o.id, text: FictionalTime.prose(o.text), ...story ? { story } : {},
        ...o.id === followed ? { followed: true as const } : { follow: `follow:${o.id}` },
        ...o.id === followed && chosen ? { chosen: true as const } : {},
        ...def && Stakes.own(def) ? { own: true as const } : {},
        ...def ? { places: this.places(campaign, def) } : {}, ...def && this.who(campaign, def).length
          ? { who: this.who(campaign, def) } : {}, ...this.parts(campaign, def) }));
    const folded = this.folded(campaign, ordered), leads = this.leads(campaign);
    return { objectives: folded.map(o => o.text), ...folded.length ? { aims: folded } : {},
      ...leads.length ? { leads } : {} };
  }
  // Which parts of it are done, where it is made of parts (AimParts: the Notes tell them under it, OR-468).
  private static parts(campaign: Campaign, def: Objective | undefined) {
    const parts = def ? AimParts.of(campaign, def, t => ObservationText.render(t, campaign.world)) : [];
    return parts.length ? { parts } : {};
  }
  // The leads spent: stale, nothing left to ask of them (every job on the notice paid).
  static spent(w: Campaign['world']): Set<string> {
    if (!w.relates('askedOf') || !w.relates('stale')) { return new Set(); }
    const stale = new Set(w.related('stale').map(r => r.args[0]!));
    return new Set(w.related('askedOf').map(r => r.args[0]!).filter(f => stale.has(f)));
  }
  // The leads, a record apart from the aims (US-07, HP-01): each fact the company knows that names someone to ask of
  // it (askedOf: the notice on the well-post, the one chimney smoking), with who. A lead is not held: asking gives the
  // aim, and the lead's knowing is let go then, or it is spent once every job it tells of is paid.
  static leads(campaign: Campaign): { id: string; text: string; ask: string[] }[] {
    const w = campaign.world;
    if (!w.relates('askedOf')) { return []; }
    const byId = EntityIndex.of(campaign.module.entities).byId, asked = new Map<string, string[]>();
    for (const r of w.related('askedOf')) { asked.set(r.args[0]!, [...asked.get(r.args[0]!) ?? [], r.args[1]!]); }
    const known = new Set(w.related('knows', 'party').map(r => r.args[1]!)), spent = this.spent(w);
    return [...asked].filter(([fact]) => known.has(fact) && !spent.has(fact) && byId.get(fact)?.name)
      .map(([fact, who]) => ({ id: fact, text: ObservationText.render(byId.get(fact)!.name!, w),
        ask: who.map(g => ObservationText.label(w, g)) }));
  }
  private static rank(campaign: Campaign, def: Objective | undefined, id: string, followed?: string): number {
    return id === followed ? 0 : def && Stakes.own(def) ? 1 : Stories.of(campaign, id) ? 2 : 3;
  }
  // A work's own aim (somewhere named, to be gone into: its _sought) is part of another aim held for the same site,
  // not an aim beside it: "Your sister went into Albustagn" and "The springs … were held somewhere under Albustagn"
  // had stood as two quests for one place, neither saying what the other was to it (the owner's play of 10 November).
  // It is told under that aim as what is known of the place; followed, it stands alone.
  private static folded<T extends { id: string; text: string; followed?: true; places?: string[] }>(
    campaign: Campaign, aims: T[]): (T & { about?: string[]; folds?: string[] })[] {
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
  static heldFor(campaign: Campaign, screen: Screen, acts: Promoted[]): Promoted[] {
    if (!acts.some(a => a.why === 'held')) { return acts; }
    const byId = EntityIndex.of(campaign.module.entities).byId, w = campaign.world;
    const places = this.held(campaign).filter(o => o.id !== this.followed(campaign)?.id)
      .map(o => ({ id: o.id, at: new Set([...this.places(campaign, o), ...Stakes.named(campaign, o),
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
  static serving(campaign: Campaign, rows: readonly { choice: { id: string }; action: Operator }[]): Set<string> {
    const w = campaign.world, followed = this.followed(campaign)?.id;
    const aims = this.held(campaign).filter(o => o.id !== followed);
    if (!aims.length) { return new Set(); }
    const waited = new Set(aims.flatMap(o => AimAdvances.waits(campaign.module, o))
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
  // The places an aim is about, by id, most particular first: those its words or condition name; then the outside of
  // a site among them (the barrow's outside, where the map has it); then what they lie in (the inn's town). For the
  // page to find the aim on the map and among the journeys by id, not by matching the aim's words against place names
  // (the owner, 4 November).
  private static places(campaign: Campaign, o: Objective): string[] {
    const byId = EntityIndex.of(campaign.module.entities).byId, w = campaign.world;
    const named = [...Stakes.named(campaign, o)].filter(id => byId.get(id)?.space);
    // A site's outside: a place outside the site a way joins to one of its rooms.
    const inside = new Map(named.flatMap(id => { const s = this.site(byId, id); return s ? [[id, s] as const] : []; }));
    const joined = SiteOutsides.joins(w, byId).flatMap(([a, b]) => inside.has(a) ? [b] : []);
    const around = named.flatMap(id => Spatial.ancestry(byId, id).slice(1)
      .filter(e => !['plane', 'region'].includes(e.space?.kind ?? '')).map(e => e.id));
    // And where whoever it names is found, where its words do not say (see AimWords): tell Kellen the dead are still.
    const sought = AimWords.strangers(w, o).flatMap(id => AimWords.whereabouts(w, id));
    // Toward someone its author names, the town or site the company knows them to be in (Naillil at Elmham, where it
    // last saw her): not the room, which the map has no business knowing before the company does, nor a town it has
    // not seen them in (OR-881).
    const target = Stakes.target(campaign, o);
    const at = target.subject ? CompanyRecall.where(campaign, target.subject) : undefined;
    const addressed = at ? Spatial.ancestry(byId, at).slice(1)
      .filter(e => ['settlement', 'site'].includes(e.space?.kind ?? '')).map(e => e.id) : [];
    // And the places its words say, which the company has been told ("the child at the market-place").
    const told = [...Stakes.said(campaign, o)].filter(id => byId.get(id)?.space);
    const all = [...new Set([...target.routeTo ? [target.routeTo] : [], ...named, ...joined, ...around, ...sought,
      ...addressed, ...told])];
    // A contested opening's aim lies in its own rooms, never the town they stand within: the town's ways had taken
    // the oubliette's gold out by the yard, past the rats and the captain.
    const own = /^(\w+?)__/.exec(o.id)?.[1], opening = own && ContestedOpening.installed(campaign)?.id === own;
    return opening ? all.filter(id => id.includes(`_${own}_`)) : all;
  }
  // Those an aim names who are someone (said with a he, a she or a they), by the names the company knows them by: who
  // might know where it is, when the map cannot show it (the product-design review's PD-12).
  // Not one the aim says where to find (see AimWords): "Kellen may know where" had been said of Kellen, whom the aim
  // was to find.
  private static who(campaign: Campaign, o: Objective): string[] {
    const w = campaign.world, byId = EntityIndex.of(campaign.module.entities).byId;
    if (!w.relates('pronouns')) { return []; }
    const placed = new Set(AimWords.strangers(w, o));
    return [...Stakes.named(campaign, o)].filter(id => byId.get(id)?.type === 'group' && id !== campaign.playerActor
      && !!w.one('pronouns', id) && !placed.has(id)).map(id => ObservationText.label(w, id));
  }
  private static site(byId: Map<string, Entity>, id: string): string | undefined {
    return Spatial.ancestry(byId, id).find(e => e.space?.kind === 'site')?.id;
  }
  // After a command, from the aims held before it: the aim followed, gone, goes on into the one aim that arose with
  // its going, where that is the errand's or the player chose the one gone; an aim heard of is never followed for them.
  // The story an aim is part of: the installation it was written in.
  static story(id: string): string { return id.replace(/__.*$/, ''); }
  // Whether one aim is the next part of another: their ids alike but for the last word (…_rats_job_aim, …_job_run).
  static part(id: string, of: string): boolean {
    const a = id.split('_'), b = of.split('_');
    return a.length === b.length && a.length > 2 && a.slice(0, -1).join('_') === b.slice(0, -1).join('_');
  }
}
