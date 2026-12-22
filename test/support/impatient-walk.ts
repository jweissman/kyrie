import { PlayTool } from '../../src/cli/play-tool';
import type { Journey } from '../../src/session/journey';
import { Narrator } from '../../src/presentation/narrator';
import { ScreenModel } from '../../src/ui/screen-model';
import type { CreatureStore } from '../../src/creature-store';
import type { Glance } from '../../src/presentation/glance-types';
import { BannerClaims } from './banner-claims';

// The impatient presser's first cold run (2026-12-26-impatient-presser-v3-1: talirawe, set out at once, Tam a human
// warrior of the lost sister), replayed headless on its way into the old workings and back to the shrine, as the run
// pressed it (test/features/world/gold-to-help.pin): what the banner claimed there, held to the world (BannerClaims).
// - OR-10191: back in town, "more hands, or more seasoning" had been said of the old workings where no way from here
//   went into them, the goblins left there reckoned "should be won": now nothing is claimed of them but the way there
//   (known; OR-10378: a place the aim names, never "still to be found");
// - OR-10190: Wenna down and her binding failed, "no way to a bed or a healer is known from here" had been said at the
//   shrine whose priestess sells both: now she is the step (tended).
export class ImpatientWalk {
  static readonly known = 'The way toward the old workings under the beeches is known, '
    + 'but nothing here goes on along it now.';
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
  // Out of the pit, Aled cut loose, the rats fought, Wenna freed, Morrow talked round.
  static async out(j: Journey): Promise<void> {
    for (const [step, roll] of [['Turn your back to the draught', 'pass'], ['Strike a match', 'pass'],
      ['Ask Wenna how to get out', 'pass'], ['Bank the fire'], ['Take Kell as he steps off the ladder', 'pass'],
      ['To the wheel-race cellar'], ['Cut Aled Hale loose'], ['Gather up what lies here']] as const) {
      j.roll(roll); await j.play(step); j.roll();
    }
    for (let n = 0; n < 12 && j.offers('Attack'); n++) { await j.fight('Attack'); }
    await j.play('Take the iron bar off the wheel-shaft', 'Lever up the race-grating', 'Cut the bell-rope',
      'Ask Wenna about Morrow', 'Up to the mill yard');
    j.roll('pass'); await j.play('Tell Morrow he has no right'); j.roll();
  }
  // Back at the shrine from the adit; then Wenna down, Tam at four, her binding tried and failed: what the banner
  // said each time, and its breaches.
  static async shrine(): Promise<{ at: string | undefined; back: [string | undefined, string[]];
    down: [Glance['continuance'], string[]] }> {
    const j = await this.tam(), c = j.campaign;
    await this.out(j);
    await this.gold(j, 10);
    const at = j.at('party');
    j.put('party', 'region__s1_shrine');
    const back: [string | undefined, string[]] = [this.glance(j).continuance?.said,
      BannerClaims.breaches(c, this.glance(j))];
    const store = (c as unknown as { creatures: CreatureStore }).creatures;
    const lease = store.acquire([...c.readout.partyIds]);
    try {
      for (const m of lease.creatures) { m.state.hp = /Wenna/.test(m.name) ? 0 : 4; }
      lease.commit(lease.creatures);
    } finally { lease.release(); }
    c.refreshProjection();
    j.roll('fail'); await j.play('Tend Wenna Hale'); j.roll();
    return { at, back, down: [this.glance(j).continuance, BannerClaims.breaches(c, this.glance(j))] };
  }
}
