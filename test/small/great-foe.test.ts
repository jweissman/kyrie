import { describe, expect, it } from 'bun:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Battle } from '../../src/arena';
import { Content } from '../../src/content';
import type { Fighter } from '../../src/model';
import type { CombatantRow } from '../../src/presentation/screen-types';
import { GreatFoe } from '../../src/rules/great-foe';
import { CombatModel } from '../../src/ui/combat-model';
import { ZxGrids } from '../../web/reader/spectrum/zx-grid';
import { ZxStand } from '../../web/reader/spectrum/zx-stand';
import { FightCard } from '../../web/reader/stage/fight-card';

// The page's full height is a great enemy's alone (OR-13519, DR-547; the owner, 29 December, of a beetle that filled
// half the page because it was alone): the engine's one hint of the foe (CombatantRow.great), read of its measured
// challenge against the company it meets, and drawn so by every client.
class Met {
  // Those of the foes that are great, as the fight's screen has them, met by a company of these levels.
  static great(levels: readonly number[], foes: readonly (readonly [string, number?])[]): string[] {
    return Met.foes(levels, foes).filter(f => f.great).map(f => f.id);
  }
  static foes(levels: readonly number[], foes: readonly (readonly [string, number?])[]): CombatantRow[] {
    const kit = new Content('great');
    const against = foes.map(([kind, level = 1]) => ['ogre', 'human'].includes(kind)
      ? { ...kit.character('warrior', kind, 'goblins', kind), level } : kit.creature(kind, kind, 'goblins', level));
    const ours = levels.map((level, i) => ({ ...kit.character('warrior', `w${i}`, 'fighters', 'human'), level }));
    return CombatModel.build(new Battle({ id: 'met', combatants: [...ours, ...against], abilities: Content.abilities },
      'great'), undefined, undefined, { quick: true }).foes;
  }
}
describe('a great foe', () => {
  it('is one that could end the company, or that any country tells of: never a beetle, however alone', () => {
    expect(Met.great([1], [['beetle'], ['zombie'], ['wolf']])).toEqual([]);
    expect(Met.great([1], [['bear']])).toEqual(['bear']);
    expect(Met.great([1, 1], [['ogre'], ['bear']])).toEqual(['ogre']);
    expect(Met.great([1, 1, 1], [['ogre', 2], ['owlbear'], ['wolf']])).toEqual(['ogre', 'owlbear']);
    // What a company outgrows is a card again; a dragon never is.
    expect(Met.great([8, 8, 8, 8], [['ogre', 2], ['owlbear'], ['dragon/red_lineage']])).toEqual(['dragon/red_lineage']);
    // An equal met alone is a duel.
    expect([Met.great([2], [['human', 2]]), Met.great([2], [['human', 4]])]).toEqual([[], ['human']]);
  });
  it('is great to the end of the fight it began: the fallen of the company count, and what was called to it does not', () => {
    const [ours] = [Met.foes([1, 1, 1], [['bear']])];
    expect(ours[0]!.great).toBeUndefined();
    const kit = new Content('great'), of = (n: number) => kit.character('warrior', `w${n}`, 'fighters', 'human');
    const bear = kit.creature('bear', 'bear', 'goblins', 1), catalog = new Battle({ id: 'b', combatants: [of(0), bear],
      abilities: Content.abilities }, 'great').catalog;
    const great = (combatants: Fighter[]) => GreatFoe.among({ catalog, state: { combatants } });
    expect([...great([of(0), { ...of(1), hp: 0 }, { ...of(2), hp: 0 }, bear])]).toEqual([]);
    expect([...great([of(0), { ...of(1), summoner: 'w0' }, bear])]).toEqual(['bear']);
  });
  it('is drawn with the height the rest leave it, every other foe a card, on the painted page and the Spectrum', () => {
    const side = (fighters: CombatantRow[]) => createElement(FightCard.Side, { fighters, foe: true });
    const drawn = (foes: CombatantRow[]) => [...renderToStaticMarkup(side(foes))
      .matchAll(/class="(side foes|fighter)([^"]*)"/g)].map(m => m[2]!.replace('acting', '').trim());
    expect(drawn(Met.foes([1], [['beetle']]))).toEqual(['', '']);
    expect(drawn(Met.foes([1], [['beetle'], ['bear']]))).toEqual(['greats led', '', 'great']);
    expect(drawn(Met.foes([1], [['wyvern'], ['bear']]))).toEqual(['greats', 'great', 'great']);
    for (const size of [[1280, 800, 1], [390, 844, 3]] as [number, number, number][]) {
      const region = ZxGrids.field(ZxGrids.of(...size)).foes, name = 'The beetle';
      const [card, great] = [ZxStand.foes([{ name }], region), ZxStand.foes([{ name, great: true }], region)];
      expect(card.height).toBeLessThan(great.height);
      expect([card.abreast, card.height]).toEqual([1, ZxStand.foes([{ name }, { name }], region).height]);
    }
  });
});
