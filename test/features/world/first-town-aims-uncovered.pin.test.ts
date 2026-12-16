import { describe, expect, it } from 'bun:test';
import { ModuleWriter } from 'kyr-lang';
import { NodeBundleSource } from '../../../src/campaign/node-bundle-source';
import { PlayerView } from '../../../src/presentation/player-view';
import { Journey } from '../../../src/session/journey';
import { DrawnWorld } from '../../../src/composition/drawn-world';
import { Placed } from '../../support/placed';
import type { PlaySession } from '../../../src/session/play-session';

const start = async () => Journey.of(await DrawnWorld.start('thorn', {
  origin: 'wanderer', party: [{ name: 'Wenna', raceId: 'human', classId: 'warrior' }]
}, NodeBundleSource.shared));
const hasAim = (j: Journey, id: string) => PlayerView.observe(j.campaign).objectives?.some(o => o.id === id) ?? false;
const names = (s: PlaySession) => PlayerView.choices(s.campaign).map(c => c.choice.name);
const knows = (s: PlaySession, kind: 'assert' | 'retract', fact: string, at?: string) => {
  const c = s.campaign as unknown as { world: { apply(c: unknown[]): unknown }; commit(w: unknown): void };
  c.commit(c.world.apply([{ kind, call: ModuleWriter.call('knows', 'party', fact) },
    ...at ? [{ kind: 'assert', call: ModuleWriter.call('at', 'party', at) }] : []]));
};

describe('World › First-town aims uncovered by investigation', () => {
  it('reveals the keep, the Walk and the career only after asking or searching', async () => {
    const j = await start();
    await j.play('To the landing', 'Read the notice on the well-post', 'Into .*', 'Out .*',
      '==day 2 09:00', '>s1_green');
    expect(Placed.holds(j, 'knows', 'party', 'keep__levy_called')).toBe(true);
    expect(Placed.holds(j, 'knows', 'party', 'keep__lord_unseen')).toBe(false);
    expect([hasAim(j, 'keep__keep_rumoured'), hasAim(j, 'walk__find_walk'), hasAim(j, 'career__dragon')])
      .toEqual([false, false, false]);

    const keeper = j.campaign.world.one('at', 'region__s1_innkeeper');
    expect(keeper).toBeDefined();
    Placed.at(j, keeper!);
    await j.play('Ask .* about the crier');
    expect(Placed.holds(j, 'knows', 'party', 'keep__lord_unseen')).toBe(true);
    expect(hasAim(j, 'keep__keep_rumoured')).toBe(true);

    await j.play('>walk__camp_a', 'Ask .* where the Walk is going');
    expect(hasAim(j, 'walk__find_walk')).toBe(true);

    await j.play('>s1_green');
    for (let tries = 0; tries < 20 && !hasAim(j, 'career__dragon'); tries++) {
      await j.play('Search under the notices for the Rì\'s commission');
    }
    expect(hasAim(j, 'career__dragon')).toBe(true);
  }, 300000);
  // On Iscoed's green the widow's price is told to one who has sat with her on her step and read her grief, never
  // asked of her by a stranger in passing (OR-9001); read wrong, she keeps her counsel, and may be sat with again.
  it('tells the widow\'s price to one who has sat with her, not to a stranger in passing', async () => {
    const s = await DrawnWorld.start('iscoed', { origin: 'drove',
      party: [{ name: 'Wenna', raceId: 'human', classId: 'warrior' }] }, NodeBundleSource.shared);
    knows(s, 'retract', 'pricePatron__grief', s.campaign.world.one('at', 'pricePatron__widow')!);
    expect(names(s)).toContainEqual(expect.stringMatching(/^Sit a while on the step with the woman in black/));
    await s.leg('talk_to(pricePatron__widow)');
    expect(names(s).filter(n => /what she is waiting for/.test(n))).toEqual([]);
    knows(s, 'assert', 'pricePatron__grief');
    expect(names(s)).toContain('Ask the woman in black what she is waiting for');
    await s.leg(PlayerView.choices(s.campaign).find(c => /what she is waiting for/.test(c.choice.name))!.choice.id);
    expect(s.campaign.world.test(ModuleWriter.call('knows', 'party', 'pricePatron__price'))).toBe(true);
    // Her price known, the step is not sat on again for it.
    expect(names(s).filter(n => /^Sit a while on the step/.test(n))).toEqual([]);
  }, 60000);
});
