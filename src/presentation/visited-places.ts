import { PlayerRevision } from './player-revision';
import { ToldNames } from '../campaign/told-names';
import { EventDelta } from '../campaign/event-delta';
import type { CampaignView } from '../campaign-view'; import type { CampaignEvent } from '../campaign/campaign';
import { EntityIndex, Spatial, Delta, type WorldDelta } from 'kyr-lang';

interface Deck { vessel: string; site: string }
// Where a company has been, from the event log: kept per log and read on from where the last reading stopped.
export class VisitedPlaces {
  // Where the company has been: its first place, and every place the log moves it to, read from where the last
  // reading stopped (and from the start again if the log was cut back or its last entry rewritten).
  private static readonly travels = new WeakMap<readonly CampaignEvent[],
    { actor: string; read: number; last?: CampaignEvent; at: Map<string, string>; visited: Set<string>;
      came: number; told: Map<string, string | undefined> }>();
  static of(campaign: CampaignView, actor: string): Set<string> {
    return new Set(this.account(campaign, actor).visited);
  }
  // Directions become leads on the next move. A command's places are recorded after
  // it is committed, so consume only completed visits, never the command just added.
  static account(campaign: CampaignView, actor: string): {
    visited: ReadonlySet<string>; told: ReadonlyMap<string, string | undefined>
  } {
    const log = campaign.history;
    let t = PlayerRevision.keeping ? this.travels.get(log) : undefined;
    if (!t || t.actor !== actor || log.length < t.read || (t.read > 0 && log[t.read - 1] !== t.last)) {
      t = { actor, read: 0, at: new Map(), visited: new Set(), came: 0, told: new Map() };
      for (const c of campaign.module.initial) {
        if (c.kind !== 'assert' || c.call.name !== 'at') { continue; }
        // Where everything starts, so that a ship that has not yet moved is somewhere (see aboard).
        t.at.set(c.call.args[0]!, c.call.args[1]!);
        if (c.call.args[0] === actor) { t.visited.add(c.call.args[1]!); }
      }
      if (PlayerRevision.keeping) { this.travels.set(log, t); }
    }
    const decks = this.decks(campaign);
    for (; t.read < log.length; t.read++) {
      const delta = EventDelta.of(log[t.read]!);
      if (Delta.facts(delta, 'at').some(([who]) => who === actor)) {
        for (; t.came < t.read; t.came++) {
          const e = log[t.came]!;
          for (const p of e.places ?? []) { if (!t.told.has(p)) { t.told.set(p, ToldNames.by(e, p)); } }
        }
      }
      this.moves(delta, t.at);
      if (t.at.has(actor)) { t.visited.add(t.at.get(actor)!); }
      const vessel = decks.length && t.at.has(actor) ? this.aboard(campaign, decks, t.at.get(actor)!) : undefined;
      if (vessel && t.at.has(vessel)) { t.visited.add(t.at.get(vessel)!); }
    }
    t.last = log[t.read - 1];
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
