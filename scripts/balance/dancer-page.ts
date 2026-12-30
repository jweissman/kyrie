import type { Battle } from '../../src/battle';
import { FightHand } from '../../src/frame/fight-hand';
import { FightTold } from '../../src/frame/fight-told';
import type { Command } from '../../src/model';
import { ChoiceList, type Choice } from '../../src/presentation/choice-list';
import type { CombatScreen, Screen } from '../../src/presentation/screen-types';
import { Pressing } from '../../src/pressing';
import { CombatModel } from '../../src/ui/combat-model';
import { CombatTelling } from '../../src/ui/combat-telling';
import { FightStopped } from '../../src/ui/fight-stopped';
import { DancerRead } from './dancer-read';
import { Dancers } from './dancer';

// A fight of the laboratory's dancer as its page would have it (OR-13402): at each of the dancer's turns what has been
// told since the last, what is said before the rows, the figure so far among it, and the hand's first rows with what
// each says at its right; read, and not played, for it is no way in for a player (DR-234).
//   bun scripts/balance/dancer-page.ts [--level=1] [--seed=0] [--against=wolf] [--steps=melee,defend,melee]
// steps: the acts to do in order, by their abilities; after them, whatever goes on with the figure.
export class DancerPage {
  static screen(battle: Battle): CombatScreen {
    return FightStopped.waits(CombatModel.build(battle, undefined, undefined, { quick: true }), battle, new Pressing());
  }
  // What a fight says before its rows.
  static said(battle: Battle): string[] {
    const screen = { dark: false } as unknown as Screen;
    return FightTold.parts({ screen, combat: this.screen(battle), opening: [] }).filter(p => p.kind === 'coming')
      .map(p => 'text' in p ? String(p.text) : '');
  }
  // Its hand's rows: the first of them, or every one, behind More… and the kinds of move too.
  static rows(battle: Battle, every = false): Choice[] {
    const { levels } = FightHand.of(ChoiceList.combat(this.screen(battle)));
    return (every ? Object.values(levels).flat() : levels[FightHand.top] ?? []).flatMap(p => p.rows);
  }
  static told(battle: Battle, from: number): string[] {
    const told = CombatTelling.since(battle.events, from, battle.state).map(t => `  ${t.text}`).filter(t => t.trim());
    return [...told, ...battle.view.outcome ? [] : [`  ${this.said(battle).join(' ')}`,
      ...this.rows(battle).map(r => `    > ${r.label}${r.stake ? `: ${r.stake}` : ''}`)]];
  }
  private static asked(battle: Battle, step?: string): Command {
    const can = battle.legalCommands().find(c => c.ability === step);
    if (step && !can) { throw new Error(`${step} cannot be done now`); }
    return can ?? Dancers.next(battle);
  }
  // The fight from its first turn to its last, by the steps given.
  static read(level: number, seed: number, against: string, steps: readonly string[]): string[] {
    return Dancers.within(() => {
      const out: string[] = [], { battle } = DancerRead.begun({ classId: 'bard', level, dances: true, hand: 'figures' },
        against, seed);
      battle.you = 'who';
      for (let from = 0, at = 0; ;) {
        if (battle.acting === 'who' || battle.view.outcome) {
          out.push(...this.told(battle, from)); from = battle.events.length;
          if (battle.view.outcome) { return [...out, `  ${battle.view.outcome === 'fighters' ? 'Won.' : 'Lost.'}`]; }
          const command = this.asked(battle, steps[at++]);
          out.push(`  -> ${command.ability}`); battle.step(command);
        } else { battle.step(battle.chosen()); }
      }
    });
  }
}

if (import.meta.main) {
  const said = Object.fromEntries(process.argv.slice(2).map(a => a.replace(/^--/, '').split('=')));
  console.log(DancerPage.read(Number(said.level ?? 1), Number(said.seed ?? 0), said.against ?? 'wolf',
    said.steps?.split(',') ?? []).join('\n'));
}
