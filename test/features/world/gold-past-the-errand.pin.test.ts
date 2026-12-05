import { describe, expect, it } from 'bun:test';
import { EngineHost } from '../../../web/engine/engine-host';
import { MenuModel } from '../../../src/frame/menu-model';
import type { Frame } from '../../../src/creation/protocol';
import { GoldFollower } from '../../support/gold-follower';

// Feature pins: see test/features/choice/consequence.pin.test.ts. World › Gold past the errand (the owner's play of
// 3 December: "I accepted two quests but nothing was giving me gold anywhere … the quests both petered out and I'm
// just wandering around town with nothing to do"). A life on a seed the page's New Game draws (pufopude, the site's
// pool), come with the brothers' letter: the errand done and shown at the shrine, the shrine-keeper reads the makers'
// fear in the copies and the jar of day is the aim. It is in the embalmers' room, in the halls below the passage-grave,
// which no way the company knows reaches yet; the stair under the fallen stones it was led to an hour before is the
// way in. Nothing had been gold anywhere, in the shrine, the town or the woods (AimRoute.mouth): taken up, the gold
// now goes from the shrine through the town and the woods to the fallen stones, one row of the aim's gold at every
// place on the way. (There, one alone is led to the companion waiting at the stair before the halls' dead, OR-412:
// Outmatched's help, which is not this pin's.)
describe('World › Gold past the errand', () => {
  it('leads the jar of day from the shrine to the fallen stones by gold, at every place on the way', async () => {
    const host = new EngineHost(() => undefined);
    // The town's gold thread; contested openings are proved by the-contested-opening pin.
    let f = await host.handle({ kind: 'begin', campaign: 'world', seed: 'pufopude', origin: 'order', opening: 'none',
      party: [{ name: 'Wenna', raceId: 'human', classId: 'warrior' }] }) as Frame;
    const jar = (x: Frame) => x.screen.aims?.find(a => a.id.endsWith('_ud_bane_aim'));
    const walked: string[] = [];
    const there = (x: Frame) => !!jar(x)?.followed && /_wood_stones$/.test(x.screen.place.id);
    for (let acts = 0; acts < 40 && !there(f); acts++) {
      // The row in the aim's gold, or inside a thing's opener drawn gold, the first of its acts (GoldFollower).
      const rows = GoldFollower.rows(f), gilt = rows.filter(x => x.tone === 'gold');
      const gold = gilt.find(x => x.row.command)?.row ?? gilt.flatMap(x => x.row.children ?? []).find(c => c.command);
      const follow = rows.find(x => x.row.command?.startsWith('follow:'))?.row;
      const leave = f.question?.talk ? rows.find(x => /^take_leave\(/.test(x.row.command ?? ''))?.row : undefined;
      // Once the jar is the aim followed, out of a talk, the gold is never gone.
      if (jar(f)?.followed && !f.question?.talk) { walked.push(`${f.screen.place.name}: ${gold?.label ?? 'nothing gold'}`); }
      const pick = gold ?? follow ?? leave;
      if (!pick?.command) { break; }
      f = await host.handle(MenuModel.request(pick.command)) as Frame;
    }
    expect(jar(f)?.followed).toBe(true);
    expect(walked.filter(w => w.endsWith('nothing gold'))).toEqual([]);
    expect(there(f)).toBe(true);
    expect(walked.length).toBeGreaterThanOrEqual(4);
  }, 120000);
});
