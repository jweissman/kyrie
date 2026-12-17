import { describe, expect, it } from 'bun:test';
import { ModuleWriter } from 'kyr-lang';
import { NodeBundleSource } from '../../../src/campaign/node-bundle-source';
import { PlayerView } from '../../../src/presentation/player-view';
import { Journey } from '../../../src/session/journey';
import { DrawnWorld } from '../../../src/composition/drawn-world';
import { Placed } from '../../support/placed';
import type { PlaySession } from '../../../src/session/play-session';
import { Played } from '../../support/played';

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
  // On Iscoed's green the widow's price is told to one who sits a while with her on her step and reads her right,
  // never to a stranger's question (OR-9001): asked, she says only who she waits for.
  it('tells the widow\'s price to one who has sat with her, not to a stranger in passing', async () => {
    const s = await DrawnWorld.start('iscoed', { origin: 'drove',
      party: [{ name: 'Wenna', raceId: 'human', classId: 'warrior' }] }, NodeBundleSource.shared);
    const price = () => s.campaign.world.test(ModuleWriter.call('knows', 'party', 'pricePatron__price'));
    knows(s, 'retract', 'pricePatron__price', s.campaign.world.one('at', 'pricePatron__widow')!);
    await Played.leg(s, 'talk_to(pricePatron__widow)');
    expect(names(s)).toContainEqual(expect.stringMatching(/^Sit a while on the step with the woman in black/));
    const asked = await Played.leg(s, PlayerView.choices(s.campaign)
      .find(c => /what she is waiting for/.test(c.choice.name))!
      .choice.id);
    expect([asked.response, price()]).toEqual([expect.stringContaining('For my boy'), false]);
    const sat = await Played.leg(s, PlayerView.choices(s.campaign)
      .find(c => /^Sit a while on the step/.test(c.choice.name))!
      .choice.id);
    expect([sat.response, price()]).toEqual([expect.stringContaining('Dead or run'), true]);
    // Her price known, the step is not sat on again for it, nor the question asked.
    expect(names(s).filter(n => /^Sit a while on the step|what she is waiting for/.test(n))).toEqual([]);
  }, 60000);
  // The reeve is asked of the sea-gate at Gatesend by one who has read her notice or seen the sea run under the
  // gatehouse, never by a stranger who has done neither (OR-9002): met off the green, where her notice is not seen.
  it('asks the reeve of the sea-gate only on grounds read or seen', async () => {
    const s = await DrawnWorld.start('iscoed', { origin: 'drove',
      party: [{ name: 'Wenna', raceId: 'human', classId: 'warrior' }] }, NodeBundleSource.shared);
    const j = Journey.of(s);
    Placed.move(j, 'gate__reeve', 'region__s1_taproom');
    knows(s, 'retract', 'gate__gate_posted', 'region__s1_taproom');
    Placed.at(j, 'region__s1_taproom');
    await Played.leg(s, 'talk_to(gate__reeve)');
    expect(names(s).filter(n => /^Ask the reeve about the sea-gate/.test(n))).toEqual([]);
    knows(s, 'assert', 'gate__gate_seen');
    expect(names(s)).toContain('Ask the reeve about the sea-gate at Gatesend');
    await Played.leg(s, 'gate__reeve_gate');
    expect([hasAim(j, 'gate__gate_aim'), s.campaign.world.test(ModuleWriter.call('knows', 'party', 'gate__gate_seen'))])
      .toEqual([true, false]);
  }, 60000);
});
