import { FormAttacks } from './form-attacks';
import { CreatureVariants } from './creature-variants';
import type { ItemCatalog } from './item-catalog';
import { PartyCapabilities } from './rules/party-capabilities';
import { LevelDrain } from './rules/level-drain';
import type { Creature, ItemInstance } from './creature';
import { Shots } from './rules/shots';
import { Roles } from './ports/roles';
import type { BattleState, EncounterParticipant, Fighter, Team } from './model';

export class CombatProjection {
  // A thing used up in the fight is gone from what its carrier has to use; the next of its kind is what is used after.
  static spend(actor: Fighter, ability: string) {
    const [used, ...rest] = actor.stock?.[ability] ?? [];
    if (!used) { return; }
    // A wand used is a charge gone from it, and only the last charge spends it.
    (actor.spent ??= []).push(used); if (CombatProjection.discharge(actor, used)) { return; }
    actor.stock![ability] = rest;
    if (rest[0]) { actor.abilitySources![ability] = { ...actor.abilitySources![ability]!, id: rest[0] }; }
  }

  // What a place gives everyone in a fight there, never learnt by it (the high ground's move: Battle.encounter).
  static readonly placed: readonly string[] = ['take_high_ground'];
  static at(abilities: string[], ground?: string): string[] {
    return ground ? [...new Set([...abilities, ...this.placed])] : abilities;
  }
  static creature(fighter: Fighter, original?: Creature): Creature {
    const variations = original?.variations ?? fighter.variations;
    const companion = fighter.companion ?? original?.state.companion;
    return { ...variations?.length ? { variations: [...variations] } : {},
      ...(original?.generation ? { generation: structuredClone(original.generation) } : {}),
      ...(original?.professionId ? { professionId: original.professionId } : {}),
      // What it is goes on from the fight, and what a fight made it (the undead a raising makes) with it.
      ...(original?.traits ?? fighter.traits
        ? { traits: [...new Set([...original?.traits ?? [], ...fighter.traits ?? []])] } : {}),
      ...(original?.backgroundId ? { backgroundId: original.backgroundId } : {}),
      ...(original?.likeness ? { likeness: original.likeness } : {}),
      ...(fighter.alignment ? { alignment: fighter.alignment } : {}),
      ...(original?.persona ? { persona: original.persona } : {}),
      ...(original?.role ? { role: original.role } : {}),
      id: fighter.id, name: fighter.name, raceId: fighter.raceId,
      ...fighter.classId ? { classId: fighter.classId } : {},
      base: original ? structuredClone(original.base) : { abilities: [...fighter.abilities],
        maxHp: fighter.maxHp, maxMana: fighter.maxMana,
        ...(fighter.maxSlots ? { maxSlots: [...fighter.maxSlots] } : {}),
        level: fighter.level, speed: fighter.speed, strength: fighter.strength, dexterity: fighter.dexterity,
        constitution: fighter.constitution, intelligence: fighter.intelligence,
        wisdom: fighter.wisdom, charisma: fighter.charisma },
      state: { hp: fighter.hp, mana: fighter.mana, gold: fighter.gold, experience: fighter.experience,
        ...fighter.spellHistory ? { spellHistory: { ...fighter.spellHistory } } : {},
        ...(fighter.slots ? { slots: [...fighter.slots] } : {}),
        ...(fighter.prepared
          ? { prepared: structuredClone(fighter.prepared), ready: structuredClone(fighter.ready ?? []) } : {}),
        learnedAbilities: fighter.abilities.filter(id => !CombatProjection.placed.includes(id)
          && !Roles.grants(original?.role).includes(id)
          && !(original?.base.abilities ?? fighter.abilities).includes(id)
          && (fighter.taught?.includes(id) || (!(original && fighter.abilitySources?.[id]
            && !original.state.learnedAbilities.includes(id)) && !fighter.stock?.[id]))),
        conditions: structuredClone(fighter.statuses),
        // What it used up in the fight is gone from its pack; a wand used and not spent keeps the charges it has left.
        ...(original?.state.inventory
          ? { inventory: structuredClone(CombatProjection.things(fighter, original.state.inventory)) } : {}),
        ...original?.state.sockets ? { sockets: structuredClone(original.state.sockets) } : {},
        // Only learned skills persist. Equipment, class and background grants are projected again next fight.
        ...(original?.state.advances ? { advances: structuredClone(original.state.advances) } : {}),
        ...(original?.state.skills ? { skills: [...original.state.skills] } : {}),
        ...fighter.daily ? { daily: structuredClone(fighter.daily) } : {},
        ...companion ? { companion: { ...companion } } : {} } };
  }
  // What one has of their things as the fight leaves them: a thing used up is gone, and a wand keeps what is left in it.
  static things(fighter: Fighter, inventory: readonly ItemInstance[]): ItemInstance[] {
    return inventory.flatMap(i => !fighter.spent?.includes(i.id) ? [CombatProjection.worn(fighter, i)]
      : fighter.charges?.[i.id] ? [{ ...i, charges: fighter.charges[i.id]! }] : []);
  }
  // A thing as the fight leaves it: its shield with the hit points it has left, where it has lost any, and off the arm
  // where it is broken.
  static worn(fighter: Fighter, item: ItemInstance): ItemInstance {
    const bearing = (fighter.stowed ?? fighter.equipment).bearing;
    if (bearing?.id !== item.id || bearing.hits === bearing.had) { return item; }
    return { ...item, hits: bearing.hits, ...bearing.hits ? {} : { equipped: false } };
  }
  // Every creature as a fight told after it names them, each on its own side: the company's as fighters, and the rest
  // as what they were fought as. Each creature had been drawn as of the company, and a foe's hit points told as it fell
  // ("takes 6 slashing damage (0 HP left)"), where a foe's are never told (the owner, 7 November).
  static told(catalog: ItemCatalog, creatures: readonly Creature[], party: readonly string[],
    called?: ReadonlyMap<string, string>): BattleState {
    const ours = new Set(party);
    return { ...party[0] ? { you: party[0] } : {}, combatants: creatures.map(c => ({ ...this.fighter(catalog, c, ours.has(c.id) ? 'fighters' : 'goblins'),
      ...called?.get(c.id) ? { name: called.get(c.id)! } : {} })), turn: 0, actor: '', outcome: null };
  }
  // One of the company carries into a fight what it can use up there (see ItemCatalog.stock), each kind an ability
  // whose source is the first of that kind it has not used.
  // One drained of levels fights at the level it stands at (see LevelDrain).
  private static innate(c: Creature) {
    const innate = [...c.base.abilities];
    const powers = c.variations?.flatMap(id => Object.entries(CreatureVariants.variations[id]?.innateSpells ?? {}))
      .filter(([id]) => innate.includes(id));
    return powers?.length ? { innate, innateSpells: Object.fromEntries(powers) } : { innate };
  }
  static fighter(catalog: ItemCatalog, creature: Creature, team: Team): Fighter {
    const fighter = CombatProjection.made(catalog, creature, team),
      drained = LevelDrain.levels(creature.state.conditions);
    if (drained) { LevelDrain.lower(fighter, drained); }
    if (fighter.statuses.length) { FormAttacks.refresh(fighter, catalog); }
    return fighter;
  }
  private static made(catalog: ItemCatalog, creature: Creature, team: Team): Fighter {
    const stock = team === 'fighters' ? catalog.stock(creature) : {}, sources = { ...catalog.abilities(creature),
      ...Object.fromEntries(Object.entries(stock).map(([id, [first]]) => [id, { id: first!, kind: 'item' as const,
        name: catalog.get(id.slice(5)).name, use: catalog.get(id.slice(5)).use!,
        ...catalog.get(id.slice(5)).casterLevel !== undefined
          ? { casterLevel: catalog.get(id.slice(5)).casterLevel } : {} }])) };
    // Worn skill grants travel on the equipment so they can vanish and return during a fight.
    const inventory = creature.state.inventory?.filter(i => !i.equipped);
    const skills = PartyCapabilities.training(catalog, { ...creature, state: { ...creature.state, inventory } });
    const alignment = creature.alignment ?? catalog.bodyOf(creature.raceId)?.alignment;
    return { id: creature.id, name: creature.name, raceId: creature.raceId,
      ...alignment ? { alignment } : {},
      ...skills.size ? { skills: [...skills] } : {},
      ...creature.classId ? { classId: creature.classId } : {},
      ...structuredClone(creature.base), hp: creature.state.hp, mana: creature.state.mana,
      ...creature.state.spellHistory ? { spellHistory: { ...creature.state.spellHistory } } : {},
      ...(creature.state.slots ? { slots: [...creature.state.slots] } : {}),
      ...(creature.state.prepared ? { prepared: structuredClone(creature.state.prepared),
        ready: structuredClone(creature.state.ready ?? []) } : {}),
      gold: creature.state.gold, experience: creature.state.experience,
      abilities: [...new Set([...creature.base.abilities, ...creature.state.learnedAbilities,
        ...team === 'fighters' ? Roles.grants(creature.role) : [],
        ...Object.keys(sources)])],
      ...(Object.keys(sources).length ? { abilitySources: sources } : {}),
      ...(Object.keys(stock).length ? { stock } : {}), ...CombatProjection.charges(catalog, creature, stock),
      statuses: structuredClone(creature.state.conditions), equipment: catalog.equipment(creature),
      ...Shots.of(catalog, creature),
      ...(creature.traits ? { traits: [...creature.traits] } : {}),
      ...(creature.variations ? { variations: [...creature.variations] } : {}),
      // A creature of a kind with no calling: its kind's powers are its own, spells among them cast without slots.
      ...(catalog.isBody(creature.raceId) && !creature.classId ? this.innate(creature) : {}),
      ...creature.state.daily ? { daily: structuredClone(creature.state.daily) } : {},
      ...creature.state.companion ? { companion: { ...creature.state.companion } } : {},
      team, cooldowns: {} };
  }
  // The uses left in each charged thing it carries into the fight (a wand): its own count, or its kind's when new.
  static charges(catalog: ItemCatalog, creature: Creature, stock: Record<string, string[]>):
    { charges?: Record<string, number> } {
    const carried = new Set(Object.values(stock).flat()), charges = Object.fromEntries((creature.state.inventory ?? [])
      .filter(i => carried.has(i.id) && catalog.get(i.definition).charges)
      .map(i => [i.id, i.charges ?? catalog.get(i.definition).charges!]));
    return Object.keys(charges).length ? { charges } : {};
  }
  // One charge used of a charged thing: whether any are left in it.
  static discharge(fighter: Fighter, id: string): boolean {
    const left = (fighter.charges?.[id] ?? 1) - 1;
    if (left > 0) { fighter.charges![id] = left; } else { delete fighter.charges?.[id]; }
    return left > 0;
  }
  static participant(fighter: Fighter, localConditions: Fighter['statuses']): EncounterParticipant {
    return { creatureId: fighter.id, team: fighter.team,
      cooldowns: structuredClone(fighter.cooldowns), conditions: structuredClone(localConditions) };
  }
}
