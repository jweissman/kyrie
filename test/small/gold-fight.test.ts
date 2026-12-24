import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';

// Each probe on the kernel and the packages it reads (OR-407).
const start: typeof Tiny.start = (kyr, options = {}) => Tiny.start(kyr, { horizon: ['conflict', 'belongings'], ...options });

// Where the aim waits on a fight, the fight is its next step, led red for its danger and gold for the aim; the way
// back to the place the aim's words name is not (M21's playability list, PL-11). In the corn-store's rat-runs the
// rats the job is to clear stood in front of the company, and the gold was on the hole back to the cellar it had just
// searched by torchlight: the job waits on the rats (`Rule … when not able(rats)`), and a fight's end was not reckoned
// as anything an act brings about. The corn-store job in miniature (data/generation/town/undertown.kyrt).
const store = `
  Place town "Millholm" is settlement.
  Place cellar "the corn-store cellar" is room within town at 0, 0 underground 1 down.
  Place runs "the rat-runs" is room within town at 1, 0 underground 1 down.
  Passage hole "a hole gnawed through the cellar wall" is path between cellar and runs.
  Company party "You" of 1 at cellar.
  Relation given(entity). Relation done(entity).
  Entity job: fact "Clear the rats out of the corn-store cellar.".
  Initially Assert given(job). Initially Assert unlit(cellar). Initially Assert unlit(runs).
  Person rats "the rats under the corn-store" at runs {
    Role "rats, fat and bold". Species rat. Numbers 3. Level 1. Lair runs.
  }
  Rule cleared when not able(rats) and not done(job) { Assert done(job). }
  Objective clear when given(job) and not done(job) toward cellar "Clear the rats out of {cellar}, and find where they get in.".
  Goal false.`;

describe('gold where the aim waits on a fight', () => {
  it('is on the fight in front of the company, not the way back to the place the aim names', async () => {
    const t = await start(store);
    t.follow('clear');
    await t.perform('light_item(t__party_1__torch)');
    await t.play('To the rat-runs');
    expect(t.where()).toBe('t__runs');
    const gold = t.glance.acts.filter(a => a.continues);
    expect(gold.map(a => a.label)).toEqual([expect.stringMatching(/^Attack/)]);
    expect(gold[0]!.aspects).toContain('danger');
    expect(t.glance.acts.find(a => /cellar/.test(a.label))?.continues).toBeUndefined();
  });
  // Too strong for the company, the fight is waited for: what stands is said of them where they stand, and no gold
  // goes out of the room for it nor back in (OR-11052: on s1 a player following it had gone between the hall and the
  // doors 150 times).
  it('is on no way out of the room nor back into it, where the fight is beyond the company', async () => {
    const t = await start(store.replace('Species rat. Numbers 3. Level 1.', 'Species wolf. Numbers 3. Level 3.')
      .replaceAll('Initially Assert unlit', '// ').replace('toward cellar', 'toward runs'));
    t.follow('clear');
    await t.perform('go(t__hole,t__runs)');
    const waits = 'the rats under the corn-store';
    expect([t.gold, t.glance.need]).toEqual([[], [`Your aim waits: The rats${waits.slice(8)} here are beyond the company `
      + 'as it is; more hands, or more seasoning, first.']]);
    await t.perform('go(t__hole,t__cellar)');
    expect([t.gold, t.glance.need]).toEqual([[], [`Your aim waits: The rat-runs: ${waits} are beyond it, and beyond the `
      + 'company as it is; more hands, or more seasoning, first.']]);
  });
  // In the dark the way on is not seen, and not led with: the light first, then the way, gold (PL-10).
  it('leads with no unseen way in the dark, and with the way on once there is light', async () => {
    const t = await start(store);
    t.follow('clear');
    expect(t.screen.dark).toBe(true);
    expect(t.glance.acts.some(a => /rat-runs/.test(a.label))).toBe(false);
    await t.perform('light_item(t__party_1__torch)');
    expect(t.look().gold.map(a => a.label)).toEqual([expect.stringMatching(/rat-runs/)]);
  });
});
