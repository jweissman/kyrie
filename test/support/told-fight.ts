import { ModuleWriter } from 'kyr-lang';
import type { Campaign, CampaignEvent } from '../../src/campaign/campaign';
import type { ExchangeLine } from '../../src/presentation/narrator';
import type { PlayerSnapshot } from '../../src/presentation/player-view';
import { FightChange } from '../../src/fight-change';
import { Advancement } from '../../src/rules/advancement';
import type { ToldBreach } from './told-contract';

// The telling's contract for what a fight and the body do (OR-10180..OR-10185, the impatient presser's run of 26
// December, impatient-presser-v3-1), held by the record, never by the words of the line that tells it:
// - lie: a fight said won "without a wound" whose record holds a wound to the company, healed or not (FightChange);
//   and an onslaught told ("comes at you to drive you off") by one that, after the turn, neither fought the company
//   nor stands where it is: a charge the world never made (P141: the bear, run from);
// - untold: a level earned by the turn's experience, its threshold crossed, with no line in the flow saying it (P96-
//   P125: past a thousand, no word); and goods of the company's other than its coin spent with only the log's update
//   to say so (P68, P134: rations eaten unremarked: the update is the log's and the Book's, never the flow's).
export class ToldFight {
  static breaches(c: Campaign, event: CampaignEvent, lines: readonly ExchangeLine[],
    at: { snapshot: PlayerSnapshot; after: PlayerSnapshot }): ToldBreach[] {
    const flow = lines.filter(l => !l.update), telling = flow.map(l => l.text), act = event.action;
    const out = [...this.unhurt(c, event, telling).map(change => ({ kind: 'lie' as const, act, change, telling })),
      ...this.charged(c, event, telling).map(change => ({ kind: 'lie' as const, act, change, telling })),
      ...this.levelled(event, telling, at).map(change => ({ kind: 'untold' as const, act, change, telling })),
      ...this.updated(lines).map(change => ({ kind: 'untold' as const, act, change, telling }))];
    return out;
  }
  // Won without a wound, said where the record has one of the company wounded.
  static unhurt(c: Campaign, event: CampaignEvent, telling: readonly string[]): string[] {
    const ours = c.readout.partyIds;
    if (!FightChange.wounded(event.combat, ours)) { return []; }
    const said = event.combat.some(e => e.type === 'end' && e.unhurt) || telling.some(t => /without a wound/.test(t));
    return said ? ['the fight said won without a wound; the record has the company wounded'] : [];
  }
  // An onslaught told, by one neither fought in the turn nor standing where the company does after it.
  static charged(c: Campaign, event: CampaignEvent, telling: readonly string[]): string[] {
    const w = c.world, here = w.one('at', c.playerActor ?? 'party');
    return (event.perceptions ?? []).flatMap(p => {
      const g = /^temper_(?:closes|defends|springs)@([^,]+),/.exec(p.id)?.[1];
      if (!g || !telling.includes(p.text)) { return []; }
      // Fought in it, or in the fight it drew the company into after it (the attack it was drawn into, its own event).
      const after = c.history.indexOf(event), turn = after < 0 ? [event] : c.history.slice(after);
      const fought = turn.some(x => x.combat.some(e => [('actor' in e ? e.actor : ''), ('target' in e ? e.target : '')]
        .some(id => id === g || id.startsWith(`${g}_`))));
      return fought || (here && w.test(ModuleWriter.call('at', g, here))) ? []
        : [`${g}'s onslaught told ("${p.text}"); it neither fought the company nor stands where it is`];
    });
  }
  // A threshold crossed by the turn's experience, and no line in the flow saying the level waits or is taken.
  static levelled(event: CampaignEvent, telling: readonly string[],
    at: { snapshot: PlayerSnapshot; after: PlayerSnapshot }): string[] {
    const said = telling.some(t => /ready for level|reaches level/.test(t));
    return at.after.party.flatMap(m => {
      const was = at.snapshot.party.find(p => p.id === m.id), next = was && Advancement.threshold(was.level + 1);
      return was && next && was.experience < next && m.experience >= next && !said && event.combat.some(e =>
        e.type === 'gain' && e.target === m.id) ? [`${m.name}'s level ${was.level + 1} earned, no line saying it`] : [];
    });
  }
  // Goods other than coin spent, told only by an update (the log's, not the flow's).
  static updated(lines: readonly ExchangeLine[]): string[] {
    const flow = new Set(lines.filter(l => !l.update).flatMap(l => l.consequences ?? []));
    return lines.filter(l => l.update).flatMap(l => (l.consequences ?? []).flatMap(o => 'of' in o && o.kind === 'spent'
      && !/(^|__)gold$/.test(o.of) && !flow.has(o) ? [`${o.quantity} ${o.name} spent, told only in the log`] : []));
  }
}
