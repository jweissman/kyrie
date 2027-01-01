import { HallDraws } from './hall-draws';
import { HallSpace } from './hall-space';
import type { Target } from './hall-standing';
import type { Body } from './hall-types';

// All there are; and which they are of all there have been, so that whoever plays is found by others each time.
interface Those { all: readonly Target[]; stood: string }

// Whom each foe takes for whoever plays, where there are images of them (OR-14387, DR-743). Each draws, by its own
// key, one of all who look like them, and so with three images one in four comes for whoever plays. It goes for that
// one until it is struck away, and then for another of those left: for it holds them all in an order of its own, and
// takes the first that is there. So none changes its mind for another image's sake, and one more image draws off no
// more than its share.
export class HallBeliefs {
  // From how far off one goes after an image that runs off by itself, in squares.
  private static readonly near = 7;
  private readonly draws: HallDraws;
  private held = new Map<Body, Target>();
  private now?: Those;
  constructor(key: string, private readonly those: () => Those) { this.draws = new HallDraws(`${key}:images`); }
  get all(): readonly Target[] { return (this.now ??= this.those()).all; }
  // To be asked anew: a tick has gone by, or an image has been struck away.
  clear(): void { [this.held, this.now] = [new Map(), undefined]; }
  whom(foe: Body, you: Target): Target {
    const had = this.held.get(foe);
    if (had) { return had; }
    const { all, stood } = this.now ??= this.those();
    if (!all.length) { return you; }
    let [whom, most] = [you, this.draws.of(foe.fighter.id, 'you', stood)];
    for (const one of all) {
      if (one.goes && HallSpace.far(one.at, foe.at) > HallBeliefs.near) { continue; }
      const much = this.draws.of(foe.fighter.id, one.image!);
      if (much > most) { [whom, most] = [one, much]; }
    }
    this.held.set(foe, whom);
    return whom;
  }
}
