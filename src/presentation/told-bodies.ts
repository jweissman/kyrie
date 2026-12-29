import type { ActConsequence, Bodily, Condition, Health } from '../record';
import { Conditions } from '../ports/conditions';
import { CombatPresenter } from './combat-presenter';
import type { ToldLine } from './told-consequences';
import { LastingTold } from './lasting-told';
import { SecondPerson } from 'kyr-lang';
import { Counted } from '../counted';
import { Hurt } from './hurt';
import { Words } from './words';

type Level = Extract<ActConsequence, { kind: 'level-ready' | 'level' }>;
// What a command did to the company's bodies, told by the engine (BodyConsequences, OR-10210): a level earned, in the
// flow where it is earned ("Tam is ready for level 2, taken at the next sheltered rest."), and one taken, where it is
// taken ("Tam reaches level 2."), each its own line; a condition come or gone that no event of the part told, in the
// words the condition has for it (CombatPresenter.told); experience or mana risen or fallen that no line of the part
// told whole, as the purse's count is told, an update of the log's: "You gain 40 experience.", "Wenna spends 3 mana (4
// left)."; and hit points risen or fallen that no blow or heal of the part told, in the flow, each its own line with
// the amount and where it leaves them (OR-10271: "Sibyl recovers 3 hit points (4 of 12)."). Each line carries what it
// tells.
export class ToldBodies {
  static is(this: void, c: ActConsequence): c is Bodily | Level | Health | Condition {
    return ['experience', 'mana', 'level-ready', 'level', 'health', 'condition'].includes(c.kind);
  }
  // party: the company's creatures, the player's first. ready: in the flow (a level earned, hit points moved).
  static of(party: readonly string[], left: readonly ActConsequence[]): { ready: ToldLine[]; updates: ToldLine[] } {
    const ready = left.flatMap((c): ToldLine[] => {
      const alike = c.kind === 'level-ready' ? left.filter((x): x is Level => x.kind === c.kind && x.level === c.level) : [];
      const text = alike.length < 2 ? this.flow(c, party) : alike[0] === c ? this.together(alike, party) : undefined;
      return text ? [{ text: this.sentence(text), told: alike.length < 2 ? [c] : alike, folds: [] }] : [];
    });
    const moved = left.filter((c): c is Bodily => c.kind === 'experience' || c.kind === 'mana');
    const updates = moved.map(c => ({ text: this.sentence(this.said(c, this.you(party, c.who))), told: [c],
      folds: [], update: true as const }));
    return { ready, updates };
  }
  // Several with the same level earned at once, in one line: a company of four had been told it in four alike.
  private static together(of: readonly Level[], party: readonly string[]): string {
    return `${Words.listed(of.map(c => this.you(party, c.who) ? 'you' : c.name))} are ready for level ${of[0]!.level},`
      + ' taken at the next sheltered rest';
  }
  private static flow(c: ActConsequence, party: readonly string[]): string | undefined {
    switch (c.kind) {
      case 'level-ready': return `${this.you(party, c.who) ? 'you are' : `${c.name} is`} ready for level ${c.level},`
        + ' taken at the next sheltered rest';
      // With what it gave their health, which the next fight's first page alone had shown (15 at full, then 27: the
      // impatient presser of 26 December, P99 and P125; OR-11884).
      case 'level': return `${this.you(party, c.who) ? 'you reach' : `${c.name} reaches`} level ${c.level}${c.hp
        ? `: ${Counted.many(c.hp.gained, 'more hit point')}, ${c.hp.most} in all` : ''}`;
      case 'health': return this.round(c) ? undefined : this.health(c, this.you(party, c.who));
      case 'condition': return this.condition(c, party);
      default: return undefined;
    }
  }
  // Weariness and hunger are the company's, told with what lasts (LastingTold).
  static condition(c: Condition, party: readonly string[]): string | undefined {
    if (LastingTold.lasts(c.condition)) { return undefined; }
    // One gone with no end of its own did not run its course: a light put out as another was lit is not burnt down.
    const words = (c.gained || c.handled === 'covered' ? undefined : CombatPresenter.told(c.condition, 'out'))
      ?? CombatPresenter.told(c.condition, c.gained ? 'begins' : 'ends');
    const who = SecondPerson.called(c.name ?? c.who, this.you(party, c.who));
    return words ? SecondPerson.of(words, '{target}', who).replace(/\.$/, '')
      : SecondPerson.worded(`${who} is ${c.gained ? '' : 'no longer '}${Conditions.name(c.condition).toLowerCase()}`);
  }
  private static said(c: Bodily, you: boolean): string {
    const verb = c.amount > 0 ? c.kind === 'mana' ? 'recover' : 'gain' : 'spend', n = Math.abs(c.amount);
    return `${you ? `you ${verb}` : `${c.name} ${verb}s`} ${n} ${c.kind}${c.amount < 0 ? ` (${c.left} left)` : ''}`;
  }
  // One lifted from nothing by no heal of the part's (a company taken, not killed: Mercy), told after what took them
  // (ToldConsequences.lasting): "You come round, with 1 hit point."
  static round(c: Health): boolean { return c.amount > 0 && c.left === c.amount; }
  static came(party: readonly string[], c: Health): string {
    return `${this.you(party, c.who) ? 'You come' : `${c.name} comes`} round, with ${c.left} hit point${
      c.left === 1 ? '' : 's'}.`;
  }
  private static health(c: Health, you: boolean): string {
    const verb = c.amount > 0 ? 'recover' : 'lose', n = Math.abs(c.amount);
    return `${you ? `you ${verb}` : `${c.name} ${verb}s`} ${n} hit point${n === 1 ? '' : 's'} (${
      Hurt.word({ hp: c.left, maxHp: c.most }) ?? 'unhurt'} now)`;
  }
  // The one the player is (the company's first), or the only one.
  private static you(party: readonly string[], who: string): boolean { return party.length === 1 || who === party[0]; }
  private static sentence(text: string): string { return `${text.charAt(0).toUpperCase()}${text.slice(1)}.`; }
}
