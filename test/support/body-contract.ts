import { EventDelta } from '../../src/record/event-delta';
import { CreatureDelta, type Moved } from '../../src/record/creature-delta';
import type { Campaign } from '../../src/campaign/campaign';
import type { CampaignEvent } from '../../src/record/command-event';
import type { ExchangeLine } from '../../src/presentation/narrator';
import { ToldWitness } from '../../src/record/told-witness';
import { Advancement } from '../../src/rules/advancement';
import { ModuleWriter } from 'kyr-lang';
import type { ToldBreach } from './told-contract';

// The telling's contract for what a command did to the company's bodies, read from its delta (CreatureDelta, OR-10221;
// OR-10210), never from snapshots compared after: each of the company's experience or mana moved has its consequence
// (BodyConsequences), told by a line drawn that carries it, or by the part's own events (a gain of it, a fight they
// acted in); a level earned by the experience gained (its threshold crossed) is said in the flow; and the coin in the
// company's purses is the coin its count says it has, which is what is told of it (the purse's consequence). Each in
// general, by the delta's names, so that a change of any of them with no line is untold, whatever wrote it.
// And hit points moved (creatureHp, OR-10271; careful-reader-v3-6, P107): each with its consequence, told by a line
// carrying it whose words say the amount, or by the part's own last blow, heal or return that leaves them where the
// command did, in a fight or out of one.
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
    out.push(...this.levelled(c, event, lines).map(untold), ...this.coin(c, party).map(untold),
      ...this.health(event, lines, party).map(untold));
    return out;
  }
  // Each of the company's hit points moved, told by a blow or a heal of the record that leaves them so, or by a line
  // with its amount; or by the level that gave them.
  static health(event: CampaignEvent, lines: readonly ExchangeLine[], party: readonly string[]): string[] {
    return [...CreatureDelta.hp(EventDelta.of(event))].filter(([id]) => party.includes(id)).flatMap(([id, m]) => {
      const said = `${id}'s hit points ${m.before} to ${m.after}`, of = event.consequences ?? [];
      const o = of.find(x => x.kind === 'health' && x.who === id && x.left === m.after);
      if (o?.kind !== 'health') {
        return of.some(x => x.kind === 'level' && x.who === id) ? [] : [`${said}, in the delta, with no consequence`];
      }
      if (o.handled === 'covered') {
        return ToldWitness.holds(event, o.witness) ? [] : [`${said}, covered by no heal or wound of the part`];
      }
      const line = lines.find(l => l.consequences?.includes(o));
      return line?.text.includes(String(Math.abs(o.amount))) ? [] : [`${said}, told by no line with its amount`];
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
  // The coin in the company's purses, against the count of it that is told. After the act, not what each moved by: one
  // who joins has their own put by for them (Membership.enlist) and a spec hands the company coin between two acts, so
  // that the two had been read as apart where only the act before it, or no act, had moved one of them (25 December:
  // four hirings for nothing read as fees untold).
  static coin(c: Campaign, party: readonly string[]): string[] {
    const { playerActor: company, world } = c;
    if (!company || !world.measured('quantity').some(m => m.call.args[0] === company && m.call.args[1] === 'gold')) { return []; }
    const held = c.readout.creatures.filter(k => party.includes(k.id)).reduce((n, k) => n + k.state.gold, 0);
    const count = world.number(ModuleWriter.call('quantity', company, 'gold'));
    return held === count ? [] : [`the company's purses hold ${held} coin; its count says ${count}`];
  }
  // The part's own events: after the fights told before it (its prelude's).
  private static part(event: CampaignEvent): CampaignEvent['combat'] {
    return event.combat.slice(event.prelude?.onsets?.at(-1)?.fought ?? event.prelude?.fought ?? 0);
  }
}
