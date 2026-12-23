import type { Campaign } from '../../src/campaign/campaign';
import type { CampaignEvent } from '../../src/record/command-event';
import type { Screen } from '../../src/presentation/screen-types';
import type { PlayerSnapshot } from '../../src/presentation/player-view';
import type { ExchangeLine } from '../../src/presentation/narrator';
import { Narrator } from '../../src/presentation/narrator';
import { ActionFeedbackView } from '../../src/presentation/action-feedback';
import { ToldConsequences } from '../../src/presentation/told-consequences';
import { SceneTold } from '../../src/frame/scene-told';
import type { ToldBreach } from './told-contract';

// The telling's contract read from what every client draws (OR-10304), not from the narrator's line list: each
// consequence the engine tells in the flow (ToldConsequences, never an update of the log's) is carried by a line the
// scene draws (SceneTold.drawn: what came of what was done, less what the glance leaves to a deliberate look). A
// command is told by its last part (a fight met after the act or after another fight: its prelude), so what each part
// came to is held to the last part's telling as drawn. The told walk had read each part's own lines, which no page
// draws: a level earned at the slump's fall and the last ration eaten on coming into the Delvers' hall stood in them
// and on no page (impatient-presser-v3-3, P107, P115).
export class ToldDrawn {
  static breaches(c: Campaign, at: { from: number; snapshot: PlayerSnapshot; screen: Screen }): ToldBreach[] {
    const units = this.units(c.history.slice(at.from));
    return units.flatMap((unit, i) => {
      const last = unit.at(-1)!, drawn = i === units.length - 1 ? this.drawn(c, last, at)
        : this.lines(c, last, at);
      const carried = new Set(drawn.flatMap(l => (l.consequences ?? []).map(o => JSON.stringify(o))));
      const telling = drawn.map(l => l.text);
      return unit.flatMap(event => ToldConsequences.lines(c, event).filter(l => !l.update)
        .filter(l => l.consequences.some(o => !carried.has(JSON.stringify(o))))
        .map(l => ({ kind: 'untold' as const, act: event.action, change: `told by the engine, drawn by no client: ${l.text}`,
          telling })));
    });
  }
  // The turn's commands: each event and the parts that go on from it (a fight met after it, its prelude).
  static units(events: readonly CampaignEvent[]): CampaignEvent[][] {
    const out: CampaignEvent[][] = [];
    for (const e of events) {
      if (e.prelude && out.length) { out.at(-1)!.push(e); } else { out.push([e]); }
    }
    return out;
  }
  // The command's telling as the scene draws it after the turn.
  private static drawn(c: Campaign, event: CampaignEvent, at: { snapshot: PlayerSnapshot; screen: Screen }):
    ExchangeLine[] {
    const leaf = this.leaf(c, event, at);
    return SceneTold.drawn(SceneTold.of({ screen: at.screen, leaf, subjects: [] }));
  }
  // An earlier command of the turn (a journey's leg), by its own telling, less what its glance holds for a look.
  private static lines(c: Campaign, event: CampaignEvent, at: { snapshot: PlayerSnapshot; screen: Screen }):
    ExchangeLine[] {
    const leaf = this.leaf(c, event, at), unsaid = new Set(leaf.glanced?.unsaid ?? []);
    return (leaf.exchange?.lines ?? []).filter(l => !unsaid.has(l.text));
  }
  private static leaf(c: Campaign, event: CampaignEvent, at: { snapshot: PlayerSnapshot; screen: Screen }) {
    const feedback = ActionFeedbackView.read(c, event, at.snapshot);
    const moved = !!at.snapshot.location && at.snapshot.location.id !== at.screen.place.id;
    return Narrator.leaf(c, at.screen, { event, feedback, moved });
  }
}
