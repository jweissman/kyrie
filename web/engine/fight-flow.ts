import type { Battle } from '../../src/battle';
import type { Command } from '../../src/model';
import { FightPace } from '../../src/presentation/fight-pace';
import { SparedUses } from '../../src/spared-uses';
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
      this.clear(); stop();
      return true;
    }
    return this.running;
  }
  // The act a row was offered with, as whoever acts now could still do it: at the foe it was offered at, wherever that
  // foe has turned since, and none where it has fallen or fled, never another in its place (OR-13690).
  static choice(b: Battle, word?: string): Command | undefined {
    const legal = b.legalCommands(), [id, target] = (word ?? '').split('>');
    return word ? legal.find(c => c.actor === b.acting && c.ability === id && (!target || c.target === target))
      : Tactics.choose(b.view, SparedUses.by(b, legal));
  }
}
