import { Companions } from '../process';
import { TalkWeight } from './talk-weight';
import { AimActing } from './aim-acting';
import { Acquainted } from './acquainted';
import type { Reading } from './affordances';
import { AimLeads } from './aim-leads';
import { AimMeans } from './aim-means';
import { AimPlaces } from './aim-places';
import { Alternatives } from './alternatives';
import { Anew } from './anew';
import { CompanyLight } from './company-light';
import { CompanyLodging } from './company-lodging';
import { CompanyRecall } from './company-recall';
import { Deals } from './deals';
import { EmptyBelow } from './empty-below';
import { Givers } from './givers';
import { GlanceLines } from './glance-lines';
import type { GlancePage } from './glance-page';
import { Guarded } from './guarded';
import { Home } from './home';
import { Knowing } from './knowing';
import { Debts } from './debts';
import { Laden } from './laden';
import { Leaves } from './leaves';
import { LightSought } from './light-sought';
import { Perception } from './perception';
import { PlayerFrame } from './player-frame';
import { NightAhead, type Slept } from './night-ahead';
import { Outing } from './outing';
import { PlayerRevision } from './player-revision';
import { RowSets } from './row-sets';
import type { Act, Screen } from './screen-types';
import { TalkingWith } from './talking-with';
import { TownFirst } from './town-first';
import { Undertakings } from './undertakings';
import { WayPast } from './way-past';
import { Wearing } from './wearing';
import { WaysLed, type Aims } from './ways-led'; import { WaysOfAim } from './ways-of-aim';

