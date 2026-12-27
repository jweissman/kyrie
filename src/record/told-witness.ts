import type { World } from 'kyr-lang';
import type { CombatEvent } from '../model';
import type { ActConsequence } from './act-consequence';
import type { CampaignEvent } from './command-event';

// What tells a covered consequence, by its identity in the command's closed result (DR-248's second class, "typed and
// covered by a witnessed event"), never by its words:
// - act:<id>: the act's own words (its response), said;
// - rule:<perceived>, observation:<perceived>: what the company perceived, by the perception's own id (a rule near a
//   variable is heard as an instance: rule@who);
// - fight:<what>: the part's own record: a condition come or gone, a lesson, what a gain gave (each by whom it fell on
//   and what), the blow, heal or return that left someone where they stand (fight:hp:<who>:<left>), that they acted in
//   it (fight:acted:<who>), or its end (fight:end);
// - note:<fact or aim>: the journal, drawn from what the company knows and holds; at:<place>: the place it has come to.
export type Witness = `${'act' | 'rule' | 'observation' | 'fight' | 'note' | 'at'}:${string}`;
type Told = Pick<CampaignEvent, 'action' | 'response' | 'perceptions' | 'unsaid' | 'combat' | 'prelude'>;
export class ToldWitness {
  // A witness as a line drawn names what it was made from (ExchangeLine.source): a perception by its declaration.
  static source(w: Witness): string { return /^(rule|observation):/.test(w) ? w.split('@')[0]! : w; }
  // What kind of witness a line's source is, and the act's own name of an act as it is commanded.
  static kind(source: string | undefined): string | undefined { return source?.split(':', 1)[0]; }
  // What somebody's coming where the company stands is known by, told in their own words (Arrivals).
  static coming(who: string): string { return `${who}__arrives`; }
  // And whose coming it was, of one told.
  static whose(world: World, told: string): string | undefined {
    return !world.relates('arrival') ? undefined
      : world.related('arrival').map(r => r.args[0]!).find(who => this.coming(who) === told);
  }
  static act(action: string): Witness { return `act:${action.split('(')[0]!}`; }
  // What an event of the part's own record witnesses.
  static fight(e: CombatEvent): Witness[] {
    if (e.visibility === 'private') { return []; }
    const acted: Witness[] = 'actor' in e ? [`fight:acted:${e.actor}`] : [];
    switch (e.type) {
      case 'end': return ['fight:end'];
      case 'damage': case 'heal': return [`fight:hp:${e.target}:${e.hp}`, ...acted];
      case 'revive': return [...e.amount === undefined ? [] : [`fight:hp:${e.target}:${e.amount}` as const],
        `fight:revive:${e.target}`, ...acted];
      // What a gain gave, without what it was for ("experience: the fever, seen through").
      case 'gain': return [`fight:gain:${e.target}:${e.detail.split(': ')[0]!}`];
      case 'status': case 'remove': case 'expire': case 'learn':
        return [`fight:${e.type}:${e.target}:${e.detail}`, ...acted];
      default: return acted;
    }
  }
  // What a line made from an event tells, where it can be the only word of a change: its source.
  static line(e: CombatEvent): { source?: Witness } {
    const [source] = this.telling.has(e.type) ? this.fight(e) : [];
    return source ? { source } : {};
  }
  private static readonly telling: ReadonlySet<string> = new Set(['status', 'remove', 'expire', 'heal', 'damage',
    'revive', 'learn']);
  // Whether the result holds it: the act's words said (its own, or what the company was doing before a fight fell on
  // it), what was perceived and not held back as told lately, and the event of its record. The journal and the place
  // come to are drawn from the world itself.
  static holds(part: Told, w: Witness): boolean {
    const [kind] = w.split(':', 1), id = w.slice(kind!.length + 1);
    switch (kind) {
      case 'act': return [part, part.prelude].some(p => !!p?.response && this.act(p.action) === w);
      case 'rule': return !part.unsaid?.includes(id) && this.perceived(part, 'event', id);
      case 'observation': return this.perceived(part, 'observation', id);
      case 'fight': return part.combat.some(e => this.fight(e).includes(w));
      default: return true;
    }
  }
  // What of the record, after its last fight's end, a covered consequence names: the company's before the command and
  // gone by it (a power's wisdom, run out as the spirits fell).
  static after(part: Pick<CampaignEvent, 'combat' | 'consequences'>): Set<CombatEvent> {
    const end = part.combat.findLastIndex(e => e.type === 'end');
    const named = new Set((part.consequences ?? []).flatMap(c => c.handled === 'covered' ? [c.witness] : []));
    return new Set(end < 0 ? [] : part.combat.slice(end + 1).filter(e => this.fight(e).some(w => named.has(w))));
  }
  private static perceived(part: Told, kind: 'event' | 'observation', id: string): boolean {
    return [part, part.prelude].some(p => p?.perceptions?.some(x => x.kind === kind && x.id === id));
  }
  // A part of the result as it closes: each consequence covered by what the result does not hold is the engine's own
  // to tell instead, so that a cover that fails is a telling and never a silence.
  static settled<P extends Told & Pick<CampaignEvent, 'consequences'>>(part: P): P {
    const { consequences, prelude } = part;
    return { ...part, ...consequences ? { consequences: this.checked(part, consequences) } : {},
      ...prelude?.consequences ? { prelude: { ...prelude, consequences: this.checked(part, prelude.consequences) } }
        : {} };
  }
  private static checked(part: Told, all: readonly ActConsequence[]): ActConsequence[] {
    return all.map(c => c.handled === 'covered' && !this.holds(part, c.witness) ? this.told(c) : c);
  }
  static told(c: ActConsequence): ActConsequence {
    const out = { ...c, handled: 'told' } as ActConsequence & { witness?: unknown };
    delete out.witness;
    return out;
  }
}
