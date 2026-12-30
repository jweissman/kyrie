import { describe, expect, it } from 'bun:test';
import { Content } from '../../src/content';
import { ItemCatalog } from '../../src/item-catalog';
import { CombatProjection } from '../../src/combat-projection';
import { Effects } from '../../src/effects';
import { Fighting } from '../../src/rules/fighting';
import { BattleLines } from '../../src/presentation/battle-line';
import { CharacterSheets } from '../../src/presentation/character-sheet';

// A member's fight in figures at the head of their page (the owner, 9 December: "frontload some clear battle damage
// stats; representative magical attacks/special abilities and _their_ battle stats"): every figure is the one a fight
// reads, and a caster's best harms are said with their own.
describe('the battle line', () => {
  const catalog = ItemCatalog.canon, content = new Content('battle-line');
  const made = (classId: string) => content.createCreature(catalog, classId, { raceId: 'human', classId });

  it('says the figures a fight reads: the die to land a blow, the armour class, the hit points, who goes first', () => {
    const warrior = made('warrior'), line = BattleLines.of(catalog, warrior);
    const f = CombatProjection.fighter(catalog, warrior, 'fighters'), combatant = Effects.combatant(f);
    expect(line.armour).toBe(Fighting.armorClass(combatant));
    expect(line.hits).toBe(Math.max(2, Fighting.thac0(f.level) - 10 - Fighting.toHit(combatant)));
    expect([line.hp, line.maxHp]).toEqual([warrior.state.hp, f.maxHp]);
    expect(line.first).toBe(Fighting.statMod(Effects.scores(f).dexterity) + (Effects.modifiers(f).initiative ?? 0));
    expect(line.best[0]).toMatchObject({ kind: 'weapon', does: line.blow, average: line.average });
    expect(line.average).toBeGreaterThanOrEqual(1);
  });

  it('names no cure among a cleric\'s harms, though its touch burns the undead', () => {
    CharacterSheets.keeping = false;
    try {
      expect(CharacterSheets.sheet(catalog, made('cleric')).battle!.best.filter(h => h.name.startsWith('Cure'))).toEqual([]);
    } finally { CharacterSheets.keeping = true; }
  });

  it('reads a roll\'s average from its words', () => {
    expect(BattleLines.average('2d6+1')).toBe(8);
    expect(BattleLines.average('1d8+2+1d4')).toBe(9);
    expect(BattleLines.average('1d6−1')).toBe(2.5);
  });

  it('carries on the sheet, and a caster\'s harms come after the weapon, strongest first, each by its own line', () => {
    const mage = made('mage');
    CharacterSheets.keeping = false;
    try {
      const line = CharacterSheets.sheet(catalog, mage).battle!;
      expect(line.best[0]!.kind).toBe('weapon');
      const harms = line.best.slice(1);
      expect(harms.length).toBeLessThanOrEqual(2);
      for (const h of harms) { expect(h.does).not.toBe(''); expect(['spell', 'ability']).toContain(h.kind); }
      // A spell's average is its dice's, never its range's: Pain's 2d6 is 7.
      const pain = harms.find(h => h.name === 'Pain');
      if (pain) { expect(pain.average).toBe(7); }
      const averages = harms.map(h => h.average ?? 0);
      expect(averages).toEqual([...averages].sort((a, b) => b - a));
    } finally { CharacterSheets.keeping = true; }
  });
});
