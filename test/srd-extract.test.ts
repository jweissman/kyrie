import { describe, expect, it } from 'bun:test';
import monsters from '../data/sources/srd35/monsters.json';
import { SrdPages } from '../src/cli/srd-pages';

describe('SRD creature extraction', () => {
  it('keeps names printed in ordinary cells and separates the horses and whales', () => {
    const table = (name: string) => '<table><tr><td></td><td>' + name + '</td></tr>'
      + '<tr><td></td><td>Large Animal</td></tr><tr><th>Hit Dice:</th><td>3d8 (13 hp)</td></tr></table>';
    const rows = SrdPages.monsters('test', '<h3>Combat</h3>' + table('Horse, Heavy') + table('Horse, Light'));
    expect(rows.map(([id, m]) => [id, m.type])).toEqual([['horse-heavy', 'Large Animal'], ['horse-light', 'Large Animal']]);
    expect(Object.keys(monsters.monsters)).toEqual(expect.arrayContaining(['horse-heavy', 'horse-light',
      'warhorse-light', 'warhorse-heavy', 'baleen-whale', 'cachalot-whale', 'orca']));
    expect(monsters.monsters).not.toHaveProperty('combat');
  });
  it('keeps the ability scores under their own headers in irregular tables', () => {
    expect(monsters.monsters['wolf-skeleton'].scores.dexterity).toBe(17);
    expect(monsters.monsters['owlbear-skeleton'].scores).toMatchObject({ strength: 21, constitution: null });
    expect(monsters.monsters.locathah.scores.intelligence).toBe(13);
    expect(monsters.monsters['average-xorn'].scores).toMatchObject({ intelligence: 10, wisdom: 11, charisma: 10 });
  });
  it('keeps enchantments, annotated attacks, flat damage and unequal bonuses in a pair', () => {
    expect(monsters.monsters.balor.attacks.map(a => a.bonus)).toEqual([31, 26, 21, 16, 30, 25]);
    expect(monsters.monsters.camel.attacks[0]).toMatchObject({ dice: '1d4', plus: 2 });
    expect(monsters.monsters.xill.attacks.map(a => a.plus)).toEqual([2, 1, 1]);
    expect(monsters.monsters['gibbering-mouther'].attacks[0]).toMatchObject({ count: 6, dice: '1' });
    expect(monsters.monsters.marut.attacks[0]).toMatchObject({ count: 2, dice: '2d6' });
  });
  it('keeps the whole bypass, resistance list and immunity list separate', () => {
    expect(monsters.monsters.balor).toMatchObject({
      reduction: [{ amount: 15, unless: ['cold iron', 'good'], all: true }],
      resistance: { acid: 10, cold: 10 }, immunity: ['electricity', 'fire', 'poison'],
    });
    expect(monsters.monsters.marilith.resistance).toEqual({ acid: 10, cold: 10, fire: 10 });
    expect(SrdPages.defences('damage reduction 5/good or silver, scent').reduction)
      .toEqual([{ amount: 5, unless: ['good', 'silver'] }]);
  });
  it('reads armor class when either the label or the value says AC', () => {
    const read = (label: string, value: string) => SrdPages.monster('test', 'body', '', key => key === label ? value : '');
    expect(read('Armor Class:', '13 (+2 Dex, +1 natural)').ac).toBe(13);
    expect(read('Armor Class:', 'AC 23 (+5 Dex, +1 natural)').ac).toBe(23);
    const fiend = read('AC:', '40 (-1 size, +8 Dex, +23 natural)');
    expect([fiend.ac, fiend.natural]).toEqual([40, 23]);
    expect([monsters.monsters['pit-fiend'].ac, monsters.monsters['pit-fiend'].natural,
      monsters.monsters['harpy-archer-7th-level-fighter'].ac]).toEqual([40, 23, 23]);
  });
  it('keeps iterative bonuses in order without losing the rest of the first attack routine', () => {
    expect(SrdPages.attacks('Club +7/+2 melee (1d6) and 2 claws +2 melee (1d3)')).toEqual([
      { name: 'club', count: 1, dice: '1d6', plus: 0, bonus: 7 },
      { name: 'club', count: 1, dice: '1d6', plus: 0, bonus: 2 },
      { name: 'claws', count: 2, dice: '1d3', plus: 0, bonus: 2 },
    ]);
    expect(SrdPages.attacks('Sword +3/-2 melee (1d8+1) or bow +4 ranged (1d6)')).toEqual([
      { name: 'sword', count: 1, dice: '1d8', plus: 1, bonus: 3 },
      { name: 'sword', count: 1, dice: '1d8', plus: 1, bonus: -2 },
    ]);
    expect(SrdPages.attacks('Morningstar +12/+7 melee (3d6+8), and 2 morningstars +12 melee (3d6+4),'
      + ' and bite +12 melee (2d8+4 plus poison)')).toEqual([
      { name: 'morningstar', count: 1, dice: '3d6', plus: 8, bonus: 12 },
      { name: 'morningstar', count: 1, dice: '3d6', plus: 8, bonus: 7 },
      { name: 'morningstars', count: 2, dice: '3d6', plus: 4, bonus: 12 },
      { name: 'bite', count: 1, dice: '2d8', plus: 4, bonus: 12 },
    ]);
    expect(monsters.monsters.harpy.attacks.map(a => [a.name, a.count, a.bonus])).toEqual([
      ['club', 1, 7], ['club', 1, 2], ['claws', 2, 2],
    ]);
    expect(monsters.monsters.athach.attacks.map(a => [a.name, a.count, a.bonus])).toEqual([
      ['morningstar', 1, 12], ['morningstar', 1, 7], ['morningstars', 2, 12], ['bite', 1, 12],
    ]);
  });
});

