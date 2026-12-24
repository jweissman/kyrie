import type { SpellCast } from '../process';
import { MechanicsText } from './mechanics-text';
import { SpellSchools } from './spell-schools';

// said: who casts what, and what it spends; brief: the spell's name alone, for a row with no room for the whole (a
// phone's); emblem: its school's or domain's, right of the row's words, which stands where neither has room.
export interface CastSaid { said: string; brief: string; emblem?: string }
// A spell cast for an act, as the act's row says it beside its words (OR-11101): "Edric casts Knock · 2nd-level slot".
export class SpellWords {
  static cast({ spell, by, slot }: SpellCast): CastSaid {
    const spends = slot ? MechanicsText.slot(slot) : MechanicsText.price(spell);
    return { said: [`${by ? `${by} casts` : 'you cast'} ${spell.name}`, spends].filter(Boolean).join(' · '),
      brief: spell.name, ...SpellSchools.field([spell.id]) };
  }
}
