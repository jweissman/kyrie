import { EntityIndex } from 'kyr-lang';
import type { CampaignView } from '../campaign-view';
import { Keepers, Processes, type WayInfo } from '../process';
import type { Continuance } from './aim-answer';
import { CompanyLight } from './company-light';
import { CompanyRecall } from './company-recall';
import type { Promoted, Why } from './glance-types';
import { Guarded } from './guarded';
import { HomeTown } from './home-town';
import { Knowing } from './knowing';
import { KnownWays } from './known-ways';
import { LedAgain } from './led-again';
import { OpenQuestion } from './open-question';
import { Outing, type Turning } from './outing';
import { PlayerRevision } from './player-revision';
import { Promotion, type Candidate } from './promotion';
import type { Screen } from './screen-types';
import { SiteOutsides } from './site-outsides';
import { SiteRest } from './site-rest';
import { Undertakings } from './undertakings';
import { CompanySenses } from './company-senses';

// The one way there passes a band: where it goes to, its first place from here, the band's own place and who they are,
// whether they were last seen there, and the place after theirs (on).
export interface Past { whither: string; first: string; place: string; band: string; seen: boolean; on?: string }
// turn: why the company should turn back, and what mends it here (Outing).
type Led = { acts: Promoted[]; continuance?: Continuance | undefined; turn?: Turning | undefined };
// What a way round is asked by: see WayPast.clear. And one search for it: ends, whether a place is where it goes to.
interface Clear { avoid?: ReadonlySet<string>; risky?: boolean; lesser?: boolean;
  shuns?: (leg: { from: string; to: string; oneWay: boolean }) => boolean }
// What a way is found bare by: the rooms been to, where each way from here goes, and whether a band is at the way out.
interface Bare { recall: CompanyRecall; to: ReadonlyMap<string, string>; between: boolean }
interface Search { graph: ReadonlyMap<string, readonly WayInfo[]>; here: string; to: (id: string) => boolean;
  ends: Map<string, boolean>; off: ReadonlySet<string | WayInfo> }

