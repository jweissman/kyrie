import type { Glance, Why } from '../../src/presentation/glance-types';
import type { Screen } from '../../src/presentation/screen-types';
import { Scenery } from '../../src/ui/scenery';

// What a page led to lacks, read of led lives (OR-11106; scripts/census/met.ts), nothing gold on it:
//   unshown    out of doors, with a way never taken that stands open (a door or a road, not a step over open
//              country, by its bearing: every field has six), and nothing among the four but ways back, a bed
//              or a cure (beside an act no way is shown unasked: CL-25, test/glance-rules);
//   workless   the aim said to be beyond the company, and nothing of the four but those.
export type Lack = 'unshown' | 'workless';
export class PageLacks {
  private static readonly on = new Set<Why>(['deeper', 'onward', 'leads', 'opened', 'unvisited', 'entry']);
  private static readonly back = new Set<Why>(['retreat', 'out', 'way', 'hungry', 'hurt', 'night', 'exposed']);
  static of({ glance: { acts, continuance }, screen }: { glance: Glance; screen: Screen }): Lack[] {
    if (acts.some(a => a.continues)) { return []; }
    const fresh = new Set(screen.exits.filter(e => !e.visited && !e.blocked && !e.bearing).map(e => e.id));
    const shown = acts.some(a => this.on.has(a.why) || fresh.has(a.exit ?? ''));
    const bare = acts.every(a => this.back.has(a.why));
    const unshown = bare && fresh.size > 0 && !shown && !Scenery.roofed(screen);
    const beyond = /more seasoning|beyond (you|the company)/.test(continuance?.said ?? '');
    return [...unshown ? ['unshown' as const] : [],
      ...beyond && bare ? ['workless' as const] : []];
  }
}
