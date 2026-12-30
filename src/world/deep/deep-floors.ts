import text from '../../../data/generation/deep/known.kyrt' with { type: 'text' };
import { KyrTemplates } from '../kyr-template';
import { DeepBelow } from './deep-below';
import { DeepCache } from './deep-cache';
import { DeepCarried } from './deep-carried';
import { DeepGuarded } from './deep-guarded';
import type { DeepLevel } from './deep-layout';
import { DeepPlacement } from './deep-placement';
import type { DeepPlan } from './deep-plan';

// Who leads on each floor of a deep site, and which of what lies there is its cache, as the page then says of the
// floors come to (Floors; OR-13788; the owner, 30 December: "much clearer indication of floors, end bosses, treasure
// caches, ways down"). Read from the plan the floor is written from, and nothing is laid by it.
export class DeepFloors {
  static readonly template = KyrTemplates.parse(text);
  // buried: under a town or its woods, where the first floors' leaders keep a cache (DeepGuarded).
  static lines(plan: DeepPlan, at: { buried: boolean }): string[] {
    return plan.layout.levels.flatMap(level => [
      ...this.leaders(plan, level).flatMap(who => this.kyr('leads', { who, level: level.id })),
      ...[this.cache(plan, level, at.buried)].flatMap(by => by ? this.kyr('cached', { by, level: level.id }) : [])]);
  }
  // Whoever holds its way down, then whoever keeps what lies on it.
  static leaders({ bands }: DeepPlan, level: DeepLevel): string[] {
    return bands.filter(b => b.keeps && b.level === level.index).map(b => b.id);
  }
  // What tells that its cache is found: the chamber walled up on it, by the fact of finding it; what its leader or its
  // warden keeps, by whoever that is; else the room that holds most. None where the floor has nothing laid by.
  static cache(plan: DeepPlan, level: DeepLevel, buried: boolean): string | undefined {
    const { purpose, layout, content, key } = plan;
    const walled = level.index === DeepCache.level && DeepCache.room(layout, purpose);
    if (walled) { return `${walled.id}_cache_found`; }
    if (buried && DeepGuarded.short(level, content, purpose) > 0) {
      return DeepGuarded.boss(content, level.index)?.dwellers?.id;
    }
    const warden = purpose.below && DeepBelow.wardens(purpose, layout, key).find(w => w.level === level);
    if (warden && DeepCarried.any(DeepBelow.hoard(warden, purpose, key))) { return warden.id; }
    const full = content.filter(c => c.room.level === level.index)
      .reduce((best, c) => DeepPlacement.held(c) > DeepPlacement.held(best) ? c : best);
    return DeepPlacement.held(full) > 0 ? full.room.id : undefined;
  }
  private static kyr(group: string, values: Record<string, string>): string[] {
    return KyrTemplates.group(this.template, group, values, 'deep floors');
  }
}
