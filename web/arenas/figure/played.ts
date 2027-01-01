import type { Body } from '../arena-painter';
import { ArenaBlows } from '../arena-blows';
import { ArenaWalk } from '../arena-walk';
import { Moves, type Move } from './moves';
import type { Between, Poses } from './poses';
import type { Stance } from './stances';

// How one kind of body holds itself at each moment of what it does (Body).
export interface Played {
  // Reckons all it will be drawn by, a little at a time. wait: until the page has had its turn.
  ready(wait: () => Promise<unknown>): Promise<void>;
  pose(body: Body, seconds: number): Between;
}

// A person, in the stance of their calling: who stands, walks, runs, strikes and falls.
export class PersonPlayed implements Played {
  // From how much of their full pace they walk, and run.
  static readonly paces = { walk: 0.3, run: 0.97 } as const;
  // How long a blow takes, in seconds (ArenaBlows.long).
  private static readonly blow = ArenaBlows.long / ArenaWalk.ticks;
  // The same with a light in the left hand, whatever else is on that arm.
  private readonly lit: Stance;
  // moves: what is reckoned before it is wanted: all that there is, but of one who only stands.
  constructor(private readonly poses: Poses, private readonly stance: Stance,
    private readonly moves?: readonly Move[]) {
    this.lit = stance.replace(/\w+$/, 'light') as Stance;
  }
  async ready(wait: () => Promise<unknown>): Promise<void> {
    const { poses, stance, moves } = this;
    for (const move of moves ?? Moves.all) { await wait(); poses.at(move, 0, stance); }
    if (moves) { return; }
    for (const deed of ['strike', 'fall'] as const) { await wait(); poses.once(deed, 0, stance); }
  }
  // At their full pace, or at none, they are between two moments of one movement; and else so much in the one and so
  // much in the other, by the nearest moment of each.
  pose({ gone, pace, swing = 0, lies = 0, light }: Body, seconds: number): Between {
    const { poses } = this, stance = light ? this.lit : this.stance, { run, walk } = PersonPlayed.paces;
    if (lies) { return poses.once('fall', lies, stance); }
    if (swing) {
      return pace < walk ? poses.once('strike', swing, stance) : this.strikes([stance, pace < 0.65 ? 'walk' : 'run'], swing, gone);
    }
    if (pace > run) { return poses.at('run', gone, stance); }
    const stands = poses.at('stand', seconds / Moves.lasts.stand, stance);
    if (pace < 0.02) { return stands; }
    const walks = poses.at('walk', gone, stance);
    return pace < walk ? PersonPlayed.between(stands, walks, pace / walk)
      : PersonPlayed.between(walks, poses.at('run', gone, stance), (pace - walk) / (run - walk));
  }
  private strikes([stance, move]: readonly [Stance, Move], swing: number, gone: number): Between {
    return this.poses.going(stance, move, [swing, gone], PersonPlayed.blow / Moves.lasts[move]);
  }
  private static between([a, b, s]: Between, [c, d, t]: Between, part: number): Between {
    return [s < 0.5 ? a : b, t < 0.5 ? c : d, part];
  }
}
