import { PlayTool } from '../../src/cli/play-tool';
import type { Journey } from '../../src/session/journey';
import { Narrator } from '../../src/presentation/narrator';
import { ScreenModel } from '../../src/ui/screen-model';
import type { Glance } from '../../src/presentation/glance-types';
import { BannerClaims } from './banner-claims';
import { Wounded } from './wounded';
import { refused, roundFromBelow } from './mill-journey';

// The impatient presser's first cold run (2026-12-26-impatient-presser-v3-1: talirawe, set out at once, Tam a human
// warrior of the lost sister), replayed headless on its way into the old workings and back to the shrine, as the run
// pressed it (test/features/world/gold-to-help.pin): what the banner claimed there, held to the world (BannerClaims).
// - OR-10191: back in town, "more hands, or more seasoning" had been said of the old workings where no way from here
//   went into them, the goblins left there reckoned "should be won": now nothing is claimed of them, and the way back
//   there is led;
// - OR-10190: Wenna down and her binding failed, "no way to a bed or a healer is known from here" had been said at the
//   shrine whose priestess sells both: now she is the step (tended).
export class ImpatientWalk {
  static readonly tended = 'Wenna Hale is down, and Dayereth here can tend them.';
  static async tam(): Promise<Journey> {
    return (await PlayTool.start(PlayTool.parse(['--world', 'talirawe', '--origin', 'lost', '--as', 'human/warrior/Tam',
      '--opening', 'oubliette']))).journey;
  }
  static glance(j: Journey): Glance { return Narrator.leaf(j.campaign, ScreenModel.build(j.campaign)).glance!; }
  // The page's gold taken, as the run took it.
  static async gold(j: Journey, n: number): Promise<void> {
    for (let i = 0; i < n; i++) {
      const a = this.glance(j).acts[0]!;
      await j.perform(a.command ?? a.choice, a.label);
    }
  }
  // Out of the pit, Morrow at its grate refused, Kell asked what is owed, Aled cut loose, Wenna levered out, and Morrow
  // talked round.
  static async out(j: Journey): Promise<void> {
    for (const [step, roll] of [['Turn your back to the draught', 'pass'], ['Strike a match', 'pass'],
      ...refused.map(r => [r] as const), ['Ask Wenna how to get out', 'pass'], ['Bank the fire'],
      ['Take Kell as he steps off the ladder', 'pass'], ['Ask Kell what Morrow pays him'], ['To the wheel cellar'],
      ['Cut Aled Hale loose'], ['Gather up what lies here'], ['Draw the iron bar'], ['To the wheel-pit'],
      ["Lever up Wenna's grating"], ['Ask Wenna about Morrow'], ...roundFromBelow.map(r => [r] as const),
      ['Tell Morrow there is no pay in this mill', 'pass']] as const) {
      j.roll(roll); await j.play(step); j.roll();
    }
  }
  // Back at the shrine from the foot of the winze, come to by the twenty-fifth row led first (five of them the night at
  // the shrine and the level taken there, OR-11141; five the switch at the crossing and the adit it opens, OR-12830;
  // five the light and what lay in three rooms on the way, OR-13070); then Wenna down, Tam at four, her binding tried
  // and failed: what the banner said each time, or where it led with nothing said, and its breaches.
  static async shrine(): Promise<{ at: string | undefined; back: [string | undefined, string[]];
    down: [Glance['continuance'], string[]] }> {
    const j = await this.tam(), c = j.campaign;
    await this.out(j);
    await this.gold(j, 25);
    const at = j.at('party');
    j.put('party', 'region__s1_shrine');
    const led = this.glance(j).continuance, to = led && 'witness' in led ? led.witness : undefined;
    const back: [string | undefined, string[]] = [led?.said ?? to,
      BannerClaims.breaches(c, this.glance(j))];
    Wounded.company(c, m => /Wenna/.test(m.name) ? 0 : 4);
    j.roll('fail'); await j.play("Bind Wenna Hale's wounds"); j.roll();
    return { at, back, down: [this.glance(j).continuance, BannerClaims.breaches(c, this.glance(j))] };
  }
}
