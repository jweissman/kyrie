import { describe, expect, it } from 'bun:test';
import { DrawnWorld } from '../src/composition/drawn-world';
import { NodeBundleSource } from '../src/campaign/node-bundle-source';
import { Journey } from '../src/session/journey';
import { PlayerView } from '../src/presentation/player-view';
import { ScreenModel } from '../src/ui/screen-model';
import { Narrator } from '../src/presentation/narrator';
import { Pursuit } from '../src/session/pursuit';
import type { PlaySession } from '../src/session/play-session';

// The aim's gold where the aim is (round 7, both players): in the rats' nest, with the nest's aim followed and the
// old buck rat that keeps it in front of the company, the page had led "To the old drain, toward your aim" past it;
// and once it was dead, the aim gone on to the merchant owed word of it, nothing led back up toward him.
describe('the rats\' nest', () => {
  const choose = async (s: PlaySession, pattern: RegExp) => {
    const c = PlayerView.choices(s.campaign).find(x => pattern.test(x.choice.id));
    if (c) { await s.perform(c.choice.id); }
  };
  const glance = (s: PlaySession) => Narrator.leaf(s.campaign, ScreenModel.build(s.campaign)).glance!;
  // To the nest, its aim followed, as both players chose it: a lone warrior of the level given.
  const nest = async (level: number) => {
    const s = await DrawnWorld.start('kahitude', { origin: 'debt', party: [{ name: 'Ralf', raceId: 'human',
      classId: 'warrior', level }] }, NodeBundleSource.shared);
    const walk = async (to: string) => {
      for (const [passage, next] of Journey.way(s.campaign.world, s.campaign.world.one('at', 'party')!, to)) {
        if (!PlayerView.choices(s.campaign).some(x => x.choice.id === `go(${passage},${next})`)) {
          await choose(s, /unlock|open/);
        }
        await s.leg(`go(${passage},${next})`);
        if (/cellar/.test(next)) { await choose(s, /^light_item\(/); }
      }
    };
    // The notice read first: the job is asked after only by one who has heard of it (OR-370).
    await walk('region__s1_green');
    await choose(s, /_u_notice_read\(/);
    await walk(s.campaign.world.one('at', 'region__s1_merchant')!);
    await choose(s, /merchant_matter/);
    await choose(s, /rats_job_ask/);
    await walk('region__s1_u_warren');
    await s.perform('attack(region__s1_u_rats)');
    Pursuit.follow(s.campaign, 'region__s1_u_rats_job_run');
    await choose(s, /nest_way/);
    // A light made only where none burns: a second, lit before the buck, had given him the first blow as the dice
    // fall with the hour (the walk a minute longer by the market street, OR-8098).
    const lit = PlayerView.choices(s.campaign).some(c => /^douse_light\(/.test(c.choice.id));
    if (!lit) { await choose(s, /^light_item\(/); }
    return s;
  };
  // At the third level the old buck rat cannot end him, and is led at. (At the second he could, since the Second Wind
  // is the SRD 5.1's, once until a rest, OR-9341: spent on the brood, it is not there for the buck, who is reckoned
  // hard and mortal to a second-level warrior of 14 hit points, and not led into.)
  it('leads at the buck rat for the aim, and then back up toward the one owed word of it', async () => {
    const s = await nest(3);
    const before = glance(s), gold = before.acts.find(a => a.continues);
    expect(gold?.command).toBe('attack(region__s1_u_buck)');
    expect(before.acts.filter(a => a.why === 'toward')).toEqual([]);
    await s.perform('attack(region__s1_u_buck)');
    expect(glance(s).acts.find(a => a.continues)?.exit).toBe('exit:region__s1_u_warren');
  }, 120000);
  // At the first it fells him one fight in seven (60 of 402, read for its share: ReckonSample, OR-6803): a fight that
  // could end the one who plays, said so and never led into (OR-2091), the attack there to choose. On the old
  // stream's six fights it had read as one that could not, and was led; this story was told at the first level then.
  it('tells a lone warrior of the first level the buck rat could end him, and leads him nowhere into it', async () => {
    const s = await nest(1), buck = ScreenModel.build(s.campaign).people.find(p => p.id === 'region__s1_u_buck');
    expect(buck?.reckoning?.mortal).toBe(true);
    expect(glance(s).acts.map(a => a.command)).not.toContain('attack(region__s1_u_buck)');
    expect(PlayerView.choices(s.campaign).some(c => c.choice.id === 'attack(region__s1_u_buck)')).toBe(true);
  }, 120000);
});