describe('SRD feat extraction', () => {
  it('keeps the type, prerequisites, benefit and repeatability of a feat section', () => {
    const html = '<h3 id="weapon-focus">Weapon Focus <small>[General]</small></h3>'
      + '<p><strong>Prerequisite:</strong> Proficiency with selected weapon.</p>'
      + '<p><strong>Benefit:</strong> You gain a +1 bonus with it.</p>'
      + '<p><strong>Special:</strong> You can gain this feat multiple times.</p>';
    expect(SrdPages.feats(html)).toEqual([['weapon-focus', { name: 'Weapon Focus', types: ['General'],
      prerequisites: 'Proficiency with selected weapon.', repeatable: true, fighterBonus: false,
      benefit: 'You gain a +1 bonus with it.', normal: '', special: 'You can gain this feat multiple times.' }]]);
  });
});

describe('SRD spell extraction', () => {
  it('keeps the group option where a higher summoning inherits a single target', () => {
    const rows = SrdPages.inherit(SrdPages.spells('test', '<h2 id="first">Summon Monster I</h2>'
      + '<p>Conjuration</p><p>Level: Clr 1</p><p>Effect: One summoned creature</p>'
      + '<h2 id="higher">Summon Monster IX</h2><p>Conjuration</p><p>Level: Clr 9</p>'
      + '<p>This spell functions like summon monster I, except it can summon 1d3 creatures of the same kind.</p>'));
    expect(rows.map(([, s]) => s.targets)).toEqual(['One summoned creature', 'One or more summoned creatures']);
  });
  it('reads fixed points per caster level, including a different cap on the mass version', () => {
    const rows = SrdPages.spells('test', '<h2 id="heal">Heal</h2><p>Conjuration</p><p>Level: Clr 6</p>'
      + '<p>It cures 10 hit points of damage per level of the caster, to a maximum of 150 points.</p>'
      + '<h2 id="mass">Heal, Mass</h2><p>Conjuration</p><p>Level: Clr 9</p>'
      + '<p>This functions like heal, except the maximum number of hit points restored to each creature is 250.</p>');
    const spells = new Map(SrdPages.inherit(rows));
    expect(spells.get('heal')?.heal).toEqual({ dice: '10', per: 'level', max: '150' });
    expect(spells.get('mass')?.heal).toEqual({ dice: '10', per: 'level', max: '250' });
    expect(SrdPages.harm('Negative energy that deals 10 points of damage per caster level (to a maximum of 150 points).', []))
      .toEqual({ damage: { dice: '10', per: 'level', max: '150', type: 'negative' } });
  });
  it('inherits a ray attack and reads the spaced possessive in Mass Bear’s Endurance', () => {
    const rows = SrdPages.spells('test', '<h2 id="ray">Enervation</h2><p>Necromancy</p><p>Level: Sor/Wiz 4</p>'
      + '<p>Effect: Ray of negative energy</p><h2 id="drain">Energy Drain</h2><p>Necromancy</p>'
      + '<p>Level: Clr 9</p><p>This spell functions like enervation, except the drain lasts longer.</p>'
      + '<h2 id="bear">Bear’s Endurance</h2><p>Transmutation</p><p>Level: Clr 2</p><p>Duration: 1 min./level</p>'
      + '<h2 id="mass">Bear’s Endurance, Mass</h2><p>Transmutation</p><p>Level: Clr 6</p>'
      + '<p>Mass bear ’s endurance works like bear ’s endurance, except for its targets.</p>');
    const spells = new Map(SrdPages.inherit(rows));
    expect(spells.get('drain')?.attack).toBe('ranged touch');
    expect(spells.get('mass')?.duration).toBe('1 min./level');
  });
  it('distinguishes a resisted touch from a willing subject and a later attacker', () => {
    const target = { range: 'Touch', targets: 'Creature touched', save: 'Will negates', sr: 'Yes' };
    expect(SrdPages.aimed('The subject is cursed.', target)).toBe('melee touch');
    expect(SrdPages.aimed('', { ...target, save: 'Fortitude negates', targets: 'Living creature touched' }))
      .toBe('melee touch');
    expect(SrdPages.aimed('Attackers must save.', { ...target, sr: 'No' })).toBe('none');
    for (const targets of ['Willing living creature touched', 'Dead creature touched']) {
      expect(SrdPages.aimed('Recover damage.', { ...target, targets, save: 'None' })).toBe('none');
    }
  });
  it('inherits harmful touch and energy while keeping an explicit save and fixed damage', () => {
    const target = { range: 'Touch', targets: 'Living creature touched', save: 'None' };
    const harm = 'A dancing creature suffers a penalty to Armor Class.';
    expect(SrdPages.aimed(harm, target)).toBe('melee touch');
    expect(SrdPages.aimed(harm, { ...target, save: 'Will negates (harmless)' })).toBe('none');
    const rows = SrdPages.spells('test', '<h2 id="touch">Touch of Pain</h2><p>Necromancy</p><p>Level: Clr 1</p>'
      + '<p>Range: Touch</p><p>Target: Creature touched</p><p>Saving Throw: Will half</p>'
      + '<p>Negative energy that deals 1d8 points of damage.</p>'
      + '<h2 id="minor">Minor Pain</h2><p>Necromancy</p><p>Level: Clr 0</p><p>Saving Throw: Will negates</p>'
      + '<p>This functions like touch of pain, except you deal 1 point of damage.</p>');
    expect(new Map(SrdPages.inherit(rows)).get('minor')).toMatchObject({ range: 'Touch', attack: 'melee touch',
      save: 'Will negates', damage: { dice: '1', type: 'negative' } });
  });
  it('finds a mass spell by its prose name without replacing the new dice', () => {
    const rows = SrdPages.spells('test', '<h2 id="base">Cure, Mass</h2><p>Conjuration</p><p>Level: Clr 5</p>'
      + '<p>Targets: One creature/level</p><p>Duration: Instantaneous</p><p>Saving Throw: Will half (harmless)</p>'
      + '<h2 id="more">Greater Cure, Mass</h2><p>Conjuration</p><p>Level: Clr 6</p>'
      + '<p>This functions like mass cure, except it cures 2d8 points of damage.</p>');
    expect(new Map(SrdPages.inherit(rows)).get('more')).toMatchObject({ targets: 'One creature/level',
      duration: 'Instantaneous', save: 'Will half (harmless)', attack: 'none', heal: { dice: '2d8' } });
  });
});
