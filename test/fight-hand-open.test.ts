import { describe, expect, it } from 'bun:test';
import { Battle } from '../src/arena';
import { Content } from '../src/content';
import { FightHand, type HandPage } from '../src/frame/fight-hand';
import type { Fighter } from '../src/model';
import { ChoiceList, type Choice } from '../src/presentation/choice-list';
import { CombatModel } from '../src/ui/combat-model';

// The hand of somebody against a rat, as the page asks it.
class Bout {
  static hand(calling: string, change: (f: Fighter) => void = () => undefined): Record<string, HandPage[]> {
    const one = new Content('w').character(calling, 'w', 'fighters', 'human');
    change(one);
    const battle = new Battle({ id: 'bout', combatants: [one, new Content('rat-1').creature('rat', 'r', 'goblins', 1)],
      abilities: Content.abilities }, 'open');
    while (battle.state.actor !== 'w' && !battle.state.outcome) { battle.step(battle.legalCommands()[0]!); }
    return FightHand.of(ChoiceList.combat(CombatModel.build(battle))).levels;
  }
  // Every named move in the order the hand comes to it: its first page, then what More… opens with.
  static named(levels: Record<string, HandPage[]>): Choice[] {
    return [...levels[FightHand.top]![0]!.rows, ...levels[FightHand.rest]?.[0]?.rows ?? []];
  }
}
// So many spells that can be cast, and so many that cannot.
const spells = (open: number, shut: number) => {
  const some = (n: number, as: string, more: Partial<Choice>) => Array.from({ length: n },
    (_, i): Choice => ({ id: `${as}${i}`, label: `${as}${i}`, tone: 'spell', ...more }));
  return [{ id: 'spells', title: 'Spells', tone: 'spell' as const, glyph: '',
    choices: [...some(open, 'o', { command: 'o>' }), ...some(shut, 'x', { disabled: 'spent' })] }];
};

describe('what a fight\'s hand leads to', () => {
  // OR-14284: a mage out of spells had two pages of them, each leading only to the other.
  it('has no page after the first on which nothing can be pressed', () => {
    for (const [open, shut] of [[1, 9], [3, 6], [4, 6], [5, 6], [6, 1], [7, 7]] as const) {
      const pages = FightHand.of(spells(open, shut)).levels.spells!, rows = pages.flatMap(p => p.rows);
      expect(pages.every(p => p.rows.length <= 4 && p.rows.some(r => r.id.startsWith('o')))).toBe(true);
      expect(rows.filter(r => r.id.startsWith('o')).length).toBe(open);
    }
    // With nothing to press in it at all, it is one page that says why, and the way back.
    expect(FightHand.of(spells(0, 9)).levels.spells!.map(p => p.rows.map(r => r.id)))
      .toEqual([['x0', 'x1', 'x2', FightHand.back.id]]);
  });
  // OR-14281.
  it('names no move that would do nothing in the fight', () => {
    const named = (ids: string[], change?: (f: Fighter) => void) => Bout.named(Bout.hand('cleric', f => {
      f.abilities = ['defend', ...ids]; change?.(f);
    })).map(r => r.label.split(/[:…]/)[0]!);
    expect(named(['comprehend_languages_divine', 'doom'])).not.toContain('Comprehend Languages');
    expect(named(['comprehend_languages_divine', 'doom'])).toContain('Doom');
    // What heals is named once somebody is hurt.
    const heals = ['cure_minor'];
    expect(named(heals)).not.toContain('Cure Minor Wounds');
    expect(named(heals, f => { f.hp = 1; })).toContain('Cure Minor Wounds');
  });
});