type Rows = ReturnType<typeof PlayerFrame.of>['rows'];
interface Offered { rows: Rows; schema: Map<string, string>; args: Map<string, string[]> }
// What the rows of a place are read by (Affordances.of): what each does, what the company has done and seen here, what
// the aims name (AimPlaces) and which ways lead there (WaysLed), and what the company needs. A reading: it holds
// nothing back and leads with nothing.
export class GlanceReading {
  // What an author writes to be done with a thing (Change … from … to …), by the rules' kinds of it.
  static readonly changes = ['change_thing', 'change_thing_paying', 'change_thing_spending'];
  static of(page: GlancePage): Reading {
    const { campaign, screen, here } = page, frame = PlayerFrame.of(campaign), args = frame.bound();
    const schema = new Map(frame.rows.map(r =>
      [r.choice.id, r.action.searchPlace ? 'search' : r.action.schema ?? r.action.id]));
    const light = { ...CompanyLight.of(campaign, screen, to => WayPast.light(campaign, here, to)),
      ...LightSought.of(campaign, screen) };
    const aims = this.aims(page, light.sellers);
    return { ...this.done(page, frame.rows), ...this.offered(page, { rows: frame.rows, schema, args }),
      ...this.seen(page), ...this.about(page, aims), ...WaysLed.of(page, aims), ...this.back(page), here,
      needs: { ...this.needs(page, { rows: frame.rows, schema, args }, aims.named), ...light } };
  }
  // What the aims are about: the one followed, those held beside it, and what of the places here has nothing more for
  // the company.
  private static aims(page: GlancePage, sellers: Set<string> | null | undefined): Aims {
    const { campaign, screen, recall } = page;
    // With an aim followed and the dark ahead, nothing to see by: whoever sells a light is the aim's way.
    const seller = screen.aims?.some(a => a.followed) ? sellers : null, named = AimPlaces.of(page, seller);
    const held = AimPlaces.inside(page,
      new Set([...screen.aimed ?? []].filter(id => !named.has(id) && id !== campaign.playerActor)));
    const spent = new Set([...AimLeads.spent(campaign, screen, named)].filter(id => !WaysOfAim.reopened(campaign, id)));
    const by = [...screen.around ?? [], ...screen.destinations ?? []];
    const idle = new Set([...by.map(d => d.id), ...screen.exits.map(e => e.destination.id), ...named, ...held, ...spent]
      // Never idle while the aim followed is unmet where it names, or on its way: twice in Mik's shop without asking
      // him, the gold had gone out of the town for good (the laboratory's lost turns); passed twice over Lowmouth's
      // green, the way out of the general store toward Ironkeep had been nobody's (EX-01's navigational confusion).
      // What it names and has nothing more for now is spent instead (AimLeads.spent).
      // Nor where a light is to be had, with the dark ahead and nothing to see by (see CompanyLight).
      .filter(id => !this.sells(campaign, id, seller ?? undefined)
        && ((recall.idle(id) && !named.has(id)) || spent.has(id))));
    return { named, held, idle };
  }
  private static about(page: GlancePage, aims: Aims) {
    const { campaign, screen } = page, aim = screen.aims?.find(a => a.followed)?.text;
    const coin = Undertakings.waits(campaign).coin, { hand } = page;
    return { ...aim ? { aim } : {}, ...coin ? { coin } : {}, ...aims, holding: AimPlaces.holding(page, aims.named),
      occupied: AimLeads.occupied(campaign, aims.named), ...hand ? { help: hand } : {} };
  }
  // What each row is and does: its kind, whom it binds, what it touches, what it serves.
  private static offered({ campaign, screen }: GlancePage, { rows, schema, args }: Offered) {
    const alternatives = Alternatives.of(rows), touches = new Map(rows.map(r => [r.choice.id,
      new Set((r.action.success ?? []).flatMap(c => c.call?.args ?? []))]));
    return { schema, args, touches, ...alternatives.size ? { alternatives } : {},
      ...AimMeans.kit(campaign, screen, rows, args), authored: Leaves.authored(rows.filter(r =>
        !Knowing.keptShut(campaign, r.action.bindings?.thing)), this.changes, screen),
      serves: Undertakings.serving(campaign, rows), gives: new Set(Givers.of(PlayerFrame.of(campaign)).keys()),
      anew: Anew.of(PlayerFrame.of(campaign)),
      ...RowSets.of(campaign, rows),
      deals: Deals.among(Knowing.worn.bind(Knowing, campaign), schema, args),
      companions: Companions.marked(campaign), ...Home.reading(campaign, screen) };
  }
  // What is here to be seen, and what the last telling pointed to.
  private static seen(page: GlancePage) {
    const { campaign, screen, told, lines: { lived: life, pointed } } = page;
    const here = [...screen.people, ...screen.things].map(t => t.id);
    return { wear: Wearing.fresh(page), sensed: Perception.notes(campaign, page.sensed),
      lairs: Guarded.lairs(campaign, screen.exits),
      opened: Leaves.brought(told, told && campaign.changed(told.event),
        TalkWeight.raised(campaign, page.recall.met)),
      pointed, signs: this.signs(page),
      marvels: Knowing.marvels(campaign, here), ...life ? { life } : {}, ...TalkingWith.of(told),
      ...Acquainted.of(page) };
  }
  // The way back from a danger: out of the site the company is in, toward the nearest place outside it, where there
  // is one; else the way it came (OR-411: back the way it came had led a son at Windtower down into its dead end);
  // but from no more than a warning, never into a dead end, which there is no getting out of but by here (OR-12420).
  private static back(page: GlancePage) {
    const came = page.screen.exits.find(e => e.destination.id === page.recall.came)?.destination.id;
    const back = WaysLed.outOf(page) ?? (came && page.screen.warned && WaysLed.dead(page, came) ? undefined : came);
    return back ? { back } : {};
  }
  private static needs({ campaign, screen }: GlancePage, { rows, schema, args }: Offered,
    named: ReadonlySet<string>) {
    const { expedition: e, party } = screen, night = e.daylight === 'night', weary = !!e.weary;
    const emptied = EmptyBelow.until(PlayerRevision.of(campaign), screen, schema);
    const hurt = new Set(Outing.needing(campaign.playerActor, screen).map(m => m.id));
    const needed = hurt.size > 0 || emptied === 'bed' || party.some(CompanyLodging.grown);
    const { rests, past } = night || weary || needed ? this.late({ campaign, screen }, rows, { schema, needed })
      : { rests: undefined, past: undefined };
    const sale = Laden.of({ campaign, screen }, named), debt = Debts.of({ campaign, screen }), up = !!past && !past.led;
    return { hungry: e.hungry, rations: screen.purse.rations, weary, hurt,
      abed: (night || weary || needed) && !up, ...past ? { past } : {}, ...up ? { rests } : {},
      ...emptied ? { emptied } : {}, ...sale ? { sale } : {}, ...Laden.shut({ campaign, screen }, sale),
      ...debt ? { debt } : {}, night, settled: screen.path.some(p => ['settlement', 'site'].includes(p.kind)),
      open: screen.exits.some(x => !!x.bearing), alone: party.length === 1,
      ...CompanyLodging.needs(campaign, screen, { schema, args, needed, up }), ...CompanyLodging.cold(campaign),
      ...TownFirst.stores({ campaign, screen }) };
  }
  // A bed that would be slept in past the hour the aim followed waits for is no bed to lead to (NightAhead), but for
  // one of them under half their hit points or down, who is mended first whatever it costs (Outing), as is then said.
  private static late(page: Pick<GlancePage, 'campaign' | 'screen'>, rows: Rows,
    { schema, needed }: { schema: Map<string, string>; needed: boolean }):
    { rests: ReadonlySet<string>; past?: Slept } {
    const { campaign, screen } = page;
    const { bed, rests } = NightAhead.past(campaign, rows,
      () => CompanyLodging.bed(campaign, screen, schema, needed).bed), past = bed ?? [...rests.values()][0];
    const low = Outing.needing(campaign.playerActor, screen, false).length > 0;
    return { rests: new Set(rests.keys()), ...past ? { past: { ...past, ...low ? { led: true } : {} } } : {} };
  }
  // What the company has done here: not the aim's step only tried and not come off, whose fresh try is still the step
  // (OR-241; see CompanyRecall.missed).
  // Nor one the aim counts on doing again (AimActing.repeats: a day's hire toward the living's twenty wages, OR-8094).
  private static done({ campaign, screen, recall: r, here }: GlancePage, rows: Rows) {
    const advances = AimLeads.advances(campaign, rows);
    return { ...advances.size ? { advances } : {}, done: new Set(this.commands(screen).filter(c => r.did(here, c)
      && !(advances.has(c) && AimActing.again(campaign, r, here, c)))) };
  }
  private static sells(campaign: GlancePage['campaign'], place: string, sellers: Set<string> | undefined): boolean { // OR-881
    return !!sellers && [...sellers].some(p => CompanyRecall.shop(campaign, p) === place);
  }
  // The signs perceived here not seen before, by whom or what each is of ('' for the place's own).
  private static signs({ campaign, screen, recall }: GlancePage): Map<string, string> {
    const defs = GlanceLines.defs(campaign.module), out = new Map<string, string>();
    for (const o of screen.observed) {
      const def = defs.get(o.id.split('@')[0]!);
      if (def?.aspect !== 'sign' || recall.saw(o.id)) { continue; }
      const present = new Set([...screen.people, ...screen.things].map(t => t.id));
      const whose = GlanceLines.whose(def, o.id, present) ?? '';
      if (!out.has(whose)) { out.set(whose, o.text); }
    }
    return out;
  }
  // Every command the place offers, nested ones too.
  private static commands(screen: Screen): string[] {
    const all = [...screen.people, ...screen.things, ...screen.exits].flatMap(r => r.acts);
    return this.leaves([...all, ...screen.camp, ...screen.unplaced]);
  }
  private static leaves(acts: Act[]): string[] {
    return acts.flatMap(a => [...a.command ? [a.command] : [], ...this.leaves(a.children ?? [])]);
  }
}
