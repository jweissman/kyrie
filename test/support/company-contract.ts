import { ModuleWriter, type World } from 'kyr-lang';
import type { Campaign } from '../../src/campaign/campaign';
import type { ExchangeLine } from '../../src/presentation/narrator';
import { ProcessNeeds } from '../../src/process/process-needs';
import type { ToldBreach } from './told-contract';

// The telling's contract for who goes with the company (OR-10870; impatient-presser-v3-4, P88: Gilbert Thorne, led out
// of the old workings, stood on every page to the foot of the stair, and after a flight on none, with no line saying
// so). Whoever went with it as the turn before ended (travelsWith, or following it from where it stood) goes with it
// still, or a line drawn says otherwise: one that carries their parting (ActConsequence parted), the voice's of their
// parting (CampaignEvent.voiced), one made from the act or the rule that wrote it (ExchangeLine.source), or from a rule
// that waits on their coming home (a boy brought back, and his mother taking him in), or their death. Read from the
// world, never from the page's people.
export class CompanyContract {
  private along?: ReadonlySet<string>;
  turn(c: Campaign, told: readonly ExchangeLine[], act: string): ToldBreach[] {
    const was = this.along, now = CompanyContract.with(c.world, c.playerActor ?? '');
    this.along = now;
    return [...was ?? []]
      .filter(who => !now.has(who) && !this.dead(c.world, who) && !CompanyContract.said(c, who, told))
      .map(who => ({ kind: 'untold' as const, act, change: `${who} went with the company and does not now, unsaid`,
        telling: told.map(l => l.text) }));
  }
  static with(w: World, company: string): Set<string> {
    const here = w.one('at', company), of = (r: string) => w.relates(r) ? w.related(r).filter(f => f.args[1] === company)
      .map(f => f.args[0]!) : [];
    // On its way between places, the company and whoever follows it are nowhere: with it still.
    return new Set([...of('travelsWith'), ...of('following').filter(who => w.one('at', who) === here)]);
  }
  private dead(w: World, who: string): boolean {
    return w.relates('dead') && w.test(ModuleWriter.call('dead', who));
  }
  private static said(c: Campaign, who: string, told: readonly ExchangeLine[]): boolean {
    const wrote = new Set(told.flatMap(l => l.source ? [l.source] : []));
    const moves = (x: { call: { name: string; args: string[] } }) => ['travelsWith', 'following', 'at']
      .includes(x.call.name) && (x.call.args[0] === who || !c.module.entities.some(e => e.id === x.call.args[0]));
    const voiced = (c.history.at(-1)?.voiced ?? []).filter(v => v.kind === 'part' && v.actor === who).map(v => v.text);
    return told.some(l => voiced.includes(l.text) || l.consequences?.some(o => o.kind === 'parted' && o.who === who))
      || (c.module.rules ?? []).some(r => wrote.has(`rule:${r.id}`) && (r.effects.some(moves)
        || ProcessNeeds.reads(r.when).some(x => x.name === 'cameHome' && x.args[0] === who)))
      || c.module.actions.some(a => wrote.has(`act:${a.id}`) && [...a.success, ...a.failure].some(moves));
  }
}
