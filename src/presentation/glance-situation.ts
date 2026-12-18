import type { Screen } from './screen-types';
import type { Attending } from './attending';
import { SceneModel } from './scene';
import type { Situation } from './promotion';

// What the place is like for choosing its leads (Glance.of): a threat here, a warning, the dark, the company's needs
// settled or open, someone down or dying (as Glance.of reads it of the campaign), an aim followed.
export class GlanceSituation {
  static of(screen: Screen, scene: ReturnType<typeof Attending.place>, needs: { settled: boolean; open: boolean },
    dying: boolean): Situation {
    return { threat: scene.subjects.some(x => SceneModel.threat(x)), warned: !!screen.warned,
      dark: !!screen.dark, settled: needs.settled, open: needs.open,
      down: screen.party.some(m => m.hp <= 0), dying,
      aimed: !!screen.aims?.some(a => a.followed) };
  }
}
