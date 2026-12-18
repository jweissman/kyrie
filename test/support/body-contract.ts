import { EventDelta } from '../../src/campaign/event-delta';
import { CreatureDelta, type Moved } from '../../src/campaign/creature-delta';
import type { Campaign, CampaignEvent } from '../../src/campaign/campaign';
import type { ActConsequence } from '../../src/campaign/act-consequences';
import type { ExchangeLine } from '../../src/presentation/narrator';
import { Advancement } from '../../src/rules/advancement';
import type { ToldBreach } from './told-contract';

// The telling's contract for what a command did to the company's bodies, read from its delta (CreatureDelta, OR-10221;
// OR-10210), never from snapshots compared after: each of the company's experience or mana moved has its consequence
// (BodyConsequences), told by a line drawn that carries it, or by the part's own events (a gain of it, a fight they
// acted in); a level earned by the experience gained (its threshold crossed) is said in the flow; and the coin moved
// in the company's purses (creatureGold) is the coin its count was told to move (the purse's consequence). Each in
// general, by the delta's names, so that a change of any of them with no line is untold, whatever wrote it.
// And hit points moved by an act outside a fight (creatureHp, OR-10271; careful-reader-v3-6, P107): each with its
// consequence, told by a line carrying it whose words say the amount, or by the part's own last heal or wound to them
// that leaves them where the command did. A fight's are its blows' (ToldContract.wounds).
export class BodyContract {
  static breaches(c: Campaign, event: CampaignEvent, lines: readonly ExchangeLine[]): ToldBreach[] {
    const delta = EventDelta.of(event), party = c.readout.partyIds, act = event.action;
    const telling = lines.map(l => l.text), untold = (change: string) => ({ kind: 'untold' as const, act, change,
      telling });
    const out: ToldBreach[] = [];
    for (const kind of ['experience', 'mana'] as const) {
      const moved = CreatureDelta.moved(delta, kind === 'experience' ? 'creatureXp' : 'creatureMana');
      for (const id of party.filter(x => moved.has(x))) {
        const why = this.told(event, lines, { kind, id, m: moved.get(id)! });
        if (why) { out.push(untold(why)); }
      }
    }
    out.push(...this.levelled(c, event, lines).map(untold), ...this.coin(event, party).map(untold),
      ...this.health(event, lines, party).map(untold));
    return out;
  }
  // Each of the company's hit points moved where the part is no fight, told with its amount.
  static health(event: CampaignEvent, lines: readonly ExchangeLine[], party: readonly string[]): string[] {
    const part = this.part(event);
    if (part.some(e => e.type === 'initiative' || e.type === 'attack' || e.type === 'end')) { return []; }
    return [...CreatureDelta.hp(EventDelta.of(event))].filter(([id]) => party.includes(id)).flatMap(([id, m]) => {
      const amount = m.after - m.before, said = `${id}'s hit points ${m.before} to ${m.after}`;
      const o = (event.consequences ?? []).find(x => x.kind === 'health' && x.who === id && x.amount === amount);
      if (!o) { return [`${said}, in the delta, with no consequence`]; }
      const last = part.findLast(e => (e.type === 'heal' || e.type === 'damage') && e.target === id);
      if (o.handled === 'covered') {
        return last && 'hp' in last && last.hp === m.after && last.visibility !== 'private' ? []
          : [`${said}, covered by no heal or wound of the part`];
      }
      const line = lines.find(l => l.consequences?.includes(o));
      return line?.text.includes(String(Math.abs(amount))) ? [] : [`${said}, told by no line with its amount`];
    });
  }
  // A change of one of them, with its consequence, told by a line carrying it or covered by the part's events.
  private static told(event: CampaignEvent, lines: readonly ExchangeLine[],
    { kind, id, m }: { kind: 'experience' | 'mana'; id: string; m: Moved }): string | undefined {
    const amount = m.after - m.before, said = `${id}'s ${kind} ${m.before} to ${m.after}`;
    const o = (event.consequences ?? []).find(x => x.kind === kind && x.who === id && x.amount === amount);
    if (!o) { return `${said}, in the delta, with no consequence`; }
    if (o.handled === 'told') {
      return lines.some(l => l.consequences?.includes(o)) ? undefined : `${said}, told by no line`;
    }
    const shown = this.part(event).some(e => e.visibility !== 'private' && 'target' in e && e.target === id
      || 'actor' in e && e.actor === id);
    return shown ? undefined : `${said}, covered by no event of the part`;
  }
  // A threshold crossed by the experience gained, and no line in the flow saying the level waits or is taken.
  static levelled(c: Campaign, event: CampaignEvent, lines: readonly ExchangeLine[]): string[] {
    const said = lines.some(l => !l.update && /ready for level|reaches level/.test(l.text));
    const store = c.readout.creatures;
    return [...CreatureDelta.moved(EventDelta.of(event), 'creatureXp')].flatMap(([id, x]) => {
      const level = store.find(k => k.id === id)?.base.level, next = level && Advancement.threshold(level + 1);
      return !said && next && x.before < next && x.after >= next ? [`${id}'s level ${level! + 1} earned, no line saying it`]
        : [];
    });
  }
  // The coin the company's purses moved, against the coin its count was told to move.
  static coin(event: CampaignEvent, party: readonly string[]): string[] {
    const moved = [...CreatureDelta.moved(EventDelta.of(event), 'creatureGold')].filter(([id]) => party.includes(id))
      .reduce((n, [, m]) => n + m.after - m.before, 0);
    const told = (event.consequences ?? []).reduce((n, o: ActConsequence) => 'of' in o && /(^|__)gold$/.test(o.of)
      ? n + (o.kind === 'acquired' ? o.quantity : -o.quantity) : n, 0);
    return moved === told ? [] : [`the company's purses moved ${moved} coin; its count was told to move ${told}`];
  }
  // The part's own events: after the fights told before it (its prelude's).
  private static part(event: CampaignEvent): CampaignEvent['combat'] {
    return event.combat.slice(event.prelude?.onsets?.at(-1)?.fought ?? event.prelude?.fought ?? 0);
  }
}