// The way home from inside a site or under the ground, or to a light in the dark, where it passes a band the company
// reckons could end the one who plays (Guarded.dreading). Where a clear way goes round them, that is the way (first).
// Where none does, the page still leads by the one there is, plain and never gold, its row marked with what is known
// to be there, and says so; and what would make the going better, where it can be done here, leads before it (OR-11001:
// a monk of two hit points on s0, the long gallery between him and the stair, was led back down through every room he
// had done and then nowhere; a warrior of talirawe, her light gone, was led in gold in among the goblins of the adit).
export class WayPast {
  // The first place on the way to where the company can see again (CompanyLight.of).
  static light(campaign: CampaignView, here: string, seen: (id: string) => boolean): string | undefined {
    return this.first(campaign, here, this.lighter(campaign, here, seen));
  }
  // The first place on the way to somewhere: the nearest, or, where that passes such a band, the nearest clear one.
  static first(campaign: CampaignView, here: string, to: (id: string) => boolean): string | undefined {
    const near = this.lesser(campaign, here, to);
    const band = this.enclosed(campaign, here)
      && this.avoidable(campaign, here, to, near).some(id => this.dreads(campaign, id));
    return (band ? this.round(campaign, here, to) : undefined) ?? near[0];
  }
  // The places on the nearest way, but past what one of the company could fall to before what is beyond them all,
  // however much nearer: from the head of an ore pass, a grey render in the room behind, talirawe's cleric was led out
  // feet first down the pass, among the mud elementals heard at its foot, and none of the four got up (OR-13053).
  private static lesser(campaign: CampaignView, here: string, to: (id: string) => boolean): string[] {
    const near = KnownWays.way(campaign, here, to, { able: true })?.legs.map(l => l.to) ?? [];
    const past = this.enclosed(campaign, here) ? this.avoidable(campaign, here, to, near) : [];
    return OpenQuestion.some(past.map(id => Guarded.dread(campaign, id))).answer()
      ? this.clear(campaign, here, to, { lesser: true }) ?? near : near;
  }
  // Those with a band on the way that some way open now goes round. What the others would do to the company turns
  // nothing, for it goes out by them or not at all: they are not weighed (OR-13455: the dead at a tower's foot, near a
  // line of their odds, had cost 120 fights a page for a way out with no other beside it).
  private static avoidable(campaign: CampaignView, here: string, to: (id: string) => boolean, near: readonly string[]):
    string[] {
    const graph = KnownWays.graph(campaign), ends = new Map<string, boolean>();
    return near.filter(id => Keepers.bands(campaign, id).length > 0
      && !!this.nearest({ graph, here, to, ends, off: new Set([id]) }, {}));
  }
  // Somewhere to see again that the way home from does not come back by here: thorn's warrior, her lights gone, was led
  // from the stair below the vault down to the barrow's forecourt, open to the sky, and from there home by the stair,
  // five times over (test/gold-rounds). With no way home known from there, one that a way goes on from to somewhere but
  // here: a lit den off a dark gallery, its one way out the gallery, was led to and out of again (OR-11036).
  private static lighter(campaign: CampaignView, here: string, seen: (id: string) => boolean): (id: string) => boolean {
    const town = HomeTown.rooms(campaign);
    return this.onward.bind(this, campaign, { here, town, seen });
  }
  private static onward(campaign: CampaignView, at: { here: string; town: (id: string) => boolean;
    seen: (id: string) => boolean }, id: string): boolean {
    if (!at.seen(id) || at.town(id)) { return at.seen(id); }
    const home = KnownWays.way(campaign, id, at.town, { able: true });
    return home ? !home.legs.some(l => l.to === at.here)
      : !!KnownWays.graph(campaign).get(id)?.some(w => w.to !== at.here);
  }
  // The first place on the way by the fewest legs that goes into no such band, over ways that stand open; where a way
  // at a risk will do (risky), never one from here into a place to avoid.
  static round(campaign: CampaignView, here: string, to: (id: string) => boolean,
    over: { avoid?: ReadonlySet<string>; risky?: boolean } = {}): string | undefined {
    return this.clear(campaign, here, to, over)?.[0];
  }
  // The places on that way, the first first, by no leg the one who asks shuns. lesser: past such bands too, but none
  // beyond the company (Guarded.dreaded).
  // Asked of the way it would go by alone, and of the next where that will not do: a band nearer than where it goes to,
  // on no way there, is none of its business. Every room come to on the way out of a site had been asked who holds it,
  // 432 fights over sixty presses (OR-13133).
  static clear(campaign: CampaignView, here: string, to: (id: string) => boolean, over: Clear = {}):
    string[] | undefined {
    const off = new Set<string | WayInfo>(), graph = KnownWays.graph(campaign), ends = new Map<string, boolean>();
    for (;;) {
      const way = this.nearest({ graph, here, to, ends, off }, over);
      const held = OpenQuestion.which(way ?? [], w => over.lesser ? Guarded.dread(campaign, w.to)
        : Guarded.asking(campaign, w.to));
      const bad = held?.to ?? way?.find(w => over.shuns?.(w));
      if (!bad) { return way?.map(w => w.to); }
      off.add(bad);
    }
  }
  // The way there by the fewest legs, by none of those that will not do (off): places, and single legs.
  private static nearest({ graph, here, to, ends, off }: Search, { avoid, risky }: Clear): WayInfo[] | undefined {
    const by = new Map<string, WayInfo[]>([[here, []]]);
    for (const open = [here]; open.length;) {
      const at = open.shift()!, on = by.get(at)!;
      if (!ends.has(at)) { ends.set(at, at !== here && to(at)); }
      if (ends.get(at)) { return on; }
      for (const w of graph.get(at) ?? []) {
        if ((risky ? w.status === 'needs' : w.status !== 'open') || by.has(w.to) || off.has(w.to) || off.has(w)
          || (at === here && avoid?.has(w.to))) { continue; }
        by.set(w.to, [...on, w]);
        open.push(w.to);
      }
    }
    return undefined;
  }
  // The ways from here that pass such a band with no way round: to a light, in the dark with none, and home.
  // waits: the aim followed goes no further from here (dreads).
  static of(campaign: CampaignView, here = Knowing.here(campaign), waits = false): Past[] {
    if (!here || !this.enclosed(campaign, here)) { return []; }
    const by = `ways past|${Undertakings.followed(campaign)?.id ?? ''}|${here}|${waits}`;
    return PlayerRevision.of(campaign).reading(by, () => this.whither(campaign, here)
      .map(({ to, light }) => this.to(campaign, here, to, light ? { whither: 'The way to a light' }
        : { whither: 'The way out', waits })).filter(p => !!p));
  }
  // Where those go to: a light, in the dark with none; and home.
  private static whither(campaign: CampaignView, here: string): { to: (id: string) => boolean; light?: true }[] {
    const town = HomeTown.rooms(campaign), lit = CompanyLight.wanted(campaign, here);
    const home = KnownWays.way(campaign, here, town, { able: true }) ? town : this.outside.bind(this, campaign);
    return [...lit ? [{ to: this.lighter(campaign, here, lit), light: true as const }] : [], { to: home }];
  }
  // Nothing to lead by but bare ways into rooms already been to, a band here warning the company off or not (one not
  // yet tried still leads as it did), or what lies on past a room come away from (turned). With a band at the way out
  // itself (between), neither is stepping back in a way out: none goes round (OR-11106: hounds at the stair's foot,
  // robbers at the back-stone, and a company with one down led round the rooms behind for good).
  private static idle(acts: readonly Promoted[], at: Bare & { turned?: string | undefined }): boolean {
    return acts.every(a => this.bare(a, at)
      || (!!at.turned && (a.continues ? at.to.get(a.exit ?? '') === at.turned : this.further.has(a.why))));
  }
  private static bare({ continues, why, exit = '' }: Promoted, { recall, to, between }: Bare): boolean {
    return !continues && (why === 'way' || (between && why === 'retreat')) && recall.been(to.get(exit) ?? '');
  }
  // Whether one of those could begin by a place next to here, whoever is on the way: read of the ways alone, with
  // nobody on them weighed.
  private static begins(campaign: CampaignView, here: string, by: string): boolean {
    if (!this.enclosed(campaign, here)) { return false; }
    const graph = KnownWays.graph(campaign);
    const avoid = new Set((graph.get(here) ?? []).map(w => w.to).filter(id => id !== by));
    return this.whither(campaign, here).some(({ to }) =>
      KnownWays.way(campaign, here, to, { able: true })?.legs[0]?.to === by
        || !!this.nearest({ graph, here, to, ends: new Map(), off: new Set() }, { avoid }));
  }
  private static to(campaign: CampaignView, here: string, to: (id: string) => boolean,
    { whither, waits = false }: { whither: string; waits?: boolean }): Past | undefined {
    const legs = this.lesser(campaign, here, to);
    const place = legs.find(id => this.dreads(campaign, id, waits));
    if (!place || this.round(campaign, here, to)) { return undefined; }
    const band = Guarded.dreading(campaign, place)!;
    const on = legs[legs.indexOf(place) + 1];
    return { whither, first: legs[0]!, place, band, seen: CompanyRecall.where(campaign, band) === place,
      ...on ? { on } : {} };
  }
  // Going through where they are unseen, out by the way on, for a company one of whom moves quietly (steal_by).
  private static unseen(cands: readonly Candidate[], { place, on }: Past): Candidate | undefined {
    return cands.find(c => c.does === 'steal_by' && !c.barred && !c.held && c.binds?.thruroom === place
      && c.binds.farside === on);
  }
  private static readonly further: ReadonlySet<Why> = new Set(['leads', 'onward', 'deeper']);
  // The first place on the way to what is left to see of the site, where that lies past a room come away from because
  // somebody there would have it so, who is there still, and the aim followed is not about it: no reason, then, to put
  // off the way out (OR-13190).
  private static turned(campaign: CampaignView, here: string): string | undefined {
    // Nobody has: then what is left of the site is not looked for, nor those in the way of it weighed.
    if (!Keepers.turned(campaign)) { return undefined; }
    const { byId } = EntityIndex.of(campaign.module.entities), site = SiteOutsides.siteOf(byId, here);
    const on = site ? SiteRest.way({ campaign }, here, site) : undefined, aim = Undertakings.followed(campaign);
    const about = aim && Processes.of(campaign, aim).about;
    return on?.some(p => !about?.has(p) && Keepers.turning(campaign, p).some(g => !about?.has(g)
      && !Knowing.tolerates(campaign, g))) ? on[0] : undefined;
  }
  // Such a band where a way from here goes, for the mark its row bears wherever it is drawn, the only way or not: by
  // name where they were seen there ("The goblins are").
  static met(campaign: CampaignView, place: string): { band: string; who?: string } | undefined {
    const here = Knowing.here(campaign);
    if (!here || !this.enclosed(campaign, here) || !this.dreads(campaign, place)) { return undefined; }
    const band = Guarded.dreading(campaign, place)!, seen = CompanyRecall.where(campaign, band) === place;
    return { band, ...seen ? { who: this.who(campaign, band) } : {} };
  }
  private static who(campaign: CampaignView, band: string): string {
    const name = Guarded.named(campaign, band);
    return `${name.charAt(0).toUpperCase()}${name.slice(1)} ${Guarded.many(campaign, name) ? 'are' : 'is'}`;
  }
  // Where the company has been, and a band there that it reckons could end it; not one the aim followed is about, whose
  // meeting is the aim's own (Morrow in the yard of the mill), unless the aim waits for that meeting: her aim a feast
  // in a keep's hall, the hall's door-ward beyond her, kite's cleric stood in the chapel behind it for days, no way
  // out led (OR-12420).
  private static dreads(campaign: CampaignView, place: string, waits = false): boolean {
    if (!CompanyRecall.of(campaign).been(place)) { return false; }
    const band = Guarded.dreading(campaign, place), aim = band && Undertakings.followed(campaign);
    const about = aim && !waits ? Processes.of(campaign, aim).about : undefined;
    return !!band && !about?.has(band) && !about?.has(place);
  }
  static said(campaign: CampaignView, { whither, place, band, seen }: Past): string {
    const name = CompanySenses.label(campaign, place);
    const who = Guarded.named(campaign, band);
    return `${whither} is by ${name}, where ${seen ? `${who} ${Guarded.many(campaign, who) ? 'are' : 'is'}`
      : 'something waits that you may not get past'}.`;
  }
  // The four, where they lead by such a way or have nothing to lead by but ways already taken: that way first, after
  // what would better the going. cands: every candidate, those held too, for a way in among them is (Marks.dreaded).
  // moot: what the page says that the aim waits on is no use to a company held in here.
  static led(campaign: CampaignView, screen: Screen, at: Led & { cands: readonly Candidate[];
    moot?: boolean }): Led & { said?: string } {
    const { acts, continuance } = at, waits = continuance?.kind === 'frontier', here = screen.place.id;
    const to = new Map(screen.exits.map(e => [e.id, e.destination.id])), lead = to.get(acts[0]?.exit ?? '');
    const recall = CompanyRecall.of(campaign), warned = !!screen.warned, by = { recall, to, between: true };
    const turned = campaign.fighting || acts.every(a => this.bare(a, by)) ? undefined : this.turned(campaign, here);
    // Weighed only where the page would lead by such a way, or has nothing else to: a company led on into a keep had
    // fought the dead at a tower's foot, on its way out, 192 times over, and was told nothing of it (OR-13455).
    const ways = campaign.fighting || !(this.idle(acts, { ...by, between: warned, turned })
      || (lead && this.begins(campaign, here, lead))) ? [] : this.of(campaign, here, waits);
    const on = ways.at(-1), idle = !!on
      && this.idle(acts, { ...by, between: warned && on.first === on.place, turned });
    const past = ways.find(p => p.first === lead) ?? (idle ? on : undefined);
    const way = past && at.cands.find(c => c.kind === 'way' && !c.barred && c.does === 'go'
      && to.get(c.exit ?? '') === past.first);
    if (!past || !way) { return at; }
    const said = this.said(campaign, past), door = past.first === past.place, gold = acts.find(a => a.continues);
    // Unseen before in among them, at the odds its row says: held in by mud elementals beyond them at the foot of a
    // winze, a mage and his three were told to sleep under a roof first, and led to and fro behind it (OR-13190).
    const slip = door ? this.unseen(at.cands, past) : undefined;
    // Said still, and led no more, where it has gone round (OR-12212): in the dark of the halls, hounds on one side and
    // ghouls on the other, thorn's thief was led out to the one, and back from it, for as long as she pressed.
    if (idle && !slip && this.again(campaign, screen, way)) { return { ...at, said }; }
    const drop = screen.exits.find(e => e.id === way.exit && e.oneWay);
    if (drop && !slip && Guarded.dreaded(campaign, past.first)) {
      return { ...this.undropped(campaign, screen, at, drop.id), said };
    }
    const row = door || idle ? Promotion.ledFor(slip ?? way, 'out') : acts[0]!;
    const better = this.better(campaign, at), rest = idle ? [] : acts.slice(1);
    const four = [...better ? [Promotion.ledFor(better, 'hurt')] : [], row,
      ...rest.filter(a => a.choice !== better?.choice)].slice(0, Promotion.all);
    const only = gold ? door || idle : slip || at.moot;
    return { acts: four, said, ...only ? { continuance: { kind: 'led', witness: row.choice, said, need: true } }
      : continuance ? { continuance } : {} };
  }
  // The four but the way out down a drop there is no coming back by, in among what is beyond the company: that is the
  // player's to take, never led (OR-13053). Where nothing else is, another way from here into nothing beyond them.
  private static undropped(campaign: CampaignView, screen: Screen,
    at: Led & { cands: readonly Candidate[] }, drop: string): Led {
    const open = new Set(screen.exits.filter(e => !e.oneWay && !Guarded.dreaded(campaign, e.destination.id))
      .map(e => e.id));
    const better = this.better(campaign, at), acts = at.acts.filter(a => a.exit !== drop);
    const back = acts.length ? undefined : at.cands.find(c => c.kind === 'way' && !c.barred && c.does === 'go'
      && open.has(c.exit ?? '') && !this.again(campaign, screen, c));
    return { ...at, acts: [...better ? [Promotion.ledFor(better, 'hurt')] : [],
      ...back ? [Promotion.ledFor(back, 'out')] : [], ...acts.filter(a => a.choice !== better?.choice)].slice(0, Promotion.all) };
  }
  private static again(campaign: CampaignView, screen: Screen, { command, whys }: Candidate): boolean {
    return !!command && LedAgain.of(campaign).again(screen.place.id, command, whys);
  }
  // What mends the hurt here: once, never the same again at once, for what it did not mend it will not.
  private static better(campaign: CampaignView, { turn }: Pick<Led, 'turn'>): Candidate | undefined {
    const act = Outing.here(turn);
    return act && act.command !== campaign.history.at(-1)?.action ? act : undefined;
  }
  private static outside(campaign: CampaignView, id: string): boolean { return !this.enclosed(campaign, id); }
  // In a site, or under the ground.
  private static enclosed(campaign: CampaignView, id: string): boolean {
    const byId = EntityIndex.of(campaign.module.entities).byId, space = byId.get(id)?.space;
    return space?.shelter === 'underground' || !!space?.depth || !!SiteOutsides.siteOf(byId, id);
  }
}
