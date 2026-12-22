import type { CampaignView } from '../campaign-view';
import type { Screen } from './screen-types';
import type { Told } from './narrator';
import { GlanceLines } from './glance-lines';

// The ways from here to a place the act just done told of by name (OR-8006: "Look up at the hill" says the hill-path
// starts behind the houses, and its way had stood eighteenth of twenty-one past the four): read from what the act's
// author wrote it says (its report, its references the places it names), never from the words as they came out. The
// place's question leads its ways with them (PlaceQuestion.standing); the four are the offer's, as ever.
export class TellingPoints {
  // As the glance holds them: none said where there are none.
  static said(campaign: CampaignView, screen: Screen, told: Told | undefined): { pointed?: string[] } {
    const pointed = this.of(campaign, screen, told);
    return pointed.length ? { pointed } : {};
  }
  static of(campaign: CampaignView, screen: Screen, told: Told | undefined): string[] {
    if (!told || told.moved || told.event.result !== 'success') { return []; }
    const report = campaign.operator(told.event.action)?.report;
    const named = new Set(report ? GlanceLines.named(report) : []);
    return named.size ? screen.exits.filter(e => !e.crosses && named.has(e.destination.id)).map(e => e.id) : [];
  }
}
