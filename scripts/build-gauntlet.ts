import { Battle } from '../src/battle';
import { Content } from '../src/content';
import { CreatureStore } from '../src/creature-store';
import { ItemCatalog } from '../src/item-catalog';
import { Items } from '../src/campaign/items';
import { Advancement } from '../src/rules/advancement';
import { Positions } from '../src/rules/positions';
import { Tactics } from '../src/tactics';
import type { Command } from '../src/model';

export type GauntletPolicy = 'gravity' | 'fire';
export type GauntletTrack = 'pack' | 'backline' | 'fire_resistant' | 'dragon';
export type GauntletStaff = 'staff_of_power' | 'staff_of_the_anchor' | 'staff_of_cinders';
export type GauntletWeapon = 'starting' | 'sword_of_ages' | 'blade_of_the_last_watch' | 'hammer_of_the_fallen_star';

export interface GauntletFight {
  enemies: string[]; outcome: string; turns: number;
  before: { hp: number[]; slots: number[] }; after: { hp: number[]; slots: number[] };
  actions: Record<string, number>; damage: number; warriorDamage: number; friendlyDamage: number;
}
export interface GauntletTrial {
  seed: string; policy: GauntletPolicy; staff: GauntletStaff; weapon: GauntletWeapon; track: GauntletTrack;
  spells: string[]; fights: GauntletFight[]; completed: boolean;
}

export class BuildGauntlet {
  static readonly party = ['warrior', 'cleric', 'mage'];
  static readonly policies: GauntletPolicy[] = ['gravity', 'fire'];
  static readonly staves: GauntletStaff[] = ['staff_of_power', 'staff_of_the_anchor', 'staff_of_cinders'];
  static readonly weapons: GauntletWeapon[] = ['starting', 'sword_of_ages', 'blade_of_the_last_watch', 'hammer_of_the_fallen_star'];
  static readonly tracks: Record<GauntletTrack, string[][]> = {
    pack: [['goblin', 'goblin', 'goblin', 'goblin'], ['wolf', 'wolf', 'wolf'], ['goblin', 'goblin', 'goblin']],
    backline: [['goblin', 'goblin_archer', 'goblin_archer', 'goblin_archer'],
      ['goblin', 'goblin_archer', 'goblin_archer', 'goblin_archer']],
    fire_resistant: [['fire_elemental', 'fire_elemental'], ['fire_elemental', 'fire_elemental']],
    dragon: [['red_dragon']],
  };
  static readonly spells = ['magic_missile', 'burning_hands', 'shocking_grasp', 'acid_arrow', 'scorching_ray', 'fireball'];

  static company(seed: string, staff: GauntletStaff, weapon: GauntletWeapon = 'starting'): CreatureStore {
    const content = new Content(`build-gauntlet:${seed}`);
    const members = this.party.map(classId => {
      const creature = content.createCreature(ItemCatalog.canon, classId, {
        classId, raceId: 'human', strength: 14, dexterity: 12, constitution: 14, intelligence: 16, wisdom: 14, charisma: 10,
        ...classId === 'mage' ? { traits: ['evoker'], spells: this.spells } : {},
        ...classId === 'cleric' ? { traits: ['vitalist'] } : {},
      });
      creature.state.experience = Advancement.threshold(5);
      Advancement.train(creature, `build-gauntlet:${seed}`);
      if (classId === 'mage') {
        for (const spell of ['gravity_press', 'gravity_well']) { Advancement.learn(creature, spell); }
      }
      return creature;
    });
    const store = new CreatureStore(ItemCatalog.canon, members);
    Items.take(store, 'mage', { id: 'gauntlet-staff', definition: staff });
    Items.equip(store, 'mage', 'gauntlet-staff');
    if (weapon !== 'starting') {
      Items.take(store, 'warrior', { id: 'gauntlet-weapon', definition: weapon });
      Items.equip(store, 'warrior', 'gauntlet-weapon');
    }
    return store;
  }

  static choose(battle: Battle, policy: GauntletPolicy): Command {
    const legal = battle.legalCommands();
    if (battle.view.actor !== 'mage') { return battle.chosen(); }
    const actor = battle.view.combatants.find(fighter => fighter.id === 'mage')!;
    const priorities = policy === 'gravity' ? ['gravity_well', 'gravity_press'] : ['fireball', 'scorching_ray', 'burning_hands'];
    for (const id of priorities) {
      const ability = Content.ability(id)!;
      const area = Positions.area(ability);
      const safe = legal.filter(command => command.ability === id && (!area
        || !Positions.caught(actor, command.target, area, battle.view.combatants)
          .some(target => target.team === actor.team)));
      if (safe.length) { return Tactics.choose(battle.state, safe); }
    }
    const excluded = policy === 'gravity' ? ['fireball', 'scorching_ray', 'burning_hands'] : ['gravity_well', 'gravity_press'];
    const safe = legal.filter(command => {
      if (excluded.includes(command.ability)) { return false; }
      const ability = Content.ability(command.ability), area = ability && Positions.area(ability);
      return !area || !Positions.caught(actor, command.target, area, battle.view.combatants)
        .some(target => target.team === actor.team);
    });
    return Tactics.choose(battle.state, safe);
  }

