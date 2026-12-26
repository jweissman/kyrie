import { Bearing } from './bearing';
import type { Objective, Predicate } from './module';
import type { World } from './world';

// An aim the world holds for the company: its id, and the entities it leads toward, in order (a person, a place).
export interface KyrAim { id: string; toward: string[] }

// The reference's reading of a module's Objectives (the language lane's brief, lang5-1201 item 4: through the court as
// the observations are): which aims a world holds, each while its `when` holds, in the order the module writes them,
// and what each is toward. Held to the host's reading (Undertakings.held) over the golden walk
// (test/host-transitions-golden). How an aim is drawn and followed on a page (its text, its route) is the host's.
export class KyrObjectives {
  static held(world: World): KyrAim[] {
    return (world.module.objectives ?? []).filter(o => world.test(o.when)).map(o => this.aim(o));
  }
  // What of an aim's condition is to end for it to be done: what its author says it is for (until …), and all of it
  // where nothing is said. The rest, no longer so, leaves the aim to lapse with nothing done.
  static ending(o: Objective): Predicate { return o.until ? Bearing.undone(o.until) : o.when; }
  private static aim(o: Objective): KyrAim { return { id: o.id, toward: [...o.toward ?? []] }; }
}
