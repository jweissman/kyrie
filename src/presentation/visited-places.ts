import { Beginnings } from './beginnings';
import { PlayerRevision } from './player-revision';
import { ToldPlaces, type CampaignEvent } from '../record';
import type { CampaignView } from '../campaign-view';
import { EntityIndex, Spatial, Delta, type WorldDelta } from 'kyr-lang';

interface Account { visited: ReadonlySet<string>; told: ReadonlyMap<string, string | undefined>;
  entered: { of: number; areas: Set<string> } }
interface Deck { vessel: string; site: string }
// Where a company has been, from the event log: kept per log and read on from where the last reading stopped.
export class VisitedPlaces {
  // Where the company has been: its first place, and every place the log moves it to, read from where the last
  // reading stopped (and from the start again if the log was cut back or its last entry rewritten).
  private static readonly travels = new WeakMap<readonly CampaignEvent[],
    { actor: string; read: number; last?: CampaignEvent; at: Map<string, string>; visited: Set<string>;
      came: number; told: Map<string, string | undefined>; entered: { of: number; areas: Set<string> };
      version: number; trail: string[] }>();
  // Each state of any company's travels, by a number no other has had.
  private static versions = 0;
  static of(campaign: CampaignView, actor: string): Set<string> {
    return new Set(this.account(campaign, actor).visited);
  }
  // A place, and the town or site it is in: not the wild country they lie in.
  static areas(byId: Parameters<typeof Spatial.ancestry>[0], place: string): string[] {
    return Spatial.ancestry(byId, place)
      .filter((e, i) => i === 0 || !['region', 'plane', 'wilderness'].includes(e.space!.kind)).map(e => e.id);
  }
  // Whether the company has been in a place, or anywhere in the town or site it is in.
  static within(campaign: CampaignView, place: string): boolean {
    const byId = EntityIndex.of(campaign.module.entities).byId;
    const { visited, entered } = this.account(campaign, campaign.playerActor!);
    // The places visited only grow: read again as they do.
    if (entered.of !== visited.size) {
      entered.of = visited.size;
      for (const id of visited) { for (const area of this.areas(byId, id)) { entered.areas.add(area); } }
    }
    return this.areas(byId, place).some(id => entered.areas.has(id));
  }
  // Whether a place is a town the company has stood anywhere in: come to by its gate, it is known before its heart has
  // been walked to (OR-13419).
  static town(campaign: CampaignView, id: string): boolean {
    return EntityIndex.of(campaign.module.entities).byId.get(id)?.space?.kind === 'settlement' && this.within(campaign, id);
  }
  // Directions become leads on the next move. A command's places are recorded after
  // it is committed, so consume only completed visits, never the command just added.
  static account(campaign: CampaignView, actor: string): Account {
    const t = this.logged(campaign, actor), at = campaign.supposed;
    // Where it is only supposed to have come is added for that reading of it alone, and never to what is kept.
    return !at || t.visited.has(at) ? t
      : { told: t.told, visited: new Set([...t.visited, at]), entered: { of: 0, areas: new Set() } };
  }
  // What a reading is kept by, where it turns on where the company has been: another as soon as it has been somewhere
  // new or been told of somewhere, and where it is supposed to have come since. By how much was done, as it was, every
  // hour waited in one place had the country's ways and its map read again (OR-13587).
  static upTo(campaign: CampaignView): string {
    const { version } = this.logged(campaign, campaign.playerActor!), { supposed } = campaign;
    return `${version}${supposed ? `+${supposed}` : ''}`;
  }
  // The places it has stood in, in their order, each time it came to one (Homecoming).
  static trail(campaign: CampaignView): readonly string[] { return this.logged(campaign, campaign.playerActor!).trail; }
  private static logged(campaign: CampaignView, actor: string):
    Account & { version: number; trail: readonly string[] } {
    const log = campaign.history;
    let t = PlayerRevision.keeping ? this.travels.get(log) : undefined;
    if (!t || t.actor !== actor || log.length < t.read || (t.read > 0 && log[t.read - 1] !== t.last)) {
      t = { actor, read: 0, at: new Map(), visited: new Set(), came: 0, told: new Map(),
        entered: { of: 0, areas: new Set() }, version: ++this.versions, trail: [] };
      if (PlayerRevision.keeping) { this.travels.set(log, t); }
    }
    const known = t.visited.size + t.told.size;
    // Where everything starts, so that a ship that has not yet moved is somewhere (see aboard).
    if (Beginnings.into(t.at, campaign.module).includes(actor)) { t.visited.add(t.at.get(actor)!); }
    const decks = this.decks(campaign);
    for (; t.read < log.length; t.read++) {
      const delta = campaign.changed(log[t.read]!);
      if (Delta.facts(delta, 'at').some(([who]) => who === actor)) {
        for (; t.came < t.read; t.came++) {
          const e = log[t.came]!;
          for (const p of e.places ?? []) { if (!t.told.has(p)) { t.told.set(p, ToldPlaces.by(e, p)); } }
        }
      }
      this.moves(delta, t.at);
      if (t.at.has(actor)) {
        t.visited.add(t.at.get(actor)!);
        if (t.trail.at(-1) !== t.at.get(actor)) { t.trail.push(t.at.get(actor)!); }
      }
      const vessel = decks.length && t.at.has(actor) ? this.aboard(campaign, decks, t.at.get(actor)!) : undefined;
      if (vessel && t.at.has(vessel)) { t.visited.add(t.at.get(vessel)!); }
    }
    t.last = log[t.read - 1];
    // (Both only grow.)
    if (t.visited.size + t.told.size !== known) { t.version = ++this.versions; }
    return t;
  }
  // A ship's decks (decks(vessel, place)): while the company stands on them, wherever she goes it has been (the
  // stations of the Dorothea's passage, each found on the Reach's chart as she makes it: see ChartModel.afloat).
  private static decks(campaign: CampaignView): Deck[] {
    const w = campaign.world;
    return w.relates('decks') ? w.related('decks').map(r => ({ vessel: r.args[0]!, site: r.args[1]! })) : [];
  }
  private static aboard(campaign: CampaignView, decks: Deck[], place: string): string | undefined {
    const line = Spatial.ancestry(EntityIndex.of(campaign.module.entities).byId, place).map(e => e.id);
    return decks.find(d => line.includes(d.site))?.vessel;
  }
  // Who came where and who left where by one command's changes (EventDelta), or only one of them's (who).
  static moves(delta: WorldDelta, at: Map<string, string>, who?: string) {
    for (const c of Delta.named(delta, 'at')) {
      if (c.args.length !== 2 || c.value !== undefined || (who !== undefined && c.args[0] !== who)) { continue; }
      const [one, where] = c.args as [string, string];
      if (c.sign === '+') { at.set(one, where); } else if (at.get(one) === where) { at.delete(one); }
    }
  }
}
