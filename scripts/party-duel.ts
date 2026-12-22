import { Battle } from '../src/arena';
import { CombatProjection } from '../src/combat-projection';
import { Content } from '../src/content';
import { ItemCatalog } from '../src/item-catalog';
import { Formations } from '../src/rules/formations';
import type { Fighter, Team } from '../src/model';
import { PartyTournament } from './party-tournament';

export interface DuelResult {
  left: string[]; right: string[]; seed: string; level: number; formationsEnabled: boolean; swapped: boolean;
  suppressed: { left: string[]; right: string[] };
  formations: { left: string[]; right: string[] }; winner: 'left' | 'right' | 'draw' | 'escaped'; turns: number;
  members: { id: string; side: 'left' | 'right'; calling: string; traits: string[]; abilities: string[];
    equipment: Fighter['equipment']; hp: number; maxHp: number; damage: number; healing: number;
    actions: Record<string, number> }[];
}

export interface DuelMatchup {
  left: string[]; right: string[]; formationsEnabled: boolean; fights: number;
  leftWins: number; rightWins: number; draws: number; escaped: number;
  leftAsFighters: { wins: number; fights: number }; rightAsFighters: { wins: number; fights: number };
}

export interface FormationComparison {
  left: string[]; right: string[]; pairs: number; changedWinners: number;
  without: { left: number; right: number; other: number }; with: { left: number; right: number; other: number };
}

