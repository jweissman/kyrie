import { describe, expect, it } from 'bun:test';
import { CombatArchetypeSim, type CombatRole } from '../scripts/combat-archetype-sim';
import { PartyTournament } from '../scripts/party-tournament';
import { PartyDuel, type DuelMatchup } from '../scripts/party-duel';
import { Effects } from '../src/effects';
import { BuildGauntlet } from '../scripts/build-gauntlet';
import { Tactics } from '../src/tactics';
import { Content } from '../src/content';

describe('combat archetype and ancestry tournament', () => {
  it('carries wounds and spent spells through a replayable, legal gravity gauntlet', () => {
    const trial = BuildGauntlet.trial('pack', 'gravity', 'staff_of_power', 'gauntlet-test');
    expect(BuildGauntlet.trial('pack', 'gravity', 'staff_of_power', 'gauntlet-test')).toEqual(trial);
    expect(trial.spells).toContain('gravity_press');
    expect(trial.spells).toContain('gravity_well');
    expect(trial.fights.some(fight => (fight.actions.gravity_well ?? 0) + (fight.actions.gravity_press ?? 0) > 0))
      .toBe(true);
    expect(trial.fights.length).toBeGreaterThan(1);
    for (let index = 1; index < trial.fights.length; index++) {
      expect(trial.fights[index]!.before).toEqual(trial.fights[index - 1]!.after);
    }
    expect(trial.fights.every(fight => fight.friendlyDamage === 0)).toBe(true);
    const rear = BuildGauntlet.trial('backline', 'gravity', 'staff_of_power', 'gravity-design:0');
    const fire = BuildGauntlet.trial('backline', 'fire', 'staff_of_power', 'gravity-design:0');
    expect(rear.fights.some(fight => (fight.actions.gravity_well ?? 0) > 0)).toBe(true);
    expect(fire.fights.some(fight => (fight.actions.fireball ?? 0) > 0)).toBe(true);
    expect(rear.fights.every(fight => !fight.actions.fireball && !fight.actions.scorching_ray)).toBe(true);
    expect(fire.fights.every(fight => !fight.actions.gravity_press && !fight.actions.gravity_well)).toBe(true);
    expect([...rear.fights, ...fire.fights].every(fight => fight.friendlyDamage === 0)).toBe(true);
    const elite = BuildGauntlet.trial('dragon', 'gravity', 'staff_of_power',
      { seed: 'gravity-design:0', weapon: 'blade_of_the_last_watch' });
    expect(elite.weapon).toBe('blade_of_the_last_watch');
    expect(elite.fights[0]!.warriorDamage).toBeGreaterThan(0);
  });
  it('estimates dynamic dice without random draws or leaking one trial into another', () => {
    const caster = new Content('estimate').character('mage', 'mage', 'fighters');
    caster.level = 5;
    for (let count = 0; count < 10; count++) {
      expect(Tactics.worst(Content.ability('burning_hands')!, caster)).toBe(20);
    }
    const before = BuildGauntlet.trial('fire_resistant', 'gravity', 'staff_of_power', 'gravity-design:0');
    BuildGauntlet.trial('backline', 'fire', 'staff_of_cinders', 'gravity-design:2');
    expect(BuildGauntlet.trial('fire_resistant', 'gravity', 'staff_of_power', 'gravity-design:0')).toEqual(before);
  });
  it('fights real parties on either side and grants each the formation its composition earns', () => {
    const clerics = ['cleric', 'cleric', 'cleric'], warriors = ['warrior', 'warrior', 'warrior'];
    const plain = PartyDuel.build(clerics, { team: 'fighters', seed: 'duel', level: 1, formationsEnabled: false });
    const synod = PartyDuel.build(clerics, { team: 'fighters', seed: 'duel', level: 1, formationsEnabled: true });
    const otherSide = PartyDuel.build(clerics, { team: 'goblins', seed: 'duel', level: 1, formationsEnabled: true });
    expect(plain.every(member => !member.traits?.includes('synodist'))).toBe(true);
    expect(synod.every(member => member.traits?.includes('synodist'))).toBe(true);
    expect(synod.map(member => Effects.modifiers(member).bonusHealing)).toEqual(['1d4', '1d4', '1d4']);
    expect(synod.map(member => [member.hp, member.abilities, member.equipment]))
      .toEqual(plain.map(member => [member.hp, member.abilities, member.equipment]));
    expect(synod.map(member => [member.hp, member.abilities, member.traits, member.equipment]))
      .toEqual(otherSide.map(member => [member.hp, member.abilities, member.traits, member.equipment]));
    expect(PartyDuel.formation(warriors)).toContain('warbander');
    const result = PartyDuel.fight(clerics, warriors, 'duel');
    expect(PartyDuel.fight(clerics, warriors, 'duel')).toEqual(result);
    expect(PartyDuel.fight(clerics, warriors, 'duel', { swapped: true }).members.map(member => member.calling))
      .toEqual(result.members.map(member => member.calling));
    expect(result.formations.left).toContain('synodist');
    expect(result.formations.right).toContain('warbander');
    expect(['left', 'right', 'draw', 'escaped']).toContain(result.winner);
    const mirrored = PartyDuel.fight(clerics, warriors, 'duel', { swapped: true });
    const reversed = PartyDuel.fight(warriors, clerics, 'duel', { swapped: true });
    expect(reversed.winner).toBe(result.winner === 'left' ? 'right'
      : result.winner === 'right' ? 'left' : result.winner);
    expect(reversed.members.map(member => [member.id, member.hp, member.actions]))
      .toEqual(result.members.map(member => [member.id, member.hp, member.actions]));
    const summary = PartyDuel.matchups([result, mirrored])[0]!;
    expect([summary.fights, summary.leftAsFighters.fights, summary.rightAsFighters.fights]).toEqual([2, 1, 1]);
    expect(summary.leftWins + summary.rightWins + summary.draws + summary.escaped).toBe(2);
    const without = PartyDuel.fight(clerics, warriors, 'duel', { formations: false });
    expect(without.formations.left).toEqual([]);
    const comparison = PartyDuel.comparisons([result, without], PartyDuel.matchups([result, without]))[0]!;
    expect(comparison.pairs).toBe(1);
    expect(comparison.changedWinners).toBe(result.winner === without.winner ? 0 : 1);
    const isolated = PartyDuel.fight(clerics, warriors, 'duel', { suppress: { left: ['synodist'] } });
    expect(isolated.formations.left).toContain('accordant');
    expect(isolated.formations.left).not.toContain('synodist');
    expect(isolated.formations.right).toEqual(result.formations.right);
    expect(isolated.members.filter(member => member.side === 'right').map(member => member.traits))
      .toEqual(result.members.filter(member => member.side === 'right').map(member => member.traits));
    expect(() => PartyDuel.isolate('accordant', 'duel', { samples: 1, level: 1 })).toThrow('choose --party');
    expect(() => PartyDuel.isolate('missing', 'duel', { samples: 1, level: 1 })).toThrow('No tournament party');
  });
  it('finds only cycles supported by strict matchup majorities', () => {
    const clerics = ['cleric', 'cleric', 'cleric'], warriors = ['warrior', 'warrior', 'warrior'];
    const mixed = ['warrior', 'cleric', 'thief'];
    const base = { formationsEnabled: true, fights: 4, leftWins: 3, rightWins: 1, draws: 0, escaped: 0,
      leftAsFighters: { wins: 1, fights: 2 }, rightAsFighters: { wins: 1, fights: 2 } };
    const rows: DuelMatchup[] = [{ ...base, left: clerics, right: mixed }, { ...base, left: mixed, right: warriors },
      { ...base, left: warriors, right: clerics }];
    expect(PartyDuel.cycles(rows, true)).toEqual([[clerics, mixed, warriors]]);
    rows[2] = { ...rows[2]!, leftWins: 2, rightWins: 2 };
    expect(PartyDuel.cycles(rows, true)).toEqual([]);
    expect(PartyDuel.cycles(rows, false)).toEqual([]);
  });
  it('replays a party fight and records the actual members and actions', () => {
    const party = ['warrior', 'cleric', 'mage'];
    const trial = PartyTournament.trial(party, 'goblin', 'party-test');
    expect(PartyTournament.trial(party, 'goblin', 'party-test')).toEqual(trial);
    expect(trial.members.map(member => member.calling)).toEqual(party);
    expect(trial.formations).toContain('adventurer');
    expect(trial.members.every(member => member.traits.includes('adventurer'))).toBe(true);
    expect(['fighters', 'goblins', 'draw', 'escaped']).toContain(trial.outcome);
    expect(trial.members.some(member => Object.keys(member.actions).length > 0)).toBe(true);
    expect(trial.members.every(member => member.damage >= 0 && member.healing >= 0)).toBe(true);
    const summary = PartyTournament.summarize([trial, trial])[0]!;
    expect(summary.trials).toBe(2);
    expect(summary.wins + summary.losses + summary.draws + summary.escaped).toBe(2);
    expect(summary.contributions.map(member => member.calling)).toEqual(party);
    expect(summary.contributions[0]!.damage).toBe(trial.members[0]!.damage * 2);
    expect(() => PartyTournament.report('invalid', 0)).toThrow();
  });
  it('keeps a six-role rock-paper-scissors cycle and measures complete matches', () => {
    const report = CombatArchetypeSim.report();
    expect(CombatArchetypeSim.roleWins.skirmisher).toContain('fighter');
    expect(CombatArchetypeSim.roleWins.fighter).toContain('tank');
    expect(CombatArchetypeSim.roleWins.tank).toContain('healer');
    expect(CombatArchetypeSim.roleWins.healer).toContain('blaster');
    expect(CombatArchetypeSim.roleWins.blaster).toContain('controller');
    expect(CombatArchetypeSim.roleWins.controller).toContain('skirmisher');
    expect(report.complete).toHaveLength(1);
    expect(report.complete[0]!.ids).toHaveLength(4);
  });
  it('drops a species into the same tournament and names undifferentiated ancestry needs', () => {
    const report = CombatArchetypeSim.report();
    expect(report.ancestries.elf).toContain('skirmisher');
    expect(report.ancestries.dwarf).toContain('tank');
    expect(report.ancestries.gnoll).toContain('skirmisher');
    expect((report.ancestries.human ?? []).length).toBeGreaterThan(0);
    expect((report.ancestryDifferentiation.human ?? []).length).toBeGreaterThan(0);
  });
  it('assigns every calling a stable combat role and can measure its RPS matchup', () => {
    const report = CombatArchetypeSim.report();
    const roles = new Set<CombatRole>(['skirmisher', 'tank', 'fighter', 'healer', 'controller', 'blaster']);
    expect(Object.values(report.callings).every(role => roles.has(role))).toBe(true);
    expect(report.callings.warrior).toBe('tank');
    expect(report.callings.mage).toBe('blaster');
    expect(report.callings.thief).toBe('skirmisher');
    expect(CombatArchetypeSim.match('skirmisher', 'fighter').winner).toBe('skirmisher');
    expect(CombatArchetypeSim.match('fighter', 'tank').winner).toBe('fighter');
  });
});
