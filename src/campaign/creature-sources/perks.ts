import { Advancement } from '../../rules/advancement';
import { DeclaredChoices } from '../declared-choices';
import { PersonaFacts } from '../persona-facts';
import type { Band, BandSource } from './source';
import { Written } from './written';
import type { Change } from 'kyr-lang';

// The perks that each of them could take now, and those that each of the player's company has.
export class PerksTaken implements BandSource {
  readonly writes = ['perkOpen', 'holdsPerk'];
  readonly revised = ['holdsPerk'];
  readonly world = ['stationOf'];
  readonly creature = ['advances', 'traits', 'role', 'gold', 'hp', 'level', 'strength', 'dexterity', 'intelligence',
    'wisdom', 'backgroundId', 'professionId', 'skills', 'classId', 'charisma', 'persona', 'constitution',
    'abilities', 'learnedAbilities', 'terrain', 'maxSlots'];
  of(band: Band): Change[] {
    const { actor, members, scope: { world, has, references } } = band;
    const company = PersonaFacts.company(world, actor.id, members);
    return [...has.has('perkOpen') ? Written.open(band, 'perkOpen', c =>
      DeclaredChoices.of(world.module, 'perk', Advancement.perks(c, company))) : [],
    ...actor.player && has.has('holdsPerk') ? Written.rows(world, 'holdsPerk', members.map(c => references.get(c.id)!),
      DeclaredChoices.perks(world.module, members, references).flatMap(([who, ids]) => ids.map(id => [who, id]))) : []];
  }
}
