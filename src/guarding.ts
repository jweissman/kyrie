import { Effects, type EffectContext } from './effects';
import type { Fighter } from './model';

// A guard stands, over a companion or for oneself, until the guard's own next turn.
export class Guarding {
  static standDown(guard: Fighter, context: EffectContext) {
    for (const f of context.fighters) {
      if (!f.statuses.some(s => this.by(guard, s))) { continue; }
      f.statuses.filter(s => this.by(guard, s)).forEach(s => { s.remaining = 0; });
      Effects.expire(f, s => this.by(guard, s), context);
    }
  }
  private static by(guard: Fighter, s: Fighter['statuses'][number]): boolean {
    if (s.by !== guard.id) { return false; }
    const held = Effects.status(s.id);
    return !!(held.guard ?? held.braces);
  }
}
