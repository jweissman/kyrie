import { describe, expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { ModuleParser, type KindsMade } from 'kyr-lang';
import { Tiny } from '../support/tiny';
import { CanonVocabulary } from '../../src/canon/canon-vocabulary';
import { Canon } from '../../src/canon/canon';
import { Callings } from '../../src/ports/callings';
import { Installed } from '../../src/ports/installed';
import { Advancement } from '../../src/rules/advancement';
import { CompanyChoices } from '../../src/campaign/company-choices';
import { OwnInstallation } from '../../src/campaign/own-installation';
import type { Creature } from '../../src/creature';
import type { CharacterClass } from '../../src/rules/catalog-schema';

// A calling declared in Kyr (OR-8713;
// doc/architecture/mission-22/beta/design-people-in-kyr.md (archived: docs-prune-2026-12-28), "A calling"): a
// module's Calling, made like one the catalog has and given in a perk's words what is its own, read by every reader of
// a calling through the installation its campaign runs within (OwnInstallation): the company's choices, the making of
// a life, and a level gained. The process's installation holds nothing of it.
const kyr = readFileSync(join(import.meta.dir, '../fixtures/boundary/tethys.kyr'), 'utf8');
const read = (text: string): KindsMade => ModuleParser.parseWithin(CanonVocabulary.context(),
  `Module callings "Callings" { ${text} }`).catalog!;
const engineer = { name: 'Unit Seven', raceId: 'android', classId: 'engineer' };
describe('a calling in Kyr', () => {
  it('is made like the calling it names, with its own qualities and what it is taught at a level', () => {
    const made = read(`Calling engineer "Engineer" like commoner playable described "Keeps machines." {
      Raise intelligence by 2. Lower charisma by 1. Teach take_high_ground. At level 3 Teach take_high_ground. }`)
      .callings!.engineer as CharacterClass;
    const commoner = Canon.classes.commoner!;
    expect(made).toMatchObject({ name: 'Engineer', description: 'Keeps machines.', playable: true,
      hitDie: commoner.hitDie, weapons: commoner.weapons, proficiencies: commoner.proficiencies,
      attributes: { intelligence: 2, charisma: -1 }, abilities: [...commoner.abilities, 'take_high_ground'],
      features: [...commoner.features ?? [], { level: 3, abilities: ['take_high_ground'] }] });
    // Nor is it the commoner's standing's own calling (OR-8850).
    expect(made.standing).toBeUndefined();
    // The encyclopedia's words are the commoner's own, not the engineer's.
    expect(made.life).toBeUndefined();
  });
  it('says the name it does not know, by what it was asked to be', () => {
    expect(() => read('Calling e "E" like astronaut { }')).toThrow('Calling e is like astronaut, which is no calling');
    expect(() => read('Calling e "E" like commoner { Teach welding. }')).toThrow('Calling e: welding is no ability');
    expect(() => read('Calling e "E" like commoner { Raise luck by 1. }')).toThrow('Calling e: luck is no quality');
    expect(() => read('Calling mage "Mage" like commoner { }')).toThrow('The calling mage is already in the catalog');
  });
  it('is read by the company\'s choices and a level gained, within its campaign alone', async () => {
    const t = await Tiny.start(kyr, { horizon: ['belongings'], own: true, party: [engineer] });
    // Outside its campaign, the process's installation knows no engineer, and a company of one is refused.
    expect(Callings.of('engineer')).toBeUndefined();
    expect(CompanyChoices.refused(engineer, true, ['android'])).toMatch(/engineer is no playable calling/);
    const member = structuredClone(t.campaign.readout.creatures.find(c => c.name === 'Unit Seven')) as Creature;
    expect(member).toMatchObject({ classId: 'engineer', base: { level: 1 } });
    const levelled = t.campaign.within(() => {
      expect(CompanyChoices.refused(engineer, true, ['android'])).toBeUndefined();
      member.state.experience = Advancement.threshold(2);
      return Advancement.train(member, 'calling-in-kyr');
    });
    // Level 2: the engineer's hit die (a commoner's d4), and what it is taught at that level learned.
    expect(member.base.level).toBe(2);
    const [gained] = levelled.flatMap(e => e.type === 'gain' ? [e.amount ?? 0] : []) as [number];
    expect(gained).toBeGreaterThanOrEqual(1);
    expect(gained).toBeLessThanOrEqual(4 + 3);
    expect(levelled.flatMap(e => e.type === 'learn' ? [e.detail] : [])).toEqual(['take_high_ground', 'Odd jobs']);
    expect(member.base.abilities).toContain('take_high_ground');
  });
  it('is laid over the process\'s installation once for the callings it lays, never written into it', () => {
    const base = Installed.current(), one = read('Calling engineer "Engineer" like commoner { }');
    const again = read('Calling engineer "Engineer" like commoner { }');
    const other = read('Calling engineer "Engineer" like warrior { }');
    const laid = OwnInstallation.of(base, one);
    expect(OwnInstallation.of(base, again)).toBe(laid);
    expect(OwnInstallation.of(laid, one)).toBe(laid);
    expect(OwnInstallation.of(base, other)).not.toBe(laid);
    expect(OwnInstallation.of(base, {})).toBe(base);
    // Every part but its callings is the process's own, so what is kept by those parts holds for both.
    expect(laid.creatures).toBe(base.creatures);
    expect(laid.catalog).toBe(base.catalog);
    expect(Installed.within(laid, () => Callings.of('engineer')?.hitDie)).toBe(Canon.classes.commoner!.hitDie);
    expect(Installed.within(OwnInstallation.of(base, other), () => Callings.of('engineer')?.hitDie))
      .toBe(Canon.classes.warrior!.hitDie);
    expect(Installed.within(laid, () => Callings.table().warrior)).toBe(Canon.classes.warrior);
    expect(Callings.of('engineer')).toBeUndefined();
  });
});
