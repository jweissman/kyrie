import { describe, expect, it } from 'bun:test';
import { EngineHost } from '../../../web/engine/engine-host';
import type { Frame } from '../../../src/creation/protocol';
import { GoldFollower } from '../../support/gold-follower';
import { GoldBreach } from '../../support/gold-breach';
import { Walked } from '../../support/walked';

// Feature pins: see test/features/choice/consequence.pin.test.ts. World › Gold past the errand (the owner's play of
// 3 December: "I accepted two quests but nothing was giving me gold anywhere … the quests both petered out and I'm
// just wandering around town with nothing to do"). A life on a seed the page's New Game draws (pufopude, the site's
// pool), come with the brothers' letter: the errand done and shown at the shrine, the shrine-keeper reads the makers'
// fear in the copies and the jar of day is the aim. It is in the embalmers' room, in the halls below the passage-grave,
// which no way the company knows reaches yet; the stair under the fallen stones is the way in. Nothing had been gold
// anywhere, in the shrine, the town or the woods (AimRoute.mouth): taken up, the gold now goes from the shrine to the
// stair, one row of the aim's gold at every place on the way. (There, one alone is led to the companion waiting at the
// stair before the halls' dead, OR-412: Outmatched's help, which is not this pin's.) In the village the way is down
// through the crypt under the church and out by the vault's broken wall (DR-510, 28 December; through the town and the
// woods until then), and the one fight that holds it is the player's to take (GoldFollower.fight).
describe('World › Gold past the errand', () => {
  it('leads the jar of day from the shrine to the stair under the fallen stones by gold, at every place on the way', async () => {
    const host = new EngineHost(() => undefined);
    // The town's gold thread; contested openings are proved by the-contested-opening pin.
    let f = await host.handle({ kind: 'begin', campaign: 'world', seed: 'pufopude', origin: 'order', opening: 'none',
      party: [{ name: 'Wenna', raceId: 'human', classId: 'warrior' }] }) as Frame;
    const jar = (x: Frame) => x.screen.aims?.find(a => a.id.endsWith('_ud_bane_aim'));
    const walked: string[] = [];
    const there = (x: Frame) => !!jar(x)?.followed && /^region__s\d+_ud$/.test(x.screen.place.id);
    for (let acts = 0; acts < 40 && !there(f); acts++) {
      // The row in the aim's gold, or inside a thing's opener drawn gold, the first of its acts (GoldFollower).
      const rows = GoldFollower.rows(f), gilt = rows.filter(x => x.tone === 'gold');
      const gold = gilt.find(x => x.row.command)?.row ?? gilt.flatMap(x => x.row.children ?? []).find(c => c.command);
      const follow = GoldFollower.taking(f);
      const leave = f.question?.talk ? rows.find(x => /^take_leave\(/.test(x.row.command ?? ''))?.row : undefined;
      // Once the jar is the aim followed, out of a talk, the gold is never gone.
      const fight = gold ? undefined : GoldFollower.fight(f);
      if (jar(f)?.followed && !f.question?.talk) {
        walked.push(`${f.screen.place.name}: ${gold?.label ?? fight?.label ?? 'nothing gold'}`);
      }
      const pick = gold ?? follow ?? leave ?? fight;
      if (!pick?.command) { break; }
      f = await Walked.fought(host, pick.command);
    }
    expect(jar(f)?.followed).toBe(true);
    expect(walked.filter(w => w.endsWith('nothing gold'))).toEqual([]);
    expect(there(f)).toBe(true);
    // One walk from the shrine, the rooms between gone through before (29 December, OR-13449; each of the crypt's rooms
    // a row until then); a light in the crypt is all that comes between. First the one beside the shrine-keeper who
    // copies the names is asked, met on the church's page since a talk holds nobody else's rows (DR-591, 29 December).
    const [first, ...on] = walked.filter(w => !/: Light /.test(w)).map(w => w.split(': ')[1]!);
    expect(first).toMatch(/^Talk to /);
    expect(new Set(on)).toEqual(new Set(['To the stair under the fallen stones']));
  }, 120000);
  // The errand seen through (OR-9649): the gold on the deployed page, a life come with the lost sister's letter, had
  // found her cloak-pin at the wood's top and stood there with nothing gold and nothing said, the old stones held and
  // offered to be taken up. Her pin tells what she went down for, and the aim it opens is the chosen one carried on
  // (OR-10865; an impatient presser had stood ten presses with no gold there): one row gold, and the page says so.
  // Re-pinned 27 December (OR-12835): the aim it opens is the sister still, who went down after what the pin tells of,
  // where it had been the thing itself, and nobody spoke of her again.
  // 28 December (DR-510): the pin lies in the vault under the village's church, past the one fight that holds the way,
  // which is hers to take; at the wood's top until then.
  it("goes on into what the sister's cloak-pin tells of, once it is found, and says that the aim is met", async () => {
    const host = new EngineHost(() => undefined), c = () => host.played!.campaign;
    let f = await host.handle({ kind: 'begin', campaign: 'world', seed: 's0', origin: 'lost', opening: 'none',
      party: [{ name: 'Wenna', raceId: 'human', classId: 'warrior' }] }) as Frame;
    const followed = (x: Frame) => x.screen.aims?.find(a => a.followed)?.id;
    const breaches: string[] = [], walked: string[] = [];
    // The first row takes it up, by the way that is its step (HeldWay).
    expect(GoldFollower.pick(f)?.id).toBe(f.leaf.glance!.acts.find(a => a.aim === 'origin__gone')!.choice);
    for (let n = 0; n < 16 && (n === 0 || followed(f) === 'origin__gone'); n++) {
      const broke = GoldBreach.of(c(), f.leaf.glance!, f.screen);
      if (broke) { breaches.push(`${n} at ${f.screen.place.id}: ${broke}`); }
      const pick = GoldFollower.pick(f) ?? GoldFollower.fight(f);
      if (!pick?.command) { break; }
      walked.push(pick.command);
      f = await Walked.fought(host, pick.command);
    }
    expect(walked.some(w => w.startsWith('take_item(origin__pin'))).toBe(true);
    expect(breaches).toEqual([]);
    expect(f.screen.place.id).toMatch(/_crypt_vault$/);
    expect(followed(f)).toBe('origin__after_her');
    expect((f.leaf.exchange?.lines ?? []).map(l => l.text).join(' ')).toMatch(/Your aim to [^.]+ is met\. Now /);
    // Her next torch was lit before the prize was taken up (OR-12255), so that nothing but the way on is asked for: one
    // row is gold. The search had ended in the dark, a light its first step, until 29 December.
    expect(GoldFollower.rows(f).filter(r => r.tone === 'gold')).toHaveLength(1);
  }, 60000);
});
