import { Fighting } from '../../rules/fighting';
import { Spellcasting } from '../../rules/spellcasting';
import type { Creature } from '../../creature';
import type { Band, BandSource } from './source';
import { Written } from './written';
import type { Change } from 'kyr-lang';

// The spells that each caster could prepare in place of one it has prepared: a known spell, castable at its level, of
// the slot's level or lower. Written as the whole set, so that a swap no longer possible is retracted.
export class Swaps implements BandSource {
  readonly where = 'swappable';
  readonly writes = ['swappable'];
  readonly creature = ['level', 'prepared', 'spellbook', 'abilities', 'learnedAbilities'];
  of({ members, scope }: Band): Change[] {
    const { references, abilityIds, world } = scope;
    return Written.rows(world, 'swappable', members.map(c => references.get(c.id)!),
      members.flatMap(c => Swaps.among(c, abilityIds).map(row => [references.get(c.id)!, ...row])));
  }
  // Each as the slot's circle, the spell given up and the one taken in its place.
  private static among(c: Creature, abilities: ReadonlySet<string>): string[][] {
    const known = Spellcasting.known(c).filter(id => abilities.has(id)
      && Spellcasting.levelOf(id) <= Fighting.maxSpellLevel(c.base.level));
    return (c.state.prepared ?? []).flatMap((slots, i) => [...new Set(slots)].flatMap(out =>
      known.filter(id => id !== out && Spellcasting.levelOf(id) <= i + 1).map(id => [`circle_${i + 1}`, out, id])));
  }
}
