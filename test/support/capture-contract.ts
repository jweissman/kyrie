import { ModuleWriter, type World } from 'kyr-lang';
import type { Campaign } from '../../src/campaign/campaign';
import type { ExchangeLine } from '../../src/presentation/narrator';
import type { ToldBreach } from './told-contract';

// The telling's contract for a company taken (OR-10876, DR-045; careful-reader-v3-8, #89-#97: beaten by Morrow and
// thrown back in the pit, it kept its bow, its armour, the iron bar and the silver, and not a word said why). Read from
// the world, by values: held by someone it was not held by as the turn before ended (captured), it has nothing on it,
// or a line drawn says what it was left; and a line that says its things were taken is true of them.
export class CaptureContract {
  private static readonly things = '\\b[^.!?]*\\b(?:gear|purse|arms|everything|all you|boots|bow|blade|coat|silver)\\b';
  // ("The Weights take you by the arms" takes the company, and nothing of its.)
  private static readonly taking = new RegExp(`\\b(?:took|takes?|taken|strip\\w*|search\\w*)(?! (?:you|them) by )${this.things}`, 'i');
  private static readonly left = new RegExp(`\\b(?:left|leaves?|missed|keep|let you)${this.things}`, 'i');
  private was?: { held: ReadonlySet<string>; has: number };
  turn(c: Campaign, told: readonly ExchangeLine[], act: string): ToldBreach[] {
    const company = c.playerActor ?? '', was = this.was;
    const now = { held: this.held(c.world, company), has: this.has(c, company) };
    this.was = now;
    if (!was || !now.has || [...now.held].every(by => was.held.has(by))) { return []; }
    const telling = told.map(l => l.text), says = (of: RegExp) => telling.some(t => of.test(t));
    const breach = (kind: 'untold' | 'lie', change: string): ToldBreach[] => [{ kind, act, change, telling }];
    return says(CaptureContract.taking) && now.has >= was.has ? breach('lie', 'its things said taken, and every one still carried')
      : !says(CaptureContract.taking) && !says(CaptureContract.left)
        ? breach('untold', 'taken with all it carries still on it, and no word why') : [];
  }
  private held(w: World, company: string): Set<string> {
    return new Set(w.relates('captured') ? w.related('captured').filter(r => r.args[1] === company).map(r => r.args[0]!) : []);
  }
  // How much it has on it: its members' things, and a purse and a store of food, one each.
  private has(c: Campaign, company: string): number {
    const w = c.world, ids = new Set(c.readout.partyIds);
    const things = c.readout.creatures.filter(x => ids.has(x.id))
      .reduce((n, x) => n + (x.state.inventory?.length ?? 0), 0);
    return things + ['gold', 'rations'].filter(of => w.number(ModuleWriter.call('quantity', company, of)) > 0).length;
  }
}
