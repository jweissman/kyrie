import type { PlaySession } from '../../src/session/play-session';
import type { Fighter } from '../../src/model';
import { LevelDrain } from '../../src/rules/level-drain';
import { QuantityStaging, type Stager } from './staging';

// The company's hurts between expeditions, tended at the shrine as a player reading the sheet tends them
// (QuantityExpeditions.prepare).
// Hurt is what the page shows of it, the hit points against the most each can have as they stand (campaign.fighters,
// the page's own members): one the dead have drained of a level is whole at fewer. Read against the body's own most,
// s0's Wenna, touched by the mourners on the third expedition, had been eighteen of twenty-five for good. She slept
// four nights before each of the last two, was no better for any, and went down to turn back at the second room as too
// hurt to go in on what was heard there, a hundred and thirty coin in her purse (OR-11920).
// And what no night mends, the sheet says, is mended by "a restoration at a temple": asked of the shrine's priest where
// the purse holds the price.
export class QuantityCare {
  static readonly shrine = 'region__s1_shrine';
  // Those of the company still standing, as the page shows them.
  static standing(s: PlaySession): Fighter[] { return s.campaign.fighters.filter(f => f.hp > 0); }
  // Whether any of the company still standing is hurt: one fallen below is not hurt, and had held the company at the
  // mouth on every expedition after (s1, the mine's crossing).
  static hurt(s: PlaySession, below = 1): boolean { return this.standing(s).some(f => f.hp < f.maxHp * below); }
  // Whether everyone of the company standing is at three quarters or more (or at so much).
  static whole(s: PlaySession, part = 0.75): boolean { return !this.hurt(s, part); }
  // Whether any of the company lies senseless (no hit points), and not dead.
  static senseless(s: PlaySession): boolean {
    return s.campaign.fighters.some(f => f.hp <= 0 && !f.statuses.some(x => x.id === 'slain'));
  }
  // Whether any of them is drained of a level, and the purse holds what the town asks to give it back.
  static restorable(s: PlaySession): boolean {
    const w = s.campaign.world, gold = w.number({ kind: 'call', name: 'quantity', args: ['party', 'gold'] });
    return s.campaign.fighters.some(f => LevelDrain.levels(f.statuses) > 0)
      && w.related('serviceOf').some(r => r.args[1] === 'restoring' && w.related('offers').some(o => o.args[1] === r.args[0]
        && w.one('at', o.args[0]!) === this.shrine) && w.number({ kind: 'call', name: 'fee', args: [r.args[0]!] }) <= gold);
  }
  // Hurt, drained, or ready for a level (a night under a roof, as the sheet says: QuantityStaging.rising), the shrine.
  static async tend(s: PlaySession, d: Stager): Promise<void> {
    if (!this.hurt(s) && !QuantityStaging.rising(s) && !this.senseless(s) && !this.restorable(s)) { return; }
    await d.walk(s, this.shrine);
    // One lying senseless is tended first, the shrine's healing else their wounds bound, never laid down to rest as
    // they are: a rest may end them (OR-683; s4's Wenna, felled in the adit's vent and carried home, had died on the
    // shrine's pallet and ended the life at its second return).
    for (const v of ['take_healing(', 'bind_wounds(', 'bind_again(']) { if (this.senseless(s)) { await this.does(s, d, v); } }
    if (this.restorable(s)) { await this.does(s, d, 'take_restoration('); }
    // Without the coin for a pallet, the keep worked for, else a night slept rough (OR-1392's measure: a company
    // come home poor and hurt had turned back at the mouth three times running).
    // The keep worked for is a bed on the house, taken as offered (OR-1890: s7's company, its keep worked and its
    // bed never taken, could neither pay nor work again, and stood at the stair on 3 of 14 twice).
    for (const v of ['take_lodging(', 'work_keep(', 'take_lodging_guest(', 'take_lodging(', 'camp(', 'rest']) {
      if (!this.hurt(s) && !QuantityStaging.rising(s)) { break; }
      await this.does(s, d, v);
    }
  }
  // The first of the page's rows whose command begins so, done.
  private static async does(s: PlaySession, d: Stager, verb: string): Promise<void> {
    const id = d.ids(s).find(x => x.startsWith(verb));
    if (id) { await d.act(s, id); }
  }
}
