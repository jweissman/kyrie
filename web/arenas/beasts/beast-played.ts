import type { Body } from '../arena-painter';
import type { Played } from '../figure/played';
import type { Between, Poses } from '../figure/poses';
import type { Goes } from './beast-made';

// How a beast of any kind holds itself at each moment of what it does, by the same plain values as a person's (Body).
// gone is in squares; a blow is drawn back by 0.32 of it, and home at 0.52 (BeastPlayed.blow).
export class BeastPlayed implements Played {
  private static readonly moments = { still: 8, walk: 16, run: 16, strike: 14, falls: 8, whirl: 12 } as const;
  // From how much of its full pace it runs; how many seconds it stands before it stands so again.
  private static readonly runs = 0.65;
  private static readonly stands = 3.2;
  // How many times in a second a sling goes round.
  private static readonly whirls = 2.6;
  static readonly blow = { back: 0.32, home: 0.52 } as const;
  constructor(private readonly poses: Poses, private readonly name: string, private readonly goes: Goes) {}
  async ready(wait: () => Promise<unknown>): Promise<void> {
    const all: Partial<Body>[] = [{}, { pace: 0.4 }, { pace: 1 }, { swing: 0.5 }, { lies: 1 }, { hurt: 0.2 }];
    if (this.goes.whirl) { all.push({ whirls: 0 }); }
    for (const one of all) {
      await wait();
      this.pose({ of: this.name, facing: 0, gone: 0, pace: 0, ...one }, 0);
    }
  }
  pose(body: Body, seconds: number): Between {
    const { lies = 0, hurt = 0 } = body;
    return lies ? this.once('falls', lies)
      : this.poses.hurt(`${this.name} hurt`, this.does(body, seconds), hurt, () => this.goes.hurt());
  }
  private does({ gone, pace, swing = 0, whirls }: Body, seconds: number): Between {
    const { strides: [walk, run], whirl } = this.goes;
    if (whirls !== undefined && whirl) {
      return this.poses.round(`${this.name} whirl`, [BeastPlayed.moments.whirl, whirls * BeastPlayed.whirls], whirl);
    }
    if (swing) { return this.once('strike', swing); }
    if (!pace) { return this.round('still', seconds / BeastPlayed.stands); }
    return pace < BeastPlayed.runs ? this.round('walk', gone / walk) : this.round('run', gone / run);
  }
  private round(does: 'still' | 'walk' | 'run', part: number): Between {
    return this.poses.round(`${this.name} ${does}`, [BeastPlayed.moments[does], part], p => this.goes[does](p));
  }
  private once(does: 'strike' | 'falls', part: number): Between {
    return this.poses.through(`${this.name} ${does}`, [BeastPlayed.moments[does], part], p => this.goes[does](p));
  }
}
