import type { Battle } from '../../src/battle';
import type { Command } from '../../src/model';
import { FightPace } from '../../src/presentation/fight-pace';
import { Tactics } from '../../src/tactics';

// How long the reader may watch a ready combatant before releasing its order. No rule reads elapsed wall time.
export class FightFlow {
  constructor(private readonly delay = 900) {}
  private timer?: ReturnType<typeof setTimeout>;
  get running(): boolean { return this.timer !== undefined; }
  next(battle: Battle, move: Command | undefined, resume: (c: Command) => void): boolean {
    if (!move || !battle.activeTime) { return false; }
    this.clear();
    this.timer = setTimeout(() => { this.timer = undefined; resume(move); }, this.delay);
    return true;
  }
  clear(): void { if (this.timer !== undefined) { clearTimeout(this.timer); this.timer = undefined; } }
  held(choice: string | undefined, stop: () => void): boolean {
    if (choice === FightPace.hold) {
      if (this.running) { this.clear(); stop(); }
      return true;
    }
    return this.running;
  }
  static choice(b: Battle, word?: string): Command {
    const legal = b.legalCommands(), [id, target] = (word ?? '').split('>');
    const chosen = word ? legal.find(c => c.actor === b.acting && c.ability === id && (!target || c.target === target))
      : Tactics.choose(b.view, b.plain(legal));
    if (!chosen) { throw new Error('That is no longer possible.'); }
    return chosen;
  }
}
