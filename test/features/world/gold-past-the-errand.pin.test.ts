import { describe, expect, it } from 'bun:test';
import { EngineHost } from '../../../web/engine/engine-host';
import { MenuModel } from '../../../src/frame/menu-model';
import type { Frame } from '../../../src/creation/protocol';
import { GoldFollower } from '../../support/gold-follower';
import { GoldBreach } from '../../support/gold-breach';
import { Walked } from '../../support/walked';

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
      const follow = GoldFollower.taking(f);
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
    // Re-pinned 24 December (OR-11102): every place on the way has been walked, so the gold is the one walk through
    // them, where it had been four or more ways a step at a time.
    expect(walked).toEqual([expect.stringMatching(/: To the fallen stones under the beeches$/)]);
  }, 120000);
  // The errand seen through (OR-9649): the gold on the deployed page, a life come with the lost sister's letter, had
  // found her cloak-pin at the wood's top and stood there with nothing gold and nothing said, the old stones held and
  // offered to be taken up. Her pin tells what she went down for, and the aim it opens is the chosen one carried on
  // (OR-10865; an impatient presser had stood ten presses with no gold there): one row gold, and the page says so.
  // Re-pinned 27 December (OR-12835): the aim it opens is the sister still, who went down after what the pin tells of,
  // where it had been the thing itself, and nobody spoke of her again.
  it("goes on into what the sister's cloak-pin tells of, once it is found, and says that the aim is met", async () => {
    const host = new EngineHost(() => undefined), c = () => host.played!.campaign;
    let f = await host.handle({ kind: 'begin', campaign: 'world', seed: 's0', origin: 'lost', opening: 'none',
      party: [{ name: 'Wenna', raceId: 'human', classId: 'warrior' }] }) as Frame;
    const followed = (x: Frame) => x.screen.aims?.find(a => a.followed)?.id;
    const breaches: string[] = [], walked: string[] = [];
    // The first row takes it up, by the way that is its step (HeldWay).
    expect(GoldFollower.pick(f)?.id).toBe(f.leaf.glance!.acts.find(a => a.aim === 'origin__gone')!.choice);
    for (let n = 0; n < 12 && (n === 0 || followed(f) === 'origin__gone'); n++) {
      const broke = GoldBreach.of(c(), f.leaf.glance!, f.screen);
      if (broke) { breaches.push(`${n} at ${f.screen.place.id}: ${broke}`); }
      const pick = GoldFollower.pick(f);
      if (!pick?.command) { break; }
      walked.push(pick.command);
      f = await Walked.fought(host, pick.command);
    }
    expect(walked.some(w => w.startsWith('take_item(origin__pin'))).toBe(true);
    expect(breaches).toEqual([]);
    expect(f.screen.place.id).toMatch(/_wood_top$/);
    expect(followed(f)).toBe('origin__after_her');
    expect(GoldFollower.rows(f).filter(r => r.tone === 'gold')).toHaveLength(1);
    expect((f.leaf.exchange?.lines ?? []).map(l => l.text).join(' ')).toContain('Your aim is met: now ');
  }, 60000);
});
