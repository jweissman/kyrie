import { EntityIndex, ObservationText, type ArenaAbility, type Operator } from 'kyr-lang';
import type { CampaignView } from '../campaign-view';
import { SpellAnswers } from '../campaign/spell-answers';
import { Content } from '../content';
import type { Creature } from '../creature';
import { Conditions } from '../ports/conditions';
import { SpellActs } from '../record/spell-act';
import { AbilityIndex } from '../rules/ability-index';
import { Fighting } from '../rules/fighting';
import { LevelDrain } from '../rules/level-drain';
import { Spellcasting } from '../rules/spellcasting';

// A spell cast for an act: which, by whom (none where the one who plays casts it), and the level of the slot it would
// spend, which may be a higher one than its own (none for one that spends none).
export interface SpellCast { spell: ArenaAbility; by?: string; slot?: number }
// The spells that answer what an act asks for (OR-11101, SpellAnswers), said to whoever words the act: the cast of one
// offered with it; the company as it would stand once it is cast, which the act's check is made by; and who knows a
// spell for a skill that they cannot cast now.
export class Spells {
  static cast(from: CampaignView, act: Operator): SpellCast | undefined {
    const cast = SpellActs.cast(act), spell = cast && AbilityIndex.find(Content.abilities, cast.ability);
    if (!spell) { return undefined; }
    const id = EntityIndex.of(from.module.entities).byId.get(cast.caster)?.creatureId ?? cast.caster;
    const { state } = from.creatureStore.peek(id);
    const slot = Spellcasting.needsSlot(spell) ? Spellcasting.slotFor(state, spell) : undefined;
    return { spell, ...id === from.partyIds[0] ? {} : { by: ObservationText.label(from.world, cast.caster) },
      ...slot === undefined ? {} : { slot: slot + 1 } };
  }
  static company(from: CampaignView, act: Operator): readonly Creature[] | undefined {
    const cast = SpellActs.cast(act), { world, catalog, creatureStore: creatures } = from;
    return cast && SpellAnswers.cast({ world, creatures, catalog, members: from.partyIds }, cast)?.live;
  }
  // Of the company, whoever is up and acting and knows one, and has not what it costs: "you" for the one who plays.
  static unready(from: CampaignView, company: readonly Creature[], skill: string): string | undefined {
    const { world, playerActor: actor } = from, here = actor === undefined ? undefined : world.one('at', actor);
    if (actor === undefined || here === undefined) { return undefined; }
    const index = EntityIndex.of(from.module.entities);
    const knower = company.find(c => c.state.hp > 0 && !c.state.conditions.some(s => Conditions.skips(s.id))
      && [...c.base.abilities, ...c.state.learnedAbilities ?? []].some(id => this.spent(c, id)
        && SpellAnswers.skills({ world, actor, here }, id, index.bodied(c.id)?.id ?? c.id).includes(skill)));
    return knower && (knower.id === from.partyIds[0] ? 'you' : knower.name);
  }
  private static spent(c: Creature, id: string): boolean {
    const spell = AbilityIndex.find(Content.abilities, id);
    return !!spell && !Spellcasting.affordable(c.state, spell)
      && (spell.spell?.level ?? spell.level ?? 0) <= Fighting.maxSpellLevel(LevelDrain.level(c));
  }
}
