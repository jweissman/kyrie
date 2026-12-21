import { describe, expect, it } from 'bun:test';
import { Canon, FantasyRules } from '../../src/canon/canon';
import { Installed, type InstalledDomain } from '../../src/ports/installed';
import { RuleConstants, type RuleConstantsDomain } from '../../src/ports/rule-constants';
import { Advancement } from '../../src/rules/advancement';
import { DailyUses } from '../../src/rules/daily-uses';
import { Flight } from '../../src/rules/flight';
import { LevelDrain } from '../../src/rules/level-drain';

// The runtime asks a rules domain's numbers and named ids through a port the domain answers (platform separation's
// stage 3, doc/architecture/mission-22/beta/canon-ports.md (archived: docs-prune-2026-12-28)): the fantasy rules answer
// from the canon's vocabulary where
// the canon is loaded; a made-up domain (a ship's, with its own odds of breaking off and its own word for a crew member
// worn down) answers the same rules within its own scope, and the canon's answer is untouched after.
const fantasy = FantasyRules.ruleConstants!;
const ship: RuleConstantsDomain = {
  ...fantasy, damageTypes: ['kinetic', 'thermal'], physicalDamage: ['kinetic'], saveKinds: { systems: 'intelligence' },
  combat: { ...fantasy.combat, flee: [{ die: '1d6', atMost: 2 }], castings: { base: 0, perLevel: 2 },
    ids: { ...fantasy.combat.ids, drained: 'fatigued' } },
  advancement: { thresholds: [500], species: {}, ancestry: {}, person: 10 },
};
const tethys: InstalledDomain = { id: 'tethys', ruleConstants: ship };
const asked = () => [Flight.roll(0), Flight.odds(0), Flight.odds(1), DailyUses.castings(3), LevelDrain.id,
  Advancement.threshold(2), RuleConstants.physicalDamage, RuleConstants.saveKinds];
describe('the rule constants port', () => {
  it('is the fantasy rules\' vocabulary where the canon is loaded', () => {
    expect(fantasy).toBe(Canon.rules);
    expect(RuleConstants.combat).toBe(Canon.rules.combat);
    expect([Flight.odds(0), Flight.odds(2), DailyUses.castings(1), LevelDrain.id])
      .toEqual([0.5, 1, Canon.rules.combat.castings.base + Canon.rules.combat.castings.perLevel, 'drained']);
  });
  it('answers the runtime\'s rules from the installation in scope, and leaves the canon\'s as it was', () => {
    const before = asked();
    expect(Installed.within(tethys, asked)).toEqual([{ die: '1d6', atMost: 2 }, 2 / 6, 1, 6, 'fatigued', 500,
      ['kinetic'], { systems: 'intelligence' }]);
    expect(asked()).toEqual(before);
  });
  it('says so of an installation that brings none', () => {
    expect(() => Installed.within({ id: 'allotment' }, () => Flight.roll(0))).toThrow(/allotment installs no ruleConstants/);
  });
});
