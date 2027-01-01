import { FieldSpells } from '../../rules/field-spells';
import { Fighting } from '../../rules/fighting';
import { LevelDrain } from '../../rules/level-drain';
import { OutsideFight } from '../../rules/outside-fight';
import { Spellcasting } from '../../rules/spellcasting';
import { Tended } from '../../rules/tended';
import type { Body } from './body';
import type { BodySource } from './source';
import { Written } from './written';
import type { Change } from 'kyr-lang';

// What each of them could do for somebody hurt, and could cast now, outside a fight; and for how long a spell lasts
// that they cast. Each only where the world declares it (care's: a world of the kernel's rules alone has neither).
export class Casting implements BodySource {
  readonly writes = ['treatable', 'spellMinutes', 'canCast'];
  readonly revised = ['treatable'];
  // What a spell costs is read of all their state (Spellcasting.affordable).
  readonly creature = ['state', 'maxHp', 'level', 'abilities', 'traits', 'raceId'];
  each(body: Body): Change[] {
    const { c, reference, known, band: { scope: { has, measures, field } } } = body;
    return [...has.has('treatable') ? Written.whole(body, 'treatable', Casting.useful(body)) : [],
      ...measures.has('spellMinutes') ? FieldSpells.spans(field, known, reference, LevelDrain.level(c)) : [],
      ...has.has('canCast') ? Written.whole(body, 'canCast', Casting.usable(body)) : []];
  }
  // What would do them good, cast on them by anybody.
  private static useful({ c, company, known, band: { scope: { field, catalog } } }: Body): string[] {
    return field.filter(a => OutsideFight.wants(a, company, known) && OutsideFight.helps(a, c, catalog)
      && !Tended.blocks(a, c)).map(a => a.id);
  }
  // What they could cast now: nothing above their level, by Orsino's gate, which holds outside combat too (a spell or
  // levelled skill above ⌈level / 2⌉ cannot be used yet). And, for the company alone, a spell it could cast at a band
  // outside a fight (CF-03: FieldUse.cast).
  private static usable({ c, ready, company, known, band: { scope: { field, hostile } } }: Body): string[] {
    const resources = { ...c.state, level: c.base.level }, highest = Fighting.maxSpellLevel(LevelDrain.level(c));
    return (company ? [...field, ...hostile] : field).filter(a => ready && known.has(a.id)
      && Spellcasting.affordable(resources, a) && (a.spell?.level ?? a.level ?? 0) <= highest).map(a => a.id);
  }
}
