import { WeaponMagic } from '../rules/weapon-magic';
import { Breaking } from '../rules/breaking';
import { Belief } from '../ports/belief';
import { Conditions } from '../ports/conditions';
import { Creation } from '../rules/creation';
import { AbilityUse } from '../ability-use';
import { CombatProjection } from '../combat-projection';
import { Content } from '../content';
import { Expressions } from '../rules/expressions';
import { Perks, type PerkContext } from '../rules/perks';
import { Searching } from '../rules/searching';
import { Effects, type EffectContext } from '../effects';
import { parseAbility, type ArenaAbility, type Entity } from 'kyr-lang';
import { EffectShadows } from '../ports/effects';
import type { CreatureStore } from '../creature-store';
import type { Creature } from '../creature';
import type { CombatEvent } from '../model';

export interface ItemRef { id: string; label?: string }

// Item ownership is canonical creature state. World predicates are an inspectable planning projection.
export class Items {
  // An item is named in events by its world label (an authored instance name) when it has one, else by its kind.
  // worn: back into its own slot where that is free, as a life's own gear taken back (OpeningHeld: restores).
  static take(store: CreatureStore, owner: string, item: ItemRef & { definition: string }, worn = false)
    : CombatEvent[] {
    const { id, definition, label } = item;
    store.catalog.get(definition);
    if (store.live.some(c => c.state.inventory?.some(i => i.id === id))) { throw new Error('Item already owned'); }
    const lease = store.acquire([owner]);
    try {
      const creature = lease.creatures[0]!;
      if (!creature.state.hp) { throw new Error('Dead creatures cannot collect items'); }
      const inventory = (creature.state.inventory ??= []), slot = worn ? store.catalog.get(definition).slot : undefined;
      const free = !!slot && !inventory.some(i => i.equipped && store.catalog.get(i.definition).slot === slot);
      const kept = store.loose.get(id);
      if (kept && kept.item.definition !== definition) { throw new Error('Cannot replace instantiated item identity'); }
      inventory.push({ ...kept?.item, id, definition,
        ...free && !Breaking.broken(kept?.item ?? {}) ? { equipped: true } : {} });
      if (kept) { creature.state.conditions = creature.state.conditions.concat(kept.spells); }
      store.loose.collect(id, () => lease.commit(lease.creatures));
      return [{ type: 'gain', turn: 0, actor: owner, target: owner, detail: label ?? store.catalog.get(definition).name, amount: 1,
        item: id }];
    } finally { lease.release(); }
  }
  // A search by a company with a perk for finds (a foundry's jury-rigging) turns up an extra consumable for whichever
  // living member carries least: Orsino's lootBonus.
  // Orsino's loot bonus: a search that finds what is hidden also turns up that many common consumables, which the
  // searcher keeps. Kyr's searcher is the member with the best eye, and finds only if its check, taken at 10, passes.
  static rummage(store: CreatureStore, members: string[], options: { seed: string; at?: PerkContext }): CombatEvent[] {
    const searcher = Searching.searcher(members.map(id => store.get(id)), options.at);
    const finds = searcher && Searching.finds(searcher, options.at) ? Perks.bonus(searcher.traits, 'loot', options.at) : 0;
    if (!finds) { return []; }
    // Food carried from home (bread and cheese) is no find of a stash.
    const pool = store.catalog.ids.filter(id => store.catalog.find(id)?.category === 'consumable'
      && !store.catalog.find(id)?.food).sort();
    const roll = new Expressions(options.seed), events: CombatEvent[] = [];
    for (let n = 0; n < finds; n++) {
      const definition = pool[roll.number(`1d${pool.length}`) - 1]!;
      events.push(...this.take(store, searcher!.id, { id: `${searcher!.id}__found_${roll.number('1d1000000')}`, definition }));
    }
    return events;
  }
  // Readied by the action that says so; nothing more is told of it here.
  static equip(store: CreatureStore, owner: string, id: string): CombatEvent[] {
    const lease = store.acquire([owner]);
    try {
      const creature = lease.creatures[0]!, item = creature.state.inventory?.find(i => i.id === id);
      if (!creature.state.hp || !item) { throw new Error('Item is not owned by a living wearer'); }
      const definition = store.catalog.get(item.definition);
      if (!definition.slot) { throw new Error('Item cannot be equipped'); }
      if (!Creation.canEquip(store.catalog, creature, item.definition)) {
        throw new Error(`${creature.name} is not proficient with ${definition.name}`);
      }
      if (Breaking.broken(item)) { throw new Error(Breaking.refusal(definition.name)); }
      // As many to a slot as it holds (a ring to each hand: the item audit's G10), the first worn taken off for more.
      // The record says it (PutBy), as its row had before it was pressed (ChoiceGrouping).
      for (const other of store.catalog.displaced(creature.state.inventory!, item)) { other.equipped = false; }
      item.equipped = true;
      lease.commit(lease.creatures);
      return [];
    } finally { lease.release(); }
  }
  // Taken off, back into the pack (OR-8578: what was worn came off only by being given away or set down).
  static unequip(store: CreatureStore, owner: string, id: string): CombatEvent[] {
    const lease = store.acquire([owner]);
    try {
      const item = lease.creatures[0]!.state.inventory?.find(i => i.id === id);
      if (!item?.equipped) { throw new Error('Item is not worn'); }
      item.equipped = false;
      lease.commit(lease.creatures);
      return [];
    } finally { lease.release(); }
  }
  static consume(store: CreatureStore, options: { owner: string; target: string; id: string; seed: string
  }): CombatEvent[] {
    const { owner, target, id, seed } = options;
    const item = store.get(owner).state.inventory?.find(i => i.id === id);
    if (!item) { throw new Error('Item is not owned'); }
    const definition = store.catalog.get(item.definition);
    if (!definition.use) { throw new Error('Item is not consumable'); }
    const ability = store.catalog.use(item.definition)!;
    return this.resolve(store, { ids: [owner, target], ability, actorId: owner, targetId: target, seed,
      source: { id, kind: 'item', name: definition.name }, consumed: id });
  }
  private static hazard(id: string, entities: Entity[] = []): ArenaAbility | undefined {
    const hazard = entities.find(e => e.id === id && e.type === 'hazard');
    return hazard?.effect ? parseAbility(hazard.id, hazard.name, hazard.effect, EffectShadows.verb())
      : Content.abilities.find(a => a.id === id);
  }
  // A hazard is a mechanism of the installed module, carrying its own effect; legacy modules still name global
  // abilities.
  static expose(store: CreatureStore, options: { target: string; ability: string; source: string; seed: string;
    entities?: Entity[] }): CombatEvent[] {
    const { target, ability, source, seed } = options;
    const definition = this.hazard(ability, options.entities);
    if (!definition) { throw new Error(`Unknown hazard ${ability}`); }
    return this.resolve(store, { ids: [target], ability: definition, actorId: source, targetId: target, seed,
      source: { id: source, kind: 'trap', name: definition.name } });
  }
  static exposeArea(store: CreatureStore, options: { targets: string[]; ability: string; source: string; seed: string;
    entities?: Entity[] }): CombatEvent[] {
    const ability = this.hazard(options.ability, options.entities);
    if (!ability || !options.targets.length || ability.effects.some(e => !['all', 'allies', 'party'].includes(e.target))) {
      throw new Error('Area effects need explicit recipients and plural selectors');
    }
    return this.resolve(store, { ids: options.targets, ability, actorId: options.source,
      targetId: options.targets[0]!, seed: options.seed, source: { id: options.source, kind: 'trap', name: ability.name } });
  }
  // A shrine's blessing, as Orsino's shrine gives it: a good god's heals a little and another's hurts a little (Orsino
  // draws necrotic or radiant; Kyr gives the dark gods necrotic and the rest radiant), and the god's favour, the
  // blessing of its faith's domain, goes with the one it was asked for into their next ten turns of fighting.
  static bless(store: CreatureStore, options: { target: string; source: string; faith: string; seed: string;
    name?: string }): CombatEvent[] {
    const id = options.faith.replace(/^.*__/, '').replace(/^faith_/, ''), domain = Belief.domain(id);
    if (!domain?.blessing) { throw new Error(`The faith of ${id} has no shrine blessing`); }
    const touch = domain.alignment === 'good' ? 'Heal (1d3) health to ally.'
      : `Deal (1d2) ${domain.alignment === 'evil' ? 'necrotic' : 'radiant'} damage to ally.`;
    const ability = parseAbility(`favor_${id}`, `Favour of ${domain.name.toLowerCase()}`,
      `${touch} Apply favor_${id} to ally for 10 turns.`, EffectShadows.verb());
    return this.resolve(store, { ids: [options.target], ability, actorId: options.source,
      targetId: options.target, seed: options.seed,
      source: { id: options.source, kind: 'shrine', name: options.name ?? domain.name } });
  }
  // worn: back into its own slot where that is free (a thing taken off someone and given back to them). A weapon they
  // can use is taken up by whoever has none in hand (OR-13999: an axe handed to a bare-handed hire went into her pack,
  // and she fought the next fight with her fists).
  static transfer(store: CreatureStore, moved: ItemRef & { worn?: boolean }, owner: string,
    recipient: string): CombatEvent[] {
    const { id, label, worn } = moved;
    if (owner === recipient) { throw new Error('Choose a different recipient'); }
    const lease = store.acquire([owner, recipient]);
    try {
      const from = lease.creatures[0]!, to = lease.creatures[1]!;
      const item = from.state.inventory?.find(i => i.id === id);
      if (!item || !to.state.hp) { throw new Error('Transfer needs an owned item and living recipient'); }
      from.state.inventory = from.state.inventory!.filter(i => i.id !== id);
      WeaponMagic.move(id, from, to);
      const { slot } = store.catalog.get(item.definition);
      const taken = slot === 'weapon' && Creation.canEquip(store.catalog, to, item.definition);
      const free = (worn || taken) && !!slot && !Breaking.broken(item) && !to.state.inventory?.some(i => i.equipped
        && store.catalog.get(i.definition).slot === slot);
      (to.state.inventory ??= []).push({ ...item, equipped: free });
      lease.commit(lease.creatures);
      return [{ type: 'gain', turn: 0, actor: owner, target: recipient,
        detail: label ?? store.catalog.get(item.definition).name, item: id }];
    } finally { lease.release(); }
  }
  // What some carry that is not their own is left with another, out of hand (Membership: parting with them).
  static left(store: CreatureStore, to: string, from: readonly string[], own: ReadonlySet<string>): void {
    const lease = store.acquire([to, ...from]);
    try {
      const [taker, ...givers] = lease.creatures;
      for (const c of givers) {
        const lent = (c.state.inventory ?? []).filter(i => !own.has(i.id));
        c.state.inventory = (c.state.inventory ?? []).filter(i => own.has(i.id));
        for (const i of lent) { WeaponMagic.move(i.id, c, taker!); }
        const has = taker!.state.inventory ?? [];
        taker!.state.inventory = [...has, ...lent.map(i => ({ ...i, equipped: false }))];
      }
      lease.commit(lease.creatures);
    } finally { lease.release(); }
  }
  // An item out of its carrier's hands: set down, given, sold, put away or used up, as the action says it was; the
  // action tells it, so there is nothing more to say of it here.
  // A light put out: what burns on its carrier and gives light (a torch, a lantern's oil) is out, and what was left of
  // it is spent (the Road's B3: a lantern smothered in a coat stayed lit).
  static douse(store: CreatureStore, owner: string): CombatEvent[] {
    const lease = store.acquire([owner]);
    try {
      const creature = lease.creatures[0]!;
      creature.state.conditions = creature.state.conditions
        .filter(s => !Conditions.of(s.id)?.grants?.includes('light'));
      lease.commit(lease.creatures);
      return [];
    } finally { lease.release(); }
  }
  static drop(store: CreatureStore, owner: string, id: string, use: 'keep' | 'spend' = 'keep'): CombatEvent[] {
    const lease = store.acquire([owner]);
    try {
      const creature = lease.creatures[0]!, item = creature.state.inventory?.find(i => i.id === id);
      if (!item || !creature.state.hp) { throw new Error('Cannot release unowned item'); }
      creature.state.inventory = creature.state.inventory!.filter(i => i.id !== id);
      const spells = creature.state.conditions.filter(s => WeaponMagic.on(s, id));
      WeaponMagic.move(id, creature);
      lease.commit(lease.creatures);
      if (use === 'keep') { store.loose.put(item, spells); }
      return [];
    } finally { lease.release(); }
  }
  static train(store: CreatureStore, target: string, ability: string, cost = 20): CombatEvent[] {
    if (!Content.abilities.some(a => a.id === ability)) { throw new Error('Unknown training ability'); }
    const lease = store.acquire([target]);
    try {
      const c = lease.creatures[0]!;
      if (!c.state.hp || c.state.experience < cost
        || [...c.base.abilities, ...c.state.learnedAbilities].includes(ability)) {
        throw new Error('Training requires a living student, unlearned technique and sufficient experience');
      }
      c.state.experience -= cost; c.state.learnedAbilities.push(ability); lease.commit(lease.creatures);
      return [{ type: 'learn', turn: 0, actor: target, target, detail: ability }];
    } finally { lease.release(); }
  }
  private static holds(creatures: Creature[], id: string, status?: string): boolean {
    return !status || creatures.some(c => c.id === id && c.state.conditions.some(s => s.id === status));
  }
  private static resolve(store: CreatureStore, options: { ids: string[]; ability: ArenaAbility; actorId: string;
    targetId: string; seed: string; source: NonNullable<EffectContext['source']>; consumed?: string }): CombatEvent[] {
    const { ids, ability, actorId, targetId, seed, source, consumed } = options;
    ability.effects.forEach(e => Effects.validate(e, Content.abilities.map(a => a.id)));
    const lease = store.acquire([...new Set(ids)]);
    try {
      const fighters = lease.creatures.map(c => CombatProjection.fighter(lease.catalog, c, 'fighters'));
      const actor = fighters.find(c => c.id === actorId);
      if (actor && (!actor.hp || actor.statuses.some(s => Effects.skips(s.id)))) {
        throw new Error('Source cannot act');
      }
      if (!actor && !['trap', 'shrine'].includes(source.kind)) { throw new Error('Missing creature source'); }
      const context: EffectContext = { actor, fighters, turn: 0, events: [], source, field: true,
        spellCastId: `${seed}:${source.id}:${actorId}:${ability.id}`,
        ...(!actor ? { recipients: fighters } : {}),
        content: new Content(`${seed}:content`), abilities: Content.abilities.map(a => a.id), retreat: false, location: null };
      AbilityUse.perform(ability, targetId, new Expressions(seed), context);
      const next = lease.creatures.map(c => CombatProjection.creature(fighters.find(f => f.id === c.id)!, c));
      // What is used up is gone; a wand keeps the charges it has left, as it does in a fight (the item audit's G8).
      if (consumed) {
        const owner = next.find(c => c.id === actorId)!, item = owner.state.inventory!.find(i => i.id === consumed)!;
        const left = (item.charges ?? store.catalog.get(item.definition).charges ?? 1) - 1;
        owner.state.inventory = left > 0
          ? owner.state.inventory!.map(i => i.id === consumed ? { ...i, charges: left } : i)
          : owner.state.inventory!.filter(i => i.id !== consumed);
      }
      // Outside a fight there are no turns. What takes someone out of it (asleep, held, stunned) lasts as many
      // watches of the world's clock as it would have lasted turns, and wears off as time passes; what only matters
      // blow by blow (a bleed, a sting's poison) ends with the moment, as at the end of a fight.
      next.forEach(c => {
        c.state.conditions = c.state.conditions.filter(s => Effects.lasting(s) || Effects.skips(s.id))
          .map(s => Effects.lasting(s) ? s : { ...s, clock: 'world-time' as const });
      });
      lease.commit(next);
      // A condition that ended with the moment is not told as laid on.
      return context.events.filter(e => (e.type !== 'status' || Items.holds(next, e.target, e.detail))
        && (e.type !== 'save' || Items.holds(next, e.target, e.against)));
    } finally { lease.release(); }
  }
}
