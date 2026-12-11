import { RegionWaterside, type Chalked } from '../../src/world/region-waterside';
import { Tiny } from './tiny';

// A waterside (data/generation/town/pleasures.kyrt's ws_ groups) alone, in the smallest world it is met in: the
// waterside, the green above it and a taproom off the green, whoever works the waterside (or nobody there, when away),
// the innkeeper at the taproom, and a company of one at the waterside, on the horizon of the inhabitants, belongings
// and probing. Its ids are the fragment's own (t__wd_waterside, t__wd_r1); its riddle is the one given, else the
// echo's.
export class Waterside {
  static readonly echo: Chalked = { question: 'I speak without a mouth and hear without ears. I have no body, but I '
    + 'come alive with wind.', answer: 'echo', words: ['hurricane', 'echo', 'reflection'] };
  static kyr(options: { away?: boolean; riddle?: Chalked } = {}): string {
    return ['Place wd_green "the green" is room at 0, 0 outdoors.',
      'Place wd_waterside "the waterside" is room at 1, 0 outdoors.',
      'Place wd_houses "the houses" is room at 0, 2 outdoors.',
      'Place wd_taproom "the taproom" is room at 2, 0 indoors.',
      'Passage wd_path "the path down to the water" is path between wd_green and wd_waterside.',
      'Passage wd_lane "the lane" is path between wd_green and wd_houses.',
      'Passage wd_door "the taproom door" is door between wd_green and wd_taproom.',
      `Person wd_r1 "Wulfrun" at ${options.away ? 'wd_houses' : 'wd_waterside'} { Role "a net-maker". Ancestry human. `
        + 'Peaceable. Pronouns she. }',
      'Person wd_innkeeper "Nicol" at wd_taproom { Role "the innkeeper". Ancestry human. Peaceable. Pronouns he. }',
      'Company party "You" of 1 at wd_waterside.',
      ...RegionWaterside.written({ s: 'wd', town: 'Lowmouth', r: 'wd_r1', inn: 'wd_taproom' },
        options.riddle ?? this.echo), 'Goal false.'].join('\n');
  }
  // A company of one at the waterside, in the morning.
  static start(options: { away?: boolean; riddle?: Chalked } = {}): Promise<Tiny> {
    return Tiny.start(this.kyr(options), { horizon: ['inhabitants', 'belongings', 'probing'], seed: 'waterside' });
  }
  static rows(t: Tiny): string[] { return t.journey.choices().map(c => c.label); }
  // What the last few steps told, the scene's perceptions with them, the marks made plain.
  static said(t: Tiny, last = 1): string {
    return t.campaign.history.slice(-last).flatMap(h => [h.response ?? '', ...(h.perceptions ?? []).map(p => p.text)])
      .join(' ').replace(/[‘’]/g, "'");
  }
}
