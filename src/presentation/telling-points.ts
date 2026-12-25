import { GlanceLines } from './glance-lines';
import type { GlancePage } from './glance-page';

type Told = Pick<GlancePage, 'campaign' | 'screen' | 'told'>;

// The ways from here to a place the act just done told of by name (OR-8006: "Look up at the hill" says the hill-path
// starts behind the houses, and its way had stood eighteenth of twenty-one past the four): read from what the act's
// author wrote it says (its report, its references the places it names), never from the words as they came out. The
// place's question leads its ways with them (PlaceQuestion.standing); the four are the offer's, as ever.
export class TellingPoints {
  // As the glance holds them: none said where there are none.
  static said(page: Told): { pointed?: string[] } {
    const pointed = this.of(page);
    return pointed.length ? { pointed } : {};
  }
  private static of({ campaign, screen, told }: Told): string[] {
    if (!told || told.moved || told.event.result !== 'success') { return []; }
    const report = campaign.operator(told.event.action)?.report;
    const named = new Set(report ? GlanceLines.named(report) : []);
    return named.size ? screen.exits.filter(e => !e.crosses && named.has(e.destination.id)).map(e => e.id) : [];
  }
}