  static snapshot(store: CreatureStore): { hp: number[]; slots: number[] } {
    return { hp: this.party.map(id => store.get(id).state.hp), slots: [...store.get('mage').state.slots ?? []] };
  }

  static fight(store: CreatureStore, enemies: string[], seed: string,
    { index, policy }: { index: number; policy: GauntletPolicy }): GauntletFight {
    const content = new Content(`build-gauntlet:${seed}:enemies:${index}`);
    const ids = enemies.map((kind, number) => {
      const id = `enemy-${index}-${number}`;
      store.insert(content.createCreature(ItemCatalog.canon, id, {
        raceId: kind === 'goblin_archer' ? 'goblin' : kind,
        ...kind === 'goblin_archer' ? { classId: 'ranger', weapon: 'shortbow' } : {},
        ...kind === 'goblin' ? { classId: 'commoner' } : {},
      }));
      return id;
    });
    const before = this.snapshot(store);
    const battle = Battle.encounter(store, [...this.party.map(creatureId => ({ creatureId, team: 'fighters' as const })),
      ...ids.map(creatureId => ({ creatureId, team: 'goblins' as const }))], { seed: `${seed}:fight:${index}`, maxTurns: 100 });
    while (!battle.view.outcome) { battle.step(this.choose(battle, policy)); }
    const actions: Record<string, number> = {};
    let damage = 0, warriorDamage = 0, friendlyDamage = 0;
    for (const event of battle.record) {
      if (event.type === 'action' && event.command.actor === 'mage') {
        actions[event.command.ability] = (actions[event.command.ability] ?? 0) + 1;
      }
      if (event.type === 'damage' && event.actor === 'mage') {
        if (this.party.includes(event.target)) { friendlyDamage += event.amount; } else { damage += event.amount; }
      }
      if (event.type === 'damage' && event.actor === 'warrior' && !this.party.includes(event.target)) {
        warriorDamage += event.amount;
      }
    }
    return { enemies, outcome: battle.view.outcome!, turns: battle.view.turn, before, after: this.snapshot(store),
      actions, damage, warriorDamage, friendlyDamage };
  }

  static trial(track: GauntletTrack, policy: GauntletPolicy, staff: GauntletStaff,
    options: string | { seed: string; weapon: GauntletWeapon }): GauntletTrial {
    const seed = typeof options === 'string' ? options : options.seed;
    const weapon = typeof options === 'string' ? 'starting' : options.weapon;
    const store = this.company(seed, staff, weapon), mage = store.get('mage');
    const spells = [...mage.base.abilities, ...mage.state.learnedAbilities];
    const fights: GauntletFight[] = [];
    for (const [index, enemies] of this.tracks[track].entries()) {
      const fight = this.fight(store, enemies, seed, { index, policy });
      fights.push(fight);
      if (fight.outcome !== 'fighters') { break; }
    }
    return { seed, policy, staff, weapon, track, spells, fights,
      completed: fights.length === this.tracks[track].length && fights.every(fight => fight.outcome === 'fighters') };
  }

  static report(seed: string, samples: number) {
    if (!Number.isSafeInteger(samples) || samples < 1) { throw new Error('Samples must be a positive integer'); }
    const trials = (Object.keys(this.tracks) as GauntletTrack[]).flatMap(track => this.policies.flatMap(policy =>
      this.staves.flatMap(staff => Array.from({ length: samples }, (_, index) =>
        this.trial(track, policy, staff, `${seed}:${index}`)))));
    return { seed, samples, assumptions: [
      'Level-five human warrior, vitalist cleric and evoker; fixed scores, generated starting gear and real advancement.',
      'Each trial starts fresh; within a track there is no rest or restoration between fights.',
      'A scripted mage prefers its named spells without catching allies; all other choices use engine tactics.',
      'The same seed is paired across builds, but different actions change subsequent random draws.',
      'Dragon is one encounter, not a sustained gauntlet. Gear is granted for comparison, not earned in the trial.',
    ], trials };
  }

  static martialReport(seed: string, samples: number) {
    if (!Number.isSafeInteger(samples) || samples < 1) { throw new Error('Samples must be a positive integer'); }
    const trials = (Object.keys(this.tracks) as GauntletTrack[]).flatMap(track => this.weapons.flatMap(weapon =>
      Array.from({ length: samples }, (_, index) =>
        this.trial(track, 'gravity', 'staff_of_power', { seed: `${seed}:${index}`, weapon }))));
    return { seed, samples, assumptions: [
      'The same company, gravity policy and Staff of Power; only the warrior weapon changes.',
      'Starting gear is generated; other weapons are granted, not earned. Tracks carry resources without rests.',
      'The dragon is one encounter; these trials compare tactics, not optimal player choices or item drop rates.',
    ], trials };
  }
}

if (import.meta.main) {
  const seed = process.argv.find(argument => argument.startsWith('--seed='))?.slice(7) ?? 'build-gauntlet';
  const samples = Number(process.argv.find(argument => argument.startsWith('--samples='))?.slice(10) ?? 1);
  const report = process.argv.includes('--martial') ? BuildGauntlet.martialReport(seed, samples)
    : BuildGauntlet.report(seed, samples);
  console.log(JSON.stringify(report, null, 2));
}