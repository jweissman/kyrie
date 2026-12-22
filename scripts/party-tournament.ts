import { Battle } from '../src/arena';
import { Content } from '../src/content';
import { CombatProjection } from '../src/combat-projection';
import { ItemCatalog } from '../src/item-catalog';
import { Formations } from '../src/rules/formations';
import type { CombatEvent, Fighter } from '../src/model';

export interface PartyTrial {
  party: string[]; enemy: string; seed: string; formations: string[]; outcome: string; turns: number;
  members: { id: string; calling: string; abilities: string[]; traits: string[];
    equipment: Fighter['equipment']; damage: number; healing: number; actions: Record<string, number>;
    hp: number; maxHp: number }[];
}

export interface PartySummary {
  party: string[]; enemy: string; trials: number; wins: number; losses: number; draws: number; escaped: number;
  meanSurvivors: number; meanRemainingHp: number; meanTurns: number;
  contributions: { calling: string; members: number; damage: number; healing: number;
    actions: Record<string, number> }[];
}

export class PartyTournament {
  static readonly parties = [
    ['warrior', 'thief', 'mage'], ['cleric', 'cleric', 'cleric'],
    ['warrior', 'warrior', 'warrior'], ['mage', 'mage', 'mage'],
    ['warrior', 'cleric', 'mage'], ['thief', 'thief', 'thief'],
  ];
  static total(events: readonly CombatEvent[], actor: string, kind: 'damage' | 'heal'): number {
    return events.reduce((sum, event) => sum + (event.type === kind && event.actor === actor ? event.amount : 0), 0);
  }
  static trial(party: readonly string[], enemy: string, seed: string): PartyTrial {
    if (party.length !== 3) { throw new Error('A party must have three members'); }
    const content = new Content(`party:${seed}`);
    const formations = Formations.recognize(party.map(classId => ({ classId, raceId: 'human' })));
    const members = party.map((classId, index) => CombatProjection.fighter(ItemCatalog.canon,
      content.createCreature(ItemCatalog.canon, `party-${index}`, { classId, raceId: 'human', formations }), 'fighters'));
    const enemies = Array.from({ length: 3 }, (_, index) => enemy === 'goblin'
      ? content.character('commoner', `enemy-${index}`, 'goblins', 'goblin')
      : content.creature(enemy, `enemy-${index}`, 'goblins'));
    const battle = new Battle({ id: 'party-tournament', combatants: [...members, ...enemies],
      abilities: Content.abilities }, seed, 90);
    while (!battle.view.outcome) { battle.step(battle.chosen()); }
    const events: readonly CombatEvent[] = battle.record;
    return { party: [...party], enemy, seed, formations, outcome: battle.view.outcome!, turns: battle.view.turn,
      members: members.map(member => {
        const actions: Record<string, number> = {};
        for (const event of events) {
          if (event.type === 'action' && event.command.actor === member.id) {
            actions[event.command.ability] = (actions[event.command.ability] ?? 0) + 1;
          }
        }
        return { id: member.id, calling: member.classId!, abilities: member.abilities, traits: member.traits ?? [],
          equipment: member.equipment, damage: PartyTournament.total(events, member.id, 'damage'),
          healing: PartyTournament.total(events, member.id, 'heal'), actions,
          hp: battle.view.combatants.find(fighter => fighter.id === member.id)?.hp ?? 0, maxHp: member.maxHp };
      }) };
  }
  static summarize(trials: PartyTrial[]): PartySummary[] {
    const groups = new Map<string, PartyTrial[]>();
    for (const trial of trials) {
      const key = JSON.stringify([trial.party, trial.enemy]);
      groups.set(key, [...groups.get(key) ?? [], trial]);
    }
    return [...groups.values()].map(group => {
      const first = group[0]!, count = group.length;
      const contributions = [...new Set(first.party)].map(calling => {
        const members = group.flatMap(trial => trial.members.filter(member => member.calling === calling));
        const actions: Record<string, number> = {};
        for (const member of members) {
          for (const [ability, uses] of Object.entries(member.actions)) {
            actions[ability] = (actions[ability] ?? 0) + uses;
          }
        }
        return { calling, members: members.length, damage: members.reduce((sum, member) => sum + member.damage, 0),
          healing: members.reduce((sum, member) => sum + member.healing, 0), actions };
      });
      return { party: first.party, enemy: first.enemy, trials: count,
        wins: group.filter(trial => trial.outcome === 'fighters').length,
        losses: group.filter(trial => trial.outcome === 'goblins').length,
        draws: group.filter(trial => trial.outcome === 'draw').length,
        escaped: group.filter(trial => trial.outcome === 'escaped').length,
        meanSurvivors: group.reduce((sum, trial) =>
          sum + trial.members.filter(member => member.hp > 0).length, 0) / count,
        meanRemainingHp: group.reduce((sum, trial) =>
          sum + trial.members.reduce((hp, member) => hp + member.hp, 0), 0) / count,
        meanTurns: group.reduce((sum, trial) => sum + trial.turns, 0) / count, contributions };
    });
  }
  static report(seed = 'party', trials = 1): {
    seed: string; assumptions: string[]; summary: PartySummary[]; trials: PartyTrial[] } {
    if (!Number.isSafeInteger(trials) || trials < 1) { throw new Error('Trials must be a positive integer'); }
    const results = PartyTournament.parties.flatMap(party => ['goblin', 'wolf'].flatMap(enemy =>
      Array.from({ length: trials }, (_, index) => PartyTournament.trial(party, enemy, `${seed}:${index}`))));
    return { seed, assumptions: ['Three generated level-one human characters with recognized formations against three enemies.',
      'Engine tactics control both sides; no resting, exploration, or player decisions.',
      'Build choices and random draws vary with seed and party position; this is not a class balance verdict.'],
    summary: PartyTournament.summarize(results), trials: results };
  }
}

if (import.meta.main) {
  const seed = process.argv.find(argument => argument.startsWith('--seed='))?.slice(7) ?? 'party';
  const trials = Number(process.argv.find(argument => argument.startsWith('--trials='))?.slice(9) ?? 1);
  console.log(JSON.stringify(PartyTournament.report(seed, trials), null, 2));
}