export class PartyDuel {
  static readonly parties = [...PartyTournament.parties, ['warrior', 'cleric', 'thief']];
  static formation(party: readonly string[]): string[] {
    return Formations.recognize(party.map(classId => ({ classId, raceId: 'human' })));
  }
  static build(party: readonly string[],
    { team, seed, level, formationsEnabled }: {
      team: Team; seed: string; level: number; formationsEnabled: boolean }): Fighter[] {
    return this.buildWith(party, { team, seed, level,
      formations: formationsEnabled ? this.formation(party) : [] });
  }
  static buildWith(party: readonly string[],
    { team, seed, level, formations }: { team: Team; seed: string; level: number; formations: string[] }): Fighter[] {
    const identity = party.join('_');
    const content = new Content(`party-duel:${seed}:${identity}`);
    return party.map((classId, index) => CombatProjection.fighter(ItemCatalog.canon,
      content.createCreature(ItemCatalog.canon, `${identity}-${index}`, {
        classId, raceId: 'human', level, formations
      }), team));
  }
  static fight(left: readonly string[], right: readonly string[], seed: string,
    options: { level?: number; swapped?: boolean; formations?: boolean;
      suppress?: { left?: string[]; right?: string[] } } = {}): DuelResult {
    if (left.length !== 3 || right.length !== 3) { throw new Error('Each party must have three members'); }
    const level = options.level ?? 1, swapped = options.swapped ?? false;
    const formationsEnabled = options.formations ?? true;
    if (!Number.isSafeInteger(level) || level < 1 || level > 20) { throw new Error('Level must be between 1 and 20'); }
    const leftTeam: Team = swapped ? 'goblins' : 'fighters', rightTeam: Team = swapped ? 'fighters' : 'goblins';
    const suppressed = { left: options.suppress?.left ?? [], right: options.suppress?.right ?? [] };
    const formations = {
      left: formationsEnabled ? this.formation(left).filter(id => !suppressed.left.includes(id)) : [],
      right: formationsEnabled ? this.formation(right).filter(id => !suppressed.right.includes(id)) : [] };
    const leftMembers = this.buildWith(left, { team: leftTeam, seed, level, formations: formations.left });
    const rightMembers = this.buildWith(right, { team: rightTeam, seed, level, formations: formations.right });
    if (JSON.stringify(left) === JSON.stringify(right)) {
      leftMembers.forEach(member => { member.id += '-left'; });
      rightMembers.forEach(member => { member.id += '-right'; });
    }
    const leftIds = new Set(leftMembers.map(member => member.id));
    const members = [...leftMembers, ...rightMembers].sort((first, second) => first.id.localeCompare(second.id));
    const battle = new Battle({ id: 'party-duel', combatants: members, abilities: Content.abilities }, seed, 120);
    while (!battle.view.outcome) { battle.step(battle.chosen()); }
    const outcome = battle.view.outcome!;
    const winner = outcome === 'fighters' || outcome === 'goblins'
      ? (outcome === leftTeam ? 'left' : 'right') : outcome;
    return { left: [...left], right: [...right], seed, level, swapped, formationsEnabled, suppressed,
      formations, winner, turns: battle.view.turn,
      members: members.map(member => {
        const actions: Record<string, number> = {};
        for (const event of battle.record) {
          if (event.type === 'action' && event.command.actor === member.id) {
            actions[event.command.ability] = (actions[event.command.ability] ?? 0) + 1;
          }
        }
        return { id: member.id, side: leftIds.has(member.id) ? 'left' : 'right', calling: member.classId!,
          traits: member.traits ?? [], abilities: member.abilities, equipment: member.equipment,
          hp: battle.view.combatants.find(fighter => fighter.id === member.id)?.hp ?? 0, maxHp: member.maxHp,
          damage: PartyTournament.total(battle.record, member.id, 'damage'),
          healing: PartyTournament.total(battle.record, member.id, 'heal'), actions };
      }) };
  }
  static matchups(results: readonly DuelResult[]): DuelMatchup[] {
    const groups = new Map<string, DuelResult[]>();
    for (const result of results) {
      const key = JSON.stringify([result.left, result.right, result.formationsEnabled]);
      groups.set(key, [...groups.get(key) ?? [], result]);
    }
    return [...groups.values()].map(group => {
      const first = group[0]!, leftFighters = group.filter(result => !result.swapped);
      const rightFighters = group.filter(result => result.swapped);
      return { left: first.left, right: first.right, formationsEnabled: first.formationsEnabled, fights: group.length,
        leftWins: group.filter(result => result.winner === 'left').length,
        rightWins: group.filter(result => result.winner === 'right').length,
        draws: group.filter(result => result.winner === 'draw').length,
        escaped: group.filter(result => result.winner === 'escaped').length,
        leftAsFighters: { fights: leftFighters.length,
          wins: leftFighters.filter(result => result.winner === 'left').length },
        rightAsFighters: { fights: rightFighters.length,
          wins: rightFighters.filter(result => result.winner === 'right').length } };
    });
  }
  static rankings(matchups: readonly DuelMatchup[], formationsEnabled: boolean): {
    party: string[]; wins: number; losses: number; draws: number; escaped: number; fights: number }[] {
    return this.parties.map(party => {
      const key = JSON.stringify(party);
      const rows = matchups.filter(row => row.formationsEnabled === formationsEnabled
        && (JSON.stringify(row.left) === key || JSON.stringify(row.right) === key));
      return { party, wins: rows.reduce((sum, row) =>
        sum + (JSON.stringify(row.left) === key ? row.leftWins : row.rightWins), 0),
        losses: rows.reduce((sum, row) => sum + (JSON.stringify(row.left) === key ? row.rightWins : row.leftWins), 0),
        draws: rows.reduce((sum, row) => sum + row.draws, 0), escaped: rows.reduce((sum, row) => sum + row.escaped, 0),
        fights: rows.reduce((sum, row) => sum + row.fights, 0) };
    }).sort((left, right) => right.wins - left.wins || left.losses - right.losses);
  }
  static counts(rows: readonly DuelResult[]): { left: number; right: number; other: number } {
    return { left: rows.filter(result => result.winner === 'left').length,
      right: rows.filter(result => result.winner === 'right').length,
      other: rows.filter(result => result.winner !== 'left' && result.winner !== 'right').length };
  }
  static isolate(trait: string, seed: string, { samples, level, party: selected }: {
    samples: number; level: number; party?: string[] }): {
    trait: string; party: string[]; opponents: { party: string[]; pairs: number; changedWinners: number;
      without: ReturnType<typeof PartyDuel.counts>; with: ReturnType<typeof PartyDuel.counts>;
      healingWithout: number; healingWith: number }[]; fights: DuelResult[] } {
    if (!Number.isSafeInteger(samples) || samples < 1) { throw new Error('Samples must be a positive integer'); }
    const candidates = this.parties.filter(candidate => this.formation(candidate).includes(trait));
    if (!candidates.length) { throw new Error(`No tournament party forms ${trait}`); }
    if (!selected && candidates.length > 1) { throw new Error(`${trait} has multiple parties; choose --party`); }
    const party = selected ? candidates.find(candidate => JSON.stringify(candidate) === JSON.stringify(selected))
      : candidates[0];
    if (!party) { throw new Error(`The selected party does not form ${trait}`); }
    const fights: DuelResult[] = [];
    const opponents = this.parties.filter(candidate => candidate !== party).map(opponent => {
      const withTrait: DuelResult[] = [], withoutTrait: DuelResult[] = [];
      for (let sample = 0; sample < samples; sample++) {
        for (const swapped of [false, true]) {
          const key = `${seed}:${sample}`;
          withTrait.push(this.fight(party, opponent, key, { level, swapped }));
          withoutTrait.push(this.fight(party, opponent, key, { level, swapped, suppress: { left: [trait] } }));
        }
      }
      fights.push(...withTrait, ...withoutTrait);
      return { party: opponent, pairs: withTrait.length,
        changedWinners: withTrait.filter((result, index) => result.winner !== withoutTrait[index]!.winner).length,
        without: this.counts(withoutTrait), with: this.counts(withTrait),
        healingWithout: this.healing(withoutTrait), healingWith: this.healing(withTrait) };
    });
    return { trait, party, opponents, fights };
  }
  static healing(fights: readonly DuelResult[]): number {
    return fights.reduce((sum, fight) => sum + fight.members.filter(member => member.side === 'left')
      .reduce((healed, member) => healed + member.healing, 0), 0);
  }
  static comparisons(results: readonly DuelResult[], matchups: readonly DuelMatchup[]): FormationComparison[] {
    return matchups.filter(row => row.formationsEnabled).map(row => {
      const samePair = results.filter(result => JSON.stringify(result.left) === JSON.stringify(row.left)
        && JSON.stringify(result.right) === JSON.stringify(row.right));
      const enabled = samePair.filter(result => result.formationsEnabled);
      const baseline = samePair.filter(result => !result.formationsEnabled);
      const paired = enabled.map(result => ({ enabled: result, baseline: baseline.find(other =>
        other.seed === result.seed && other.swapped === result.swapped) }));
      return { left: row.left, right: row.right, pairs: paired.filter(pair => pair.baseline).length,
        changedWinners: paired.filter(pair => pair.baseline && pair.baseline.winner !== pair.enabled.winner).length,
        without: this.counts(baseline), with: this.counts(enabled) };
    });
  }
  static beats(matchups: readonly DuelMatchup[], formationsEnabled: boolean, left: string[], right: string[]): boolean {
    const leftKey = JSON.stringify(left), rightKey = JSON.stringify(right);
    const row = matchups.find(match => match.formationsEnabled === formationsEnabled
      && ((JSON.stringify(match.left) === leftKey && JSON.stringify(match.right) === rightKey)
        || (JSON.stringify(match.left) === rightKey && JSON.stringify(match.right) === leftKey)));
    if (!row) { return false; }
    return JSON.stringify(row.left) === leftKey ? row.leftWins > row.rightWins : row.rightWins > row.leftWins;
  }
  static cycles(matchups: readonly DuelMatchup[], formationsEnabled: boolean): string[][][] {
    const cycles: string[][][] = [];
    for (let first = 0; first < this.parties.length; first++) {
      for (let second = first + 1; second < this.parties.length; second++) {
        for (let third = second + 1; third < this.parties.length; third++) {
          const firstParty = this.parties[first]!, secondParty = this.parties[second]!;
          const thirdParty = this.parties[third]!;
          if (this.beats(matchups, formationsEnabled, firstParty, secondParty)
            && this.beats(matchups, formationsEnabled, secondParty, thirdParty)
            && this.beats(matchups, formationsEnabled, thirdParty, firstParty)) {
            cycles.push([firstParty, secondParty, thirdParty]);
          } else if (this.beats(matchups, formationsEnabled, firstParty, thirdParty)
            && this.beats(matchups, formationsEnabled, thirdParty, secondParty)
            && this.beats(matchups, formationsEnabled, secondParty, firstParty)) {
            cycles.push([firstParty, thirdParty, secondParty]);
          }
        }
      }
    }
    return cycles;
  }
  static report(seed = 'party-duel', samples = 1, level = 1): {
    seed: string; samples: number; level: number; assumptions: string[]; matchups: DuelMatchup[];
    rankings: { withoutFormations: ReturnType<typeof PartyDuel.rankings>;
      withFormations: ReturnType<typeof PartyDuel.rankings> };
    comparisons: FormationComparison[]; cycles: { withoutFormations: string[][][]; withFormations: string[][][] };
    fights: DuelResult[] } {
    if (!Number.isSafeInteger(samples) || samples < 1) { throw new Error('Samples must be a positive integer'); }
    const fights: DuelResult[] = [];
    for (let left = 0; left < this.parties.length; left++) {
      for (let right = left + 1; right < this.parties.length; right++) {
        for (let sample = 0; sample < samples; sample++) {
          for (const formations of [false, true]) {
            for (const swapped of [false, true]) {
              fights.push(this.fight(this.parties[left]!, this.parties[right]!, `${seed}:${sample}`,
                { level, formations, swapped }));
            }
          }
        }
      }
    }
    const matchups = this.matchups(fights);
    return { seed, samples, level, assumptions: [
      'Three generated human characters per party; each fight starts fresh.',
      'Each seed is played with and without actual formation traits, and each team plays both engine sides.',
      'Engine tactics and combat rules differ by side; mirroring exposes rather than removes that bias.',
      'Both parties receive or lose their formations together; comparisons do not isolate either bonus.',
      'Cycles use observed majority wins only, without significance testing; tied matchups are not wins.',
      'Damage and healing are event totals, not a causal attribution; no confidence or balance is implied.'
    ], matchups, rankings: { withoutFormations: this.rankings(matchups, false),
      withFormations: this.rankings(matchups, true) }, comparisons: this.comparisons(fights, matchups),
    cycles: { withoutFormations: this.cycles(matchups, false), withFormations: this.cycles(matchups, true) }, fights };
  }
}

if (import.meta.main) {
  const seed = process.argv.find(argument => argument.startsWith('--seed='))?.slice(7) ?? 'party-duel';
  const samples = Number(process.argv.find(argument => argument.startsWith('--samples='))?.slice(10) ?? 1);
  const level = Number(process.argv.find(argument => argument.startsWith('--level='))?.slice(8) ?? 1);
  const isolate = process.argv.find(argument => argument.startsWith('--isolate='))?.slice(10);
  const party = process.argv.find(argument => argument.startsWith('--party='))?.slice(8).split(',');
  const report = isolate ? PartyDuel.isolate(isolate, seed, { samples, level, party })
    : PartyDuel.report(seed, samples, level);
  const summary = process.argv.includes('--summary');
  console.log(JSON.stringify(report, (key, value) => summary && key === 'fights' && Array.isArray(value)
    ? undefined : value, 2));
}