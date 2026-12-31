import type { CampaignView } from '../campaign-view';
import { Promotion, type Candidate } from './promotion';
import type { Promoted, Why } from './glance-types';
import type { ExitRow, Screen } from './screen-types';
import { JourneyLaid } from './journey-laid';
import { KnownWays } from './known-ways';
import { OpenQuestion } from './open-question';
import { Guarded } from './guarded';
import { Marks } from './marks';
import { Keepers, Provocation, WayBars, type WayInfo } from '../process';

// A one-way way (a drop, a chute) is never led into ground the company could not leave with what it has now, unless
// the aim or a need asks for that very place (OR-8094: owner10's commoner, no aim followed, was led down the mine's ore
// pass feet first into the haulage level, whose cage up the shaft wanted climbing or a rope and whose ladders in the
// winze came up to a keeper it dreaded; the gold went round at the shaft bottom). Leaving is a way known from where the
// drop comes down back to where it goes from, that the company can take now (never one that wants a climb or a rope it
// has not got), through no place it dreads. The way is still drawn, under Go…: only never led. Nor is a drop with
// something seen in wait at its foot, for any aim but the one followed, whatever way there is back: a thief of the
// first level, her friend hurt, was led by an aim set aside feet first down that same ore pass onto the spider the
// page said was there, and neither got up.
// Nor is a company led past whoever holds the way down (barsFrom: a level's gate, OR-11176) back to where it has been,
// while they could fell it: it came up past them for a bed, and a thief of s0 was led down by them again and up again.
// Nor over a snare that would fell any of the company who went first (ExitRow.harm, against each one's hit points): a
// ranger and a monk of s1, each alone, were led over the listening-room's in their first quarter hour, and died of it.
// Nor to draw another band out with one at hand: at the back-stone, the burned men a few minutes from coming on, a
// company was led to call up the dead at the stair's foot too, and met both at once (s0, the repetition census).
export class Stranded {
  // The reasons that are the aim's own or a need's: these lead a drop all the same.
  private static readonly asked = new Set<Why>(['advance', 'bound', 'kin', 'about', 'named', 'toward', 'held', 'help',
    'night', 'retreat']);
  static hold(campaign: CampaignView, screen: Screen, cands: Candidate[]): Candidate[] {
    const calling = this.calling(screen), held = this.held(campaign, screen, cands)
      .map((c): Candidate => calling.has(c.does) ? { ...c, held: true, passed: true } : c);
    const most = screen.party.reduce((most, m) => Math.max(most, m.hp), 0);
    const fells = new Set(screen.exits.flatMap(e => (e.harm ?? 0) >= most ? [e.id] : []));
    const drops = new Map(screen.exits.filter(e => e.oneWay).map(e => [e.id, e]));
    if (!drops.size && !fells.size) { return held; }
    return held.map(c => {
      const deadly = !!c.risk && !!c.exit && fells.has(c.exit);
      if (deadly && !c.whys.some(w => this.asked.has(w))) { return { ...c, held: true }; }
      const drop = c.exit ? drops.get(c.exit) : undefined;
      if (drops.size && this.halts(campaign, c)) { return { ...c, held: true }; }
      if (!drop || c.held) { return c; }
      const asked = c.whys.some(w => this.asked.has(w) && !(drop.lurks && w === 'held'));
      return !asked && (drop.lurks || !this.leaves(campaign, drop.destination.id, screen.place.id))
        ? { ...c, held: true } : c;
    });
  }
  // A journey that would set out down one, and so go nowhere (JourneyLaid.halts).
  private static halts(campaign: CampaignView, { kind, choice }: Candidate): boolean {
    return kind === 'travel' && choice.startsWith('travel:')
      && JourneyLaid.halts({ campaign }, choice.slice('travel:'.length));
  }
  // The four, none of them first that goes by a snare whose worst could end the one who plays as they stand, where one
  // is beside it that does not, or another way stands open here (cands): at four hit points, in the runs under a town,
  // a1's ranger had the culvert's bad air (1 to 4) for the first of his rows, the nest and the cellar after it, and
  // died of it (OR-12516). Never what is done at the snare to be rid of it, which goes nowhere: only the row that asks
  // as a trap (Marks) goes over it.
  static last({ exits, party }: Screen, acts: Promoted[], cands: readonly Candidate[]): Promoted[] {
    const you = party[0], ends = new Map(exits.filter(e => !!you && (e.worst ?? 0) >= you.hp).map(e => [e.id, e]));
    const risks = ends.size ? acts.filter(a => a.marks.some(m => m.kind === 'trap')
      && this.first(ends.get(a.exit ?? ''), a, party)) : [];
    if (!risks.length || !risks.includes(acts[0]!)) { return acts; }
    const rest = acts.filter(a => !risks.includes(a));
    const way = rest.length ? undefined : cands.find(c => !!c.exit && !c.barred && !c.held && !ends.has(c.exit)
      && !c.marks.some(m => !!m.ask));
    return [...way ? [Promotion.ledFor(way, way.whys[0] ?? 'way')] : rest, ...risks];
  }
  // Whether that row sends the one who plays over it first: it names nobody else of the company.
  private static first(exit: ExitRow | undefined, row: Pick<Candidate, 'command'>, party: Screen['party']): boolean {
    const who = new Set(Object.values(exit?.acts.find(a => a.command === row.command)?.binds ?? {}));
    return !!exit && !party.slice(1).some(m => who.has(m.ref ?? m.id));
  }
  // The acts that would draw another band out onto a company with one at hand already.
  static calling(screen: Pick<Screen, 'people'>): ReadonlySet<string | undefined> {
    return screen.people?.some(Marks.threat) ? Provocation.draws : new Set();
  }
  private static held(campaign: CampaignView, screen: Screen, cands: Candidate[]): Candidate[] {
    const here = screen.place.id, keeper = Keepers.barring(campaign, here);
    const back = new Set(screen.exits.filter(e => keeper.length && e.passage === 'guarded' && e.visited).map(e => e.id));
    if (!back.size || !keeper.includes(Guarded.keeper(campaign, here) ?? '')) { return cands; }
    return cands.map(c => c.exit && back.has(c.exit) ? { ...c, held: true } : c);
  }
  // Whether the company knows a way it can take now from where the drop comes down back to where it goes from, through
  // no place it dreads: by the ways it knows from there, or by one both ways between the two it knows from here (the
  // rough wall beside the chute, climbed with a rope).
  static leaves(campaign: CampaignView, to: string, back: string): boolean {
    const way = KnownWays.way(campaign, to, id => id === back, { able: true });
    if (way) { return !way.legs.some(l => Guarded.dreaded(campaign, l.to)); }
    return (KnownWays.graph(campaign).get(back) ?? []).some(w => w.to === to && !w.oneWay && w.status === 'open');
  }
  // Whether a way through these places, one after another, goes over such a snare or down such a drop: the page there
  // would not lead on, so none leads on toward there either (OR-11690).
  static on(campaign: CampaignView, places: readonly string[]): boolean {
    return this.fells(campaign, places)
      || this.each(campaign, places, (w, from) => w.oneWay && !this.leaves(campaign, w.to, from));
  }
  // Whether it goes in among dwellers the company reckons could end it (Guarded.dreaded), or into a site whose first
  // fights are each beyond it (Guarded.warded: OR-12562), or over such a snare.
  static shuns(campaign: CampaignView, places: readonly string[]): boolean {
    return this.fells(campaign, places) || this.among(campaign, places).answer();
  }
  // Whether it goes in among such dwellers or into such a site, as a question of all of them at once.
  static among(campaign: CampaignView, places: readonly string[]): OpenQuestion {
    return OpenQuestion.some(places.slice(1)
      .flatMap((p, i) => [Guarded.dread(campaign, p), Guarded.ward(campaign, p, places[i])]));
  }
  // A room next to a place whose fight its row would ask of again (Guarded.dreading), or that lies over such a snare or
  // down such a drop.
  static dreading(campaign: CampaignView, from: string, to: string): string | undefined {
    return Guarded.dreading(campaign, to) ?? (this.on(campaign, [from, to]) ? to : undefined);
  }
  static refused(campaign: CampaignView, from: string, to: string): boolean {
    return Guarded.refused(campaign, to) || this.fells(campaign, [from, to]);
  }
  // Whether it goes over a snare that would fell any of the company who went first, and that they can do nothing to.
  static fells(campaign: CampaignView, places: readonly string[]): boolean {
    const { creatures, partyIds } = campaign.readout;
    const most = creatures.filter(c => partyIds.includes(c.id)).reduce((hp, c) => Math.max(hp, c.state.hp), 1);
    return this.each(campaign, places, w => (w.harm ?? 0) >= most
      && !(w.snare && this.eased(campaign, w.snare)));
  }
  // Whether it goes over a snare they can do nothing to, whatever its harm, nor have still to be told of:
  // crossed at a risk, or not at all.
  static risked(campaign: CampaignView, places: readonly string[]): boolean {
    return this.each(campaign, places, w => !!w.snare && !this.eased(campaign, w.snare, false));
  }
  private static eased(campaign: CampaignView, snare: string, known = true): boolean {
    const at = WayBars.opening(campaign, campaign.playerActor ?? 'party', snare);
    return !!at?.able || (!known && !!at?.untold);
  }
  // Whether, of the places, one follows another by such ways alone.
  private static each(campaign: CampaignView, places: readonly string[], such: (w: WayInfo, from: string) => boolean):
    boolean {
    const graph = KnownWays.graph(campaign);
    return places.slice(1).some((to, i) => {
      const ways = (graph.get(places[i]!) ?? []).filter(w => w.to === to);
      return ways.length > 0 && ways.every(w => such(w, places[i]!));
    });
  }
}
