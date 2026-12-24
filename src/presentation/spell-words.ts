import type { CampaignView } from '../campaign-view';
import type { Creature } from '../creature';
import { EntityIndex, ObservationText, type Operator } from 'kyr-lang';
import { SpellActs } from '../campaign/spell-act';
import { SpellAnswers } from '../campaign/spell-answers';
import { Content } from '../content';
import { Conditions } from '../ports/conditions';
import { AbilityIndex } from '../rules/ability-index';
import { Fighting } from '../rules/fighting';
import { LevelDrain } from '../rules/level-drain';
import { Spellcasting } from '../rules/spellcasting';
import { MechanicsText } from './mechanics-text';

// What a choice says of the spell that answers what it asks for (OR-11101, SpellAnswers): beside one offered with its
// cast, who casts what and what it spends; and in the words of one that cannot be made, who knows a spell for it that
// they cannot cast now ("Edric knows a spell for this; it is not ready.").
export class SpellWords {
  // "Edric casts Knock · 2nd-level slot": the slot it would spend, which may be a higher one than its own.
  static aside(campaign: CampaignView, action: Operator): string | undefined {
    const cast = SpellActs.cast(action), spell = cast && AbilityIndex.find(Content.abilities, cast.ability);
    if (!spell) { return undefined; }
    const index = EntityIndex.of(campaign.module.entities), id = index.byId.get(cast.caster)?.creatureId ?? cast.caster;
    const { state } = campaign.creatureStore.peek(id);
    const slot = Spellcasting.needsSlot(spell) ? Spellcasting.slotFor(state, spell) : undefined;
    const who = id === campaign.partyIds[0] ? 'you cast' : `${ObservationText.label(campaign.world, cast.caster)} casts`;
    return [`${who} ${spell.name}`, slot === undefined ? MechanicsText.price(spell) : MechanicsText.slot(slot + 1)]
      .filter(Boolean).join(' · ');
  }
  // Who of them, up and acting, knows one for the skill and has not what it costs: "you" where it is the one who plays.
  static unready(campaign: CampaignView, company: readonly Creature[], skill: string): string | undefined {
    const { world, playerActor: actor } = campaign, here = actor === undefined ? undefined : world.one('at', actor);
    if (actor === undefined || here === undefined) { return undefined; }
    const index = EntityIndex.of(campaign.module.entities);
    const knower = company.find(c => c.state.hp > 0 && !c.state.conditions.some(s => Conditions.skips(s.id))
      && [...c.base.abilities, ...c.state.learnedAbilities ?? []].some(id => this.spent(c, id)
        && SpellAnswers.skills({ world, actor, here }, id, index.bodied(c.id)?.id ?? c.id).includes(skill)));
    return knower && (knower.id === campaign.partyIds[0] ? 'you' : knower.name);
  }
  private static spent(c: Creature, id: string): boolean {
    const spell = AbilityIndex.find(Content.abilities, id);
    return !!spell && !Spellcasting.affordable(c.state, spell)
      && (spell.spell?.level ?? spell.level ?? 0) <= Fighting.maxSpellLevel(LevelDrain.level(c));
  }
}
