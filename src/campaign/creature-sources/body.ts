import { Effects } from '../../effects';
import type { Creature } from '../../creature';
import { Conditions as ConditionSense } from '../../ports/conditions';
import { SpellModes } from '../../rules/spell-modes';
import type { Band } from './source';

// One of a band, and what more than one source works out of them, once.
export class Body {
  readonly reference: string;
  constructor(readonly c: Creature, readonly band: Band) {
    const reference = band.scope.references.get(c.id);
    if (!reference) { throw new Error(`Missing canonical member binding for ${c.id}`); }
    this.reference = reference;
  }
  get company(): boolean { return !!this.band.actor.player; }
  // Whether they can act now.
  get ready(): boolean { return Body.ready(this.c); }
  static ready(c: Creature): boolean { return c.state.hp > 0 && !c.state.conditions.some(s => Effects.skips(s.id)); }
  get learned(): string[] { return this.mine ??= [...this.c.base.abilities, ...this.c.state.learnedAbilities]; }
  private mine?: string[];
  // The abilities they have by them: those learned, those of what they wear (none in a borrowed body: DR-607), and the
  // forms a spell of theirs is cast in outside a fight.
  get known(): ReadonlySet<string> {
    if (!this.all) {
      const { catalog } = this.band.scope;
      const worn = ConditionSense.breed(this.c.state.conditions) ? [] : Object.keys(catalog.abilities(this.c));
      this.all = new Set([...this.learned, ...worn, ...SpellModes.fieldChoices(this.learned)]);
    }
    return this.all;
  }
  private all?: Set<string>;
}
