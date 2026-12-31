import type { Offered, Said } from '../../src/cli/runner';
import type { Campaign } from '../../src/campaign/campaign';
import { Undertakings } from '../../src/presentation/undertakings';

// The gold followed, turn by turn (the trust contract: the gold stays continuous to its destination; OR-5903). On s0
// the road south to Thackrow had been gold past the deserters' toll, charted as "Open the map"; the map opened over it
// marked nothing, and the life following the gold was left to the fight, which wiped it. A walk's harness had paid the
// toll for it, and nothing else read the contract there. Read of every act a gold-follower takes in the aim's gold,
// with the aim it was taken for still followed after: four breaches, each said by the turn.
//   dead:  the act led to a turn with nothing in the aim's gold and nothing said of what stands (a frontier): a map
//          opened that marks no journey, a talk with nothing in it;
//   loop:  the same gold act at the same place a third time for one aim: the gold going round;
//   grave: a fight in the aim's gold that the page reckons could be lost (its aside says so);
//   lost:  following the gold, the company was wiped.
// judged: the turns that would have been dead had they no gold. Until 30 December every turn amid the aim's site was
// excused, and every one whose aim gave way to another: on the walks to the provinces that was every act, and with the
// gold taken off the page the census said it went on (OR-13829). A census of this asks that it judged something.
export class GoldPath {
  readonly breaches: string[] = [];
  judged = 0;
  private readonly taken = new Map<string, number>();
  private before?: { aim: string; act: string; label: string; at?: string };
  constructor(private readonly campaign: Campaign) {}
  // As another has read it so far, for a copy of its life.
  as(of: GoldPath): void {
    this.breaches.push(...of.breaches); this.judged = of.judged;
    for (const [key, n] of of.taken) { this.taken.set(key, n); }
  }
  // The gold as the turn offers it, read before an act is taken (that act, whether it is the gold, and the aim).
  offered(rows: readonly Offered[], act: string, at: string | undefined): void {
    const aim = Undertakings.followed(this.campaign)?.id, gold = rows.filter(x => x.aspects.includes('undertaking'));
    for (const g of gold.filter(x => x.aside)) { this.breaches.push(`grave: ${g.label} in gold at ${at}: ${g.aside}`); }
    const own = gold.find(x => x.id === act);
    this.before = aim && own ? { aim, act, label: own.label, ...at ? { at } : {} } : undefined;
  }
  // What came of it: the turn now, its rows, and whether the company is gone.
  after(s: Said, rows: readonly Offered[], wiped: boolean): void {
    const was = this.before;
    this.before = undefined;
    if (!was) { return; }
    const turn = `${was.label} at ${was.at}`;
    if (wiped) { this.breaches.push(`lost: ${turn}: the company wiped following the gold`); return; }
    const key = `${was.aim} ${was.at} ${was.act}`, n = (this.taken.get(key) ?? 0) + 1;
    this.taken.set(key, n);
    if (n === 3) { this.breaches.push(`loop: ${turn}: taken in gold a third time for one aim`); }
    // The aim met or let go, and none followed since: its gold is done. Another followed has its own.
    // Nor where the company is set upon (the fight first, as the page draws it), nor amid the aim's site with
    // something there to explore, or a grave choice to make, which serve it (RunnerAmid, PL-23; RunnerWalk.stranded).
    const serves = s.amid && rows.some(x => x.aspects.includes('exploration') || x.marks.includes('grave'));
    if (!Undertakings.followed(this.campaign) || s.end || s.moment === 'fight' || serves || this.setUpon()) { return; }
    this.judged++;
    const gold = rows.some(x => x.aspects.includes('undertaking') || x.opens?.some(k => k.aspects.includes('undertaking')));
    if (!gold && s.going?.kind !== 'frontier') {
      this.breaches.push(`dead: ${turn}: nothing in gold after it${s.moment === 'inspect' ? ' (the map, or a lens)' : ''}`);
    }
  }
  private setUpon(): boolean {
    const w = this.campaign.world, actor = this.campaign.playerActor ?? 'party';
    return w.relates('assails') && w.related('assails').some(f => f.args[1] === actor);
  }
}
