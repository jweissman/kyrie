import type { ActConsequence, Bodily, Health } from '../campaign/act-consequences';
import { FieldUse } from '../campaign/field-use';
import type { ToldLine } from './told-consequences';

type Ready = Extract<ActConsequence, { kind: 'level-ready' }>;
// What a command did to the company's bodies, told by the engine (BodyConsequences, OR-10210): a level earned, in the
// flow where it is earned ("Tam is ready for level 2, taken at the next sheltered rest."), each its own line; and
// experience or mana risen or fallen that no line of the part told whole, as the purse's count is told, an update of
// the log's: "You gain 40 experience.", "Wenna spends 3 mana (4 left)."; and hit points risen or fallen by an act
// outside a fight, in the flow, each its own line with the amount and where it leaves them (OR-10271: "Sibyl recovers
// 3 hit points (4 of 12)."). Each line carries what it tells.
export class ToldBodies {
  static is(this: void, c: ActConsequence): c is Bodily | Ready | Health {
    return c.kind === 'experience' || c.kind === 'mana' || c.kind === 'level-ready' || c.kind === 'health';
  }
  // party: the company's creatures, the player's first. ready: in the flow (a level earned, hit points moved).
  static of(party: readonly string[], left: readonly ActConsequence[]): { ready: ToldLine[]; updates: ToldLine[] } {
    const ready = left.flatMap((c): ToldLine[] => c.kind === 'level-ready' ? [{ text: this.sentence(
      `${this.you(party, c.who) ? 'you are' : `${c.name} is`} ${FieldUse.ready(c.level)}`), told: [c], folds: [] }]
      : c.kind === 'health' ? [{ text: this.sentence(this.health(c, this.you(party, c.who))), told: [c], folds: [] }]
      : []);
    const moved = left.filter((c): c is Bodily => c.kind === 'experience' || c.kind === 'mana');
    const updates = moved.map(c => ({ text: this.sentence(this.said(c, this.you(party, c.who))), told: [c],
      folds: [], update: true as const }));
    return { ready, updates };
  }
  private static said(c: Bodily, you: boolean): string {
    const verb = c.amount > 0 ? c.kind === 'mana' ? 'recover' : 'gain' : 'spend', n = Math.abs(c.amount);
    return `${you ? `you ${verb}` : `${c.name} ${verb}s`} ${n} ${c.kind}${c.amount < 0 ? ` (${c.left} left)` : ''}`;
  }
  private static health(c: Health, you: boolean): string {
    const verb = c.amount > 0 ? 'recover' : 'lose', n = Math.abs(c.amount);
    return `${you ? `you ${verb}` : `${c.name} ${verb}s`} ${n} hit point${n === 1 ? '' : 's'} (${c.left} of ${c.most})`;
  }
  // The one the player is (the company's first), or the only one.
  private static you(party: readonly string[], who: string): boolean { return party.length === 1 || who === party[0]; }
  private static sentence(text: string): string { return `${text.charAt(0).toUpperCase()}${text.slice(1)}.`; }
}
