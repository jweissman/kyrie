import type { PlaySession } from '../../src/session/play-session';
import { DangerSense } from '../../src/presentation/danger-sense';

// OR-8261's trace (QUANTITY_TRACE=<calling>, set by QuantityCallings): each act of a careful life, its trip, the watch,
// where, the act, an attack's forecast before it, and the company's levels and health after it.
export class QuantityTrace {
  static on = false;
  static trip = 0;
  static forecast(s: PlaySession, id: string): string | undefined {
    const group = this.on ? /^attack\(([^,)]+)/.exec(id)?.[1] : undefined;
    return group ? DangerSense.reckon(s.campaign, group)?.text : undefined;
  }
  static said(s: PlaySession, id: string, forecast?: string) {
    if (!this.on) { return; }
    const r = s.campaign.readout, us = r.partyIds.flatMap(x => r.creatures.filter(c => c.id === x));
    const watch = s.campaign.world.number({ kind: 'call', name: 'watch', args: ['clock'] });
    console.log(`trace ${this.trip} w${watch} @${s.campaign.world.one('at', 'party') ?? ''} ${id}${
      forecast ? ` [${forecast}]` : ''} -> ${us.map(c => `${c.name} L${c.base.level} ${c.state.hp}/${c.base.maxHp} `
      + `xp${c.state.experience}`).join(', ')}`);
  }
}
