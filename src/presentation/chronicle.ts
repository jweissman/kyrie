import { Beginnings } from './beginnings';
import type { Names } from './known-names';
import type { CampaignView } from '../campaign-view'; import type { CampaignEvent } from '../record';
import { type Change, ModuleWriter, ObservationText } from 'kyr-lang';
import { CombatPresenter } from './combat-presenter';
import { Spoken } from './spoken';
import { VisitedPlaces } from './visited-places';
import { Fought } from './fought';
import type { ChronicleEntry } from './player-view';

// What has happened, as the company has it: what it did, what it saw others do, the deadlines come and what it
// noticed, told from the campaign's log (PlayerView.chronicle keeps it for each state of the game).
export class Chronicle {
  private static change(change: Change, labels: Names): string {
    const call = { ...change.call, args: change.call.args.map(id => labels.get(id) ?? id) };
    return ModuleWriter.change({ ...change, call } as Change);
  }
  // Rebuilt from the authoritative event log, so it is identical after save/restore and in every host.
  static of(campaign: CampaignView, actor: string, labels: Names): ChronicleEntry[] {
    const entries: ChronicleEntry[] = [];
    const at = new Map(Beginnings.of(campaign.module));
    // Drawn as fighters only the creatures some fight of the log names (see Fought).
    const names = Fought.told(campaign, campaign.history);
    const deadlines = campaign.installations.filter(m => m.deadline !== undefined);
    let previous = 0;
    const perceived = new Set<string>();
    for (const event of campaign.history) {
      entries.push(this.playerEntry(campaign, event, previous, { labels, names }));
      VisitedPlaces.moves(campaign.changed(event), at, actor);
      const here = at.get(actor);
      for (const decision of event.npc ?? []) {
        const before = at.get(decision.actor);
        VisitedPlaces.moves(campaign.changed(decision), at);
        // What the company saw as it happened, as the runtime decided then; a game kept before that, by where the
        // company was.
        const seen = decision.seen ?? (!!here && (before === here || at.get(decision.actor) === here));
        for (const told of seen ? this.saw(campaign, event, decision) : []) { entries.push(told); }
      }
      VisitedPlaces.moves(campaign.changed(event), at);
      for (const m of deadlines.filter(m => m.deadline! > previous && m.deadline! <= event.elapsed)) {
        entries.push({ at: m.deadline!, kind: 'world', detail: [],
          text: `Deadline reached: ${m.pressures.map(id => labels.get(id) ?? id).join(', ')} (${m.name})` });
      }
      // The chronicle is what happened; what places and people look like is the scene's to tell.
      for (const o of (event.perceptions ?? []).filter(p => p.kind !== 'observation')) {
        if (!perceived.has(`${o.id}:${o.text}`)) {
          perceived.add(`${o.id}:${o.text}`);
          entries.push({ at: event.elapsed, kind: o.kind, text: o.text, detail: [] });
        }
      }
      previous = event.elapsed;
    }
    return entries;
  }
  // What the company saw others do in the hours after one and up to another, of the log's last events alone: an act's
  // telling asks it of the act, and had the whole log told over for it at every one (OR-13571). Read of the whole where
  // an event is of a game kept before the runtime said what was seen: only that tells where the company was.
  static witnessed(campaign: CampaignView, { elapsed: after }: { elapsed: number },
    { elapsed: until }: { elapsed: number }): ChronicleEntry[] {
    const out: ChronicleEntry[][] = [];
    for (let i = campaign.history.length - 1; i >= 0; i--) {
      const event = campaign.history[i]!;
      if (event.elapsed <= after) { break; }
      if (event.npc?.some(d => d.seen === undefined)) {
        out.splice(0, out.length, this.of(campaign, campaign.playerActor ?? 'party', new Map())); break;
      }
      out.unshift((event.npc ?? []).flatMap(d => d.seen ? this.saw(campaign, event, d) : []));
    }
    return out.flat().filter(e => e.kind === 'npc' && e.at > after && e.at <= until);
  }
  // What somebody was seen to do, told in its author's words or not at all: an act with none had been told by its
  // label, the player's imperative under whoever did it ("The raiding party: Fall on You", UNT-108, NP-13); what it
  // changed is the scene's to show. An undertaking obstructed is told by what came of it, if its author said, and not
  // as done.
  private static saw(campaign: CampaignView, event: CampaignEvent, decision: NonNullable<CampaignEvent['npc']>[number]):
    ChronicleEntry[] {
    const act = campaign.operator(decision.action), told = decision.goal === 'obstructed' ? act?.otherwise : act?.seen;
    return told ? [{ at: decision.elapsed ?? event.elapsed, kind: 'npc',
      text: ObservationText.render(told, campaign.world), detail: [] }] : [];
  }
  private static playerEntry(campaign: CampaignView, event: CampaignEvent, previous: number, { labels, names }: {
    labels: Names; names: Parameters<typeof CombatPresenter.format>[1]; }): ChronicleEntry {
    const action = campaign.operator(event.action);
    const declared = action ? (event.result === 'success' ? action.success : action.failure) : [];
    return { at: previous, kind: 'player',
      text: `${action?.name ?? event.action}${event.result === 'failure' ? ' — failed' : ''}`,
      detail: [...Spoken.told(campaign, event, labels), ...event.combat.map(c => CombatPresenter.format(c, names)),
        ...(campaign.module.observations?.length ? [] : declared.map(change => this.change(change, labels)))] };
  }
}
