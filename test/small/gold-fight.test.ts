import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';

// Each probe on the kernel and the packages it reads (OR-407).
const start: typeof Tiny.start = (kyr, options = {}) => Tiny.start(kyr, { horizon: ['belongings'], ...options });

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
  // A warrior of fourteen Constitution (srd-b-1224): under the SRD's hit die and modifier the one drawn had ten hit
  // points, the rats (Orsino's, a bite of 1d3 where the SRD's is 1d3-4) were reckoned able to kill her, and the gold
  // went back to the cellar.
  it('is on the fight in front of the company, not the way back to the place the aim names', async () => {
    const t = await start(store, { party: [{ name: 'Ama', raceId: 'human', classId: 'warrior',
      rolled: { strength: 15, dexterity: 13, constitution: 14, intelligence: 10, wisdom: 12, charisma: 8 } }] });
    t.follow('clear');
    await t.perform('light_item(t__party_1__torch)');
    await t.play('To the rat-runs');
    expect(t.where()).toBe('t__runs');
    const gold = t.glance.acts.filter(a => a.continues);
    expect(gold.map(a => a.label)).toEqual([expect.stringMatching(/^Attack/)]);
    expect(gold[0]!.aspects).toContain('danger');
    expect(t.glance.acts.find(a => /cellar/.test(a.label))?.continues).toBeUndefined();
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
