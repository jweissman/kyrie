import type { Body } from '../arena-painter';
import { ArenaBlows } from '../arena-blows';
import { ArenaWalk } from '../arena-walk';
import { Bones } from './bones';
import type { Carriage } from './carriage';
import { Deeds } from './deeds';
import { Halts } from './halts';
import type { Jointed } from './jointed';
import { Moves, type Move } from './moves';
import { type Between, Poses } from './poses';
import type { Stance } from './stances';
import { Wields } from './wielding';

// How one kind of body holds itself at each moment of what it does (Body).
export interface Played {
  // Reckons all it will be drawn by, a little at a time. wait: until the page has had its turn.
  ready(wait: () => Promise<unknown>): Promise<void>;
  // by: how the body comes after whoever is played, where that is told (Carriage).
  pose(body: Body, seconds: number, by?: Carriage): Between;
  // How it is put together, if it can be thrown.
  readonly joints?: Jointed;
}

// A person, in the stance of their calling: who stands, walks, runs, strikes and falls.
export class PersonPlayed implements Played {
  // From how much of their full pace they walk, and run.
  static readonly paces = { walk: 0.3, run: 0.97 } as const;
  // How long a blow takes, in seconds (ArenaBlows.long), and a casting.
  static readonly takes = { strike: ArenaBlows.long / ArenaWalk.ticks, cast: 1.25 } as const;
  // The same with a light in the left hand, whatever else is on that arm.
  private readonly lit: Stance;
  constructor(private readonly poses: Poses, private readonly stance: Stance) {
    this.lit = stance.replace(/\w+$/, 'light') as Stance;
  }
  async ready(wait: () => Promise<unknown>): Promise<void> {
    const { poses, stance } = this;
    for (const move of Moves.all) { await wait(); poses.at(move, 0, stance); }
    for (const deed of ['strike', 'fall', 'cast'] as const) { await wait(); poses.once(deed, 0, stance); }
    await wait();
    this.shrunk(stance, [0, 0, 0], 0.5);
  }
  pose(body: Body, seconds: number, by?: Carriage): Between {
    const { lies = 0, hurt = 0, light } = body, stance = light ? this.lit : this.stance;
    const now = lies ? this.poses.once('fall', lies, stance)
      : this.shrunk(stance, by ? this.borne(by, stance, [body, seconds]) : this.does(body, stance, seconds),
        hurt);
    // An arm that is flung or held out is made anew for each frame, and is nothing to go on from.
    if (by && !PersonPlayed.reaches(body)) { by.row = PersonPlayed.nearest(now); }
    return now;
  }
  private static reaches({ looses, spreads, wields }: Body): boolean {
    return !!wields || !!spreads || !!looses && looses.since < Deeds.flung;
  }
  private static nearest([a, b, t]: Between): number { return t < 0.5 ? a : b; }
  // With a weight of their own: as they stop, as they turn about, or as they go, and so far into it from what they were
  // at before.
  private borne(by: Carriage, stance: Stance, [body, seconds]: readonly [Body, number]): Between {
    const { poses } = this, { stops, turns, mixes, from, gone, pace } = by, { nearest } = PersonPlayed;
    // A blow, or a casting, goes on over the same steps.
    if (body.swing || body.cast || PersonPlayed.reaches(body)) {
      return this.does({ ...body, gone, pace }, stance, seconds);
    }
    const now = stops ? poses.slowly(`${stance} stops ${stops.from}`, [Halts.moments, stops.part],
      Halts.bones.bind(Halts, stance, stops.from / Halts.steps)) : this.does({ ...body, gone, pace }, stance, seconds);
    if (from !== undefined && mixes < 1) { return [from, nearest(now), Halts.eased(mixes)]; }
    if (turns < 0.02) { return now; }
    return [nearest(now), poses.round(`${stance} turns`, [1, 0], () => Halts.turns(stance))[0], turns];
  }
  private shrunk(stance: Stance, now: Between, hurt: number): Between {
    return this.poses.hurt(`${stance} hurt`, now, hurt, () => Deeds.hurt(stance));
  }
  // At their full pace, or at none, they are between two moments of one movement; and else so much in the one and so
  // much in the other, by the nearest moment of each.
  private does(body: Body, stance: Stance, seconds: number): Between {
    const { gone, pace, swing = 0, cast = 0 } = body, { poses } = this, { run, walk } = PersonPlayed.paces;
    if (!swing && !cast && PersonPlayed.reaches(body)) { return this.lives(body, stance, seconds); }
    const [deed, part] = swing ? ['strike', swing] as const : ['cast', cast] as const;
    if (part) {
      return pace < walk ? poses.once(deed, part, stance)
        : this.goes([stance, pace < 0.65 ? 'walk' : 'run'], [deed, part, gone]);
    }
    if (pace > run) { return poses.at('run', gone, stance); }
    const stands = poses.at('stand', seconds / Moves.lasts.stand, stance);
    if (pace < 0.02) { return stands; }
    const walks = poses.at('walk', gone, stance);
    return pace < walk ? PersonPlayed.between(stands, walks, pace / walk)
      : PersonPlayed.between(walks, poses.at('run', gone, stance), (pace - walk) / (run - walk));
  }
  // An arm flung toward a place, or both held out, or a weapon wielded, while the rest of them stands or goes as it
  // did.
  private lives({ facing, gone, pace, looses, spreads = 0, aims, wields }: Body, stance: Stance,
    seconds: number): Between {
    const { paces: { walk } } = PersonPlayed, move = pace < 0.15 ? 'stand' : pace < (walk + 1) / 2 ? 'walk' : 'run';
    const still = move === 'stand', part = still ? seconds / Moves.lasts.stand : gone;
    const [now, one, two] = [0, 0.05, 0.09].map(late => {
      const pose = Poses.of(stance, move, part - (still ? 0 : late));
      if (wields) { return Wields.pose(pose, { ...wields, since: Math.max(0, wields.since - late * 0.4) }, still); }
      return spreads ? Deeds.spreads(pose, spreads, aims)
        : looses ? Deeds.looses(pose, looses.aim - facing, looses) : pose;
    });
    return this.poses.lives(Bones.of(now!, [one!, two!]));
  }
  private goes([stance, move]: readonly [Stance, Move], how: readonly ['strike' | 'cast', number, number]): Between {
    return this.poses.going(stance, move, how, PersonPlayed.takes[how[0]] / Moves.lasts[move]);
  }
  private static between([a, b, s]: Between, [c, d, t]: Between, part: number): Between {
    return [s < 0.5 ? a : b, t < 0.5 ? c : d, part];
  }
}
