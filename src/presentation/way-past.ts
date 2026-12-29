import { EntityIndex, Spatial, type Entity } from 'kyr-lang';
import type { CampaignView } from '../campaign-view';
import { ContestedOpening, Keepers, Processes, type WayInfo } from '../process';
import type { Continuance } from './aim-answer';
import { CompanyBed } from './company-bed';
import { CompanyLight } from './company-light';
import { CompanyLodging } from './company-lodging';
import { CompanyRecall } from './company-recall';
import type { Promoted, Why } from './glance-types';
import { Guarded } from './guarded';
import { Knowing } from './knowing';
import { KnownWays } from './known-ways';
import { LedAgain } from './led-again';
import { Marks } from './marks';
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
type Led = { acts: Promoted[]; continuance?: Continuance | undefined };
// What a way round is asked by: see WayPast.clear. And one search for it: ends, whether a place is where it goes to.
interface Clear { avoid?: ReadonlySet<string>; risky?: boolean; lesser?: boolean;
  shuns?: (leg: { from: string; to: string; oneWay: boolean }) => boolean }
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
    const band = this.enclosed(campaign, here) && near.some(id => this.dreads(campaign, id));
    return (band ? this.round(campaign, here, to) : undefined) ?? near[0];
  }
  // The places on the nearest way, but past what one of the company could fall to before what is beyond them all,
  // however much nearer: from the head of an ore pass, a grey render in the room behind, talirawe's cleric was led out
  // feet first down the pass, among the mud elementals heard at its foot, and none of the four got up (OR-13053).
  private static lesser(campaign: CampaignView, here: string, to: (id: string) => boolean): string[] {
    const near = KnownWays.way(campaign, here, to, { able: true })?.legs.map(l => l.to) ?? [];
    return near.some(id => Guarded.dreaded(campaign, id)) && this.enclosed(campaign, here)
      ? this.clear(campaign, here, to, { lesser: true }) ?? near : near;
  }
  // Somewhere to see again that the way home from does not come back by here: thorn's warrior, her lights gone, was led
  // from the stair below the vault down to the barrow's forecourt, open to the sky, and from there home by the stair,
  // five times over (test/no-lead-round).
  private static lighter(campaign: CampaignView, here: string, seen: (id: string) => boolean): (id: string) => boolean {
    const town = this.townly(campaign);
    return this.onward.bind(this, campaign, { here, town, seen });
  }
  private static onward(campaign: CampaignView, at: { here: string; town: (id: string) => boolean;
    seen: (id: string) => boolean }, id: string): boolean {
    return at.seen(id) && (at.town(id)
      || !KnownWays.way(campaign, id, at.town, { able: true })?.legs.some(l => l.to === at.here));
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
      const held = way?.find(w => over.lesser ? Guarded.dreaded(campaign, w.to) : Guarded.dreading(campaign, w.to));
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
    return PlayerRevision.of(campaign).reading(by, () => {
      const town = this.townly(campaign);
      const home = KnownWays.way(campaign, here, town, { able: true }) ? town : this.outside.bind(this, campaign);
      const lit = CompanyLight.wanted(campaign, here);
      return [...lit ? [this.to(campaign, here, this.lighter(campaign, here, lit),
        { whither: 'The way to a light' })] : [],
        this.to(campaign, here, home, { whither: 'The way out', waits })].filter(p => !!p);
    });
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
  static led(campaign: CampaignView, screen: Screen, at: Led & { cands: readonly Candidate[]; dying?: unknown;
    moot?: boolean }): Led & { said?: string } {
    const { acts, continuance } = at, waits = continuance?.kind === 'frontier';
    const ways = campaign.fighting ? [] : this.of(campaign, screen.place.id, waits);
    const to = new Map(screen.exits.map(e => [e.id, e.destination.id])), lead = to.get(acts[0]?.exit ?? '');
    // Nothing to lead by but bare ways into rooms already been to, a band here warning the company off or not: one not
    // yet tried still leads as it did. With a band at the way out itself, neither is stepping back in a way out: none
    // goes round (OR-11106: hounds at the stair's foot, robbers at the back-stone, and a company with one down led
    // round the rooms behind for good).
    const recall = CompanyRecall.of(campaign), on = ways.at(-1), between = !!screen.warned && on?.first === on?.place;
    const turned = on && this.turned(campaign, screen.place.id);
    const idle = acts.every(a => (!a.continues && (a.why === 'way' || (between && a.why === 'retreat'))
      && recall.been(to.get(a.exit ?? '') ?? ''))
      || (!!turned && (a.continues ? to.get(a.exit ?? '') === turned : this.further.has(a.why))));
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
    const better = this.better(campaign, screen, at), rest = idle ? [] : acts.slice(1);
    const four = [...better ? [Promotion.ledFor(better, 'hurt')] : [], row,
      ...rest.filter(a => a.choice !== better?.choice)].slice(0, Promotion.all);
    const only = gold ? door || idle : slip || at.moot;
    return { acts: four, said, ...only ? { continuance: { kind: 'led', witness: row.choice, said, need: true } }
      : continuance ? { continuance } : {} };
  }
  // The four but the way out down a drop there is no coming back by, in among what is beyond the company: that is the
  // player's to take, never led (OR-13053). Where nothing else is, another way from here into nothing beyond them.
  private static undropped(campaign: CampaignView, screen: Screen,
    at: Led & { cands: readonly Candidate[]; dying?: unknown }, drop: string): Led {
    const open = new Set(screen.exits.filter(e => !e.oneWay && !Guarded.dreaded(campaign, e.destination.id))
      .map(e => e.id));
    const better = this.better(campaign, screen, at), acts = at.acts.filter(a => a.exit !== drop);
    const back = acts.length ? undefined : at.cands.find(c => c.kind === 'way' && !c.barred && c.does === 'go'
      && open.has(c.exit ?? '') && !this.again(campaign, screen, c));
    return { ...at, acts: [...better ? [Promotion.ledFor(better, 'hurt')] : [],
      ...back ? [Promotion.ledFor(back, 'out')] : [], ...acts.filter(a => a.choice !== better?.choice)].slice(0, Promotion.all) };
  }
  private static again(campaign: CampaignView, screen: Screen, { command, whys }: Candidate): boolean {
    return !!command && LedAgain.of(campaign).again(screen.place.id, command, whys);
  }
  // A hurt tended, or a rest that rests where any is hurt: once, never the same again at once, for what it did not mend
  // it will not. And neither beside a danger, as for the hurt elsewhere (AimHurt.tended, CompanyLodging.resting).
  private static better(campaign: CampaignView, screen: Screen, at: { cands: readonly Candidate[]; dying?: unknown }):
    Candidate | undefined {
    const hurt = screen.party.some(m => m.hp > 0 && m.hp < m.maxHp) && !screen.people.some(p => Marks.threat(p));
    const last = campaign.history.at(-1)?.action;
    const open = hurt ? at.cands.filter(c => !c.barred && !c.held && !!c.command && c.command !== last) : [];
    return open.find(c => c.kind === 'tend' && c.whys.includes('hurt'))
      ?? (at.dying ? undefined : open.find(c => CompanyLodging.mends(c)));
  }
  private static outside(campaign: CampaignView, id: string): boolean { return !this.enclosed(campaign, id); }
  // In a site, or under the ground.
  private static enclosed(campaign: CampaignView, id: string): boolean {
    const byId = EntityIndex.of(campaign.module.entities).byId, space = byId.get(id)?.space;
    return space?.shelter === 'underground' || !!space?.depth || !!SiteOutsides.siteOf(byId, id);
  }
  // Whether a place is of the town the way out leads toward, a site's way out too (Glance.outward): of the first town,
  // where the notice on the well-post is, before any other, where the company has seen it (OR-881), else of any
  // settlement; on the ground, not under it; and of the town, not of a site about it (OR-8094: the root cellar of the
  // glasshouse in the old woods had stood for the town on seed owner10); nor a room of it held against the company,
  // whose way to a healer from the mill's own grinding floor was "not known", standing in the town already (OR-11082).
  static townly(campaign: CampaignView): (id: string) => boolean {
    const { byId } = EntityIndex.of(campaign.module.entities), held = ContestedOpening.rooms(campaign);
    return this.town.bind(this, { byId, held }, CompanyBed.home(campaign, byId, false));
  }
  private static town({ byId, held }: { byId: Map<string, Entity>; held: ReadonlySet<string> },
    home: string | undefined, id: string): boolean {
    if (held.has(id)) { return false; }
    const line = Spatial.ancestry(byId, id), space = byId.get(id)?.space;
    const at = line.findIndex(e => home ? e.id === home : e.space?.kind === 'settlement');
    return space?.shelter !== 'underground' && !space?.depth && at >= 0 && !line.slice(0, at).some(e => e.space?.kind === 'site');
  }
  // The way home, toward the first town, where the notice, the help, the pay or the next lead is, as the page leads it
  // when the aim has no step here (AimContinuity's).
  // The way toward the first town (else the nearest); or what was led, where there is none. Also where nothing at all
  // is led (see Glance): the next true lead, not nothing (OR-417). Its ground, not the workings under it: from the
  // ossuary, under the town and so within it, the nearest of the town had been the charnel passage next door. Led as
  // the way out (OR-411): somewhere true to go, where the notice, the pay owed or the next lead is, and said so by its
  // icon; plain, on thorn's walk the way back up had been one of the fifteen turns with nothing marked.
  static townward(campaign: CampaignView,
    at: { acts: Promoted[]; cands: Candidate[]; out?: ReadonlySet<string> }): Promoted[] {
    // Never a retreat drawn as worth a look (test/small/frontier): the way out of what the aim is about is led plain.
    const way = this.homeward(campaign, at.cands);
    const back = !!way && (way.whys.includes('retreat') || !!at.out?.has(way.exit ?? ''));
    return way ? [back ? Promotion.ledFor(way, 'way') : Promotion.wayOut(way)] : at.acts;
  }
  static homeward(campaign: CampaignView, cands: Candidate[]): Candidate | undefined {
    const here = Knowing.here(campaign), town = this.townly(campaign);
    // In the town already, no way of it is the way to it (OR-2430: the green and the store had each led to the other).
    const first = here && !town(here) ? this.first(campaign, here, town) : undefined;
    // By a row that can be taken: at a portal half buried in scree, "Dig the portal out", with no shovel to dig, was
    // all the page led with, and the open way back past the scree was not led by (OR-11720).
    return first ? cands.find(c => !!c.exit && !c.barred && c.exit.endsWith(first)) : undefined;
  }
  // The way toward the town by a band met there that a company would likely beat, though one of them could fall in it,
  // before any way further in (DR-397): in the old workings of s4, the goblins seen in the drift, a mage and her
  // friends had been led from the crossing back to the stope three times over (OR-8125). Not for one alone.
  static past(campaign: CampaignView, nearer: Promoted[], cands: Candidate[]): Promoted | undefined {
    const further = new Set<Why>(['leads', 'onward', 'deeper', 'unvisited']);
    if (!nearer.every(a => further.has(a.why))) { return undefined; }
    const home = this.homeward(campaign, cands), here = home && Knowing.here(campaign);
    const to = here && this.first(campaign, here, this.townly(campaign));
    return to && Guarded.beyond(campaign, to) && !Guarded.dreaded(campaign, to) ? Promotion.wayOut(home) : undefined;
  }
}
