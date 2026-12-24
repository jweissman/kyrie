import type { SpellCast } from '../process';
import { MechanicsText } from './mechanics-text';

// A spell cast for an act, as the act's row says it beside its words (OR-11101): who casts what, and what it spends,
// "Edric casts Knock · 2nd-level slot".
export class SpellWords {
  static cast({ spell, by, slot }: SpellCast): string {
    const spends = slot ? MechanicsText.slot(slot) : MechanicsText.price(spell);
    return [`${by ? `${by} casts` : 'you cast'} ${spell.name}`, spends].filter(Boolean).join(' · ');
  }
}
