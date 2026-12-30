import type { Module, World } from 'kyr-lang';
import { Content, type CreatureGenerationContext } from '../content';
import { CreatureSchema, type Creature } from '../creature';
import type { CreatureStore } from '../creature-store';
import { Equality } from '../equality';
import type { ItemCatalog } from '../item-catalog';
import { Overlays } from '../overlays';
import type { CreatureEntry, LifeChange, LifeMaker, LivesDomain, Joined } from '../ports/lives';
import { Traits } from '../ports/traits';
import { Creation } from '../rules/creation';
import { SkyGifts } from '../rules/sky-gifts';
import { Spellcasting } from '../rules/spellcasting';
import { CompanyChoices } from './company-choices';
import { CreatureFacts, type Reread } from './creature-facts';
import type { CampaignActor } from './definition';
import type { ModuleDraft } from './module-namespace';
import { Redeclared } from './redeclared';

// The d20 game's lives (src/ports/lives.ts): made by its content, sound by its schema, told to the world as its facts
// of a creature; given by each root's boot. What an act does to a body is the join of the runtime and the rules, and
// stays Kyrie's (DR-642): this file, and the others here that name both.
export class FantasyLives implements LivesDomain {
  static readonly domain: LivesDomain = new FantasyLives();
  readonly needs = [{ id: 'gold', type: 'good' }];
  get reads(): readonly string[] { return CreatureFacts.reads; }
  chosen(draft: ModuleDraft, party: CreatureGenerationContext[], own: boolean, catalog: ItemCatalog): void {
    CompanyChoices.apply(draft, party, own, catalog);
  }
  outfits(instance: ModuleDraft['instance'], catalog: ItemCatalog): void { Overlays.declareGear(instance, catalog); }
  // A creature a campaign's definition declares, made from its own seed (or, with none, the campaign's), with its gold.
  maker(seed?: string): LifeMaker {
    return { make: FantasyLives.made.bind(undefined, seed === undefined ? undefined : new Content(seed)) };
  }
  private static made(content: Content | undefined, catalog: ItemCatalog, entry: CreatureEntry): Creature {
    const maker = entry.seed ? new Content(entry.seed) : content ?? new Content(entry.seed!);
    const creature = maker.createCreature(catalog, entry.id, entry.context, entry.seed ? 'self' : entry.id);
    creature.state.gold += entry.gold;
    return creature;
  }
  // One kept from before every gift of a sign was given holds them all (SkyGifts.borne).
  taken(c: Creature, catalog: ItemCatalog): Creature {
    const creature = SkyGifts.borne(Spellcasting.equip(c));
    CreatureSchema.validate(creature, catalog);
    return creature;
  }
  told(world: World, actors: CampaignActor[], store: CreatureStore, reread?: Reread): World {
    return CreatureFacts.project(world, actors, store, reread);
  }
  saved(world: World, actors: CampaignActor[], store: CreatureStore): 'same' | 'stale' {
    return CreatureFacts.saved(world, actors, store);
  }
  endowed(world: World, actors: CampaignActor[], store: CreatureStore): void {
    CreatureFacts.initialize(world, actors, store);
  }
  paid(before: World, after: World, actors: CampaignActor[], store: CreatureStore): void {
    CreatureFacts.commitMoney(before, after, actors, store);
  }
  bound(module: Module): Map<string, string> { return CreatureFacts.declared(module).references; }
  redeclared(was: Module, is: Module, catalog: ItemCatalog): Joined { return Redeclared.between(was, is, catalog); }
  // Advancement may change a creature's level, maximum health, spell slots and power points, raise its qualities by
  // the points it spends (and by what a Manual endows, beside them), and add the feats it spends a feat on with the
  // abilities they grant; nothing else may alter what was generated.
  allowed(c: Creature, previous: Creature, catalog: ItemCatalog, options: LifeChange): void {
    CreatureSchema.validate(c, catalog);
    if (!Equality.deep(FantasyLives.kept(c.base, options), FantasyLives.kept(previous.base, options))
      || c.base.level < previous.base.level
      || c.name !== previous.name || c.classId !== previous.classId || c.raceId !== previous.raceId
      || c.backgroundId !== previous.backgroundId
      || (options.advancement && !FantasyLives.spent(previous, c, options.endowed ?? 0, options.bestowed ?? 0))) {
      throw new Error('Combat cannot replace generated characteristics');
    }
  }
  private static kept(base: Creature['base'], options: { advancement?: boolean }) {
    if (!options.advancement) { return base; }
    const qualities = Object.fromEntries(CreatureSchema.attributes.map(k => [k, 0]));
    // A psion's power points are its spell slots (Spellcasting.points): a level gives more (a mystic resting at the
    // shrine into its second level threw here, and every rest and lodging after it: OR-7367).
    return { ...base, level: 0, maxHp: 0, maxSlots: [], maxMana: 0, abilities: [], ...qualities };
  }
  // Qualities only rise, and by no more than the points of advance spent; feats and perks are only added, one for
  // each feat or perk spent (or a perk given for a deed: bestowed); abilities and traits only by what those feats
  // grant and the calling brings at the levels gained.
  private static spent(previous: Creature, next: Creature, endowed = 0, bestowed = 0): boolean {
    const raised = CreatureSchema.attributes.map(k => next.base[k] - previous.base[k]);
    const points = (previous.state.advances?.qualities ?? 0) - (next.state.advances?.qualities ?? 0);
    const features = Creation.features(next.classId, previous.base.level, next.base.level);
    const taken = (next.traits ?? []).filter(t => !(previous.traits ?? []).includes(t) && !features.traits.includes(t));
    const feats = (previous.state.advances?.feats ?? 0) - (next.state.advances?.feats ?? 0);
    const perks = (previous.state.advances?.perks ?? 0) - (next.state.advances?.perks ?? 0);
    const takenFeats = taken.filter(t => Traits.of(t)?.category === 'feat');
    const granted = new Set([...previous.base.abilities, ...features.abilities,
      ...taken.flatMap(t => Traits.of(t)?.grants?.abilities ?? [])]);
    return raised.every(n => n >= 0) && raised.reduce((a, b) => a + b, 0) <= Math.max(0, points) + endowed
      && (previous.traits ?? []).every(t => next.traits?.includes(t)) && takenFeats.length <= Math.max(0, feats)
      && taken.length - takenFeats.length <= Math.max(0, perks) + bestowed
      && taken.every(t => ['feat', 'perk'].includes(Traits.of(t)?.category ?? ''))
      && previous.base.abilities.every(a => next.base.abilities.includes(a))
      && next.base.abilities.every(a => granted.has(a));
  }
}
