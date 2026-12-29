import type { Battle } from '../../src/battle';
import type { CampaignView } from '../../src/campaign-view';
import type { CombatController } from '../../src/session/play-session';
import { Foregone } from '../../src/ui/foregone';
import { ScreenModel } from '../../src/ui/screen-model';

// Which of a command's fights the page puts to its player, in their order: the page's own rule (Foregone), asked at
// each one's first turn. The gold-follower fights as the page's "let them fight" does, whatever the page asks.
export class PagePut {
  private readonly put: boolean[] = [];
  private readonly seen = new WeakSet<Battle>();
  constructor(private readonly campaign: CampaignView) {}
  readonly watching = (how: CombatController, command: string): CombatController => this.asked.bind(this, how,
    new Foregone(ScreenModel.build(this.campaign), command, this.whose));
  // Those since it was last asked.
  taken(): boolean[] { return this.put.splice(0); }
  private readonly whose = () => this.campaign;
  private asked(how: CombatController, page: Foregone, battle: Battle): ReturnType<CombatController> {
    if (!this.seen.has(battle)) { this.seen.add(battle); this.put.push(!page.through(battle, false)); }
    return how(battle);
  }
}
