import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';
import type { CreatureStore } from '../../src/creature-store';
import { QuestionAsked } from '../../src/frame/question-asked';
import { ScreenModel } from '../../src/ui/screen-model';
import { Played } from '../support/played';
import { BannerClaims } from '../support/banner-claims';

// The care to be had where the company stands, one reading for the banner, the gold and the talk's rows (OR-10190;
// the impatient presser's first run, impatient-presser-v3-1, P72-P75, and the careful reader's fifth, P121): at the
// shrine, Wenna down and her binding failed, the banner said "no way to a bed or a healer is known from here" while
// the priestess there sold a pallet and a dressing, two pages deep under Something else… › Trade. Her talk was led for
// her pallet (weary), and the gold's reading of the care knew only a talk led for a dressing.
const shrine = `
  Place shrine "the shrine" is room.
  Person ruth "Ruth Coll" at shrine {
    Role "priestess". Ancestry human. Peaceable. Pronouns she. Offers healing "a dressing, and a prayer said over it" for 2 coin.
    Offers lodging "a pallet by the fire" for 1 coin.
  }
  Place far "the far end of the path" is room outdoors.
  Passage on_path "the path on" is path between shrine and far taking 10 minutes.
  Company party "You" of 2 at shrine.
  Initially Set quantity(party, gold) to 10.
  Initially Set quantity(party, rations) to 4.
  Initially Assert weary(party).
  Objective onward when not been(party, far) toward far "Go on to the far end of the path.".`;
const party = [{ name: 'Tam', raceId: 'human' as const, classId: 'warrior' as const },
  { name: 'Wenna', raceId: 'human' as const, classId: 'warrior' as const }];
const down = async (world = shrine, seed = 'shock0'): Promise<Tiny> => {
  const t = await Tiny.start(world, { party, horizon: ['care', 'needs', 'services', 'belongings'], seed });
  const store = (t.campaign as unknown as { creatures: CreatureStore }).creatures;
  const lease = store.acquire([...t.campaign.readout.partyIds]);
  try { lease.creatures[1]!.state.hp = 0; lease.creatures[0]!.state.hp = 3; lease.commit(lease.creatures); }
  finally { lease.release(); }
  t.campaign.refreshProjection();
  t.follow('onward');
  // Her wounds' binding tried, and failed: a bed or a healer, now.
  t.campaign.forced = 'fail';
  await t.play(t.gold[0]!.label);
  t.campaign.forced = undefined;
  return t.look();
};

// The shrine with a pallet and no dressing, the company not weary; within a town, or by the wayside as it was.
const pallet = shrine.replace(/Offers healing [^\n]*/, '').replace(/Initially Assert weary.*/, '');
const town = pallet.replace('room', 'room within holm')
  .replace('Place shrine', 'Place holm "Holm" is settlement. Place shrine');
const wenna = (t: Tiny) => t.campaign.readout.creatures.find(c => c.name === 'Wenna')!.state;
describe('the care to be had here', () => {
  it('is a host\'s bed as well as a dressing, by the wayside or in a town, and whoever is down comes round in it '
    + '(OR-8846, DR-366)', async () => {
    for (const [world, seed] of [[pallet, 'shock0'], [town, 'shock0'], [pallet, 'shock1'], [pallet, 'shock2'],
      [pallet, 'shock3']] as const) {
      const t = await down(world, seed);
      expect(t.gold.map(a => [a.label, a.command])).toEqual([['Take a pallet by the fire · 1 coin',
        expect.stringMatching(/^take_lodging\(/)]]);
      expect(t.glance.continuance?.said).toBe('Wenna is down, and Ruth Coll here can tend them.');
      expect(BannerClaims.breaches(t.campaign, t.glance)).toEqual([]);
      await t.perform(t.campaign.offered().find(o => o.schema === 'take_lodging')!.id);
      expect(wenna(t).hp).toBeGreaterThan(0);
      expect(wenna(t).conditions.map(c => c.id)).not.toContain('slain');
    }
  });
  it('is not a camp with nobody to tend them: they may die of it', async () => {
    const fates = new Set<boolean>();
    for (const seed of ['shock0', 'shock1', 'shock2', 'shock3', 'shock4', 'shock5']) {
      const t = await down(pallet.replace('room', 'room outdoors'), seed);
      await t.perform(t.campaign.offered().find(o => o.schema === 'camp')!.id);
      fates.add(wenna(t).conditions.some(c => c.id === 'slain'));
      // Both have been seen: the seeds left would say no more.
      if (fates.size === 2) { break; }
    }
    expect([...fates].sort()).toEqual([false, true]);
  });
  it('is led to and said as here, never "no way to a bed or a healer", where the priestess here gives it', async () => {
    const t = await down();
    // Led for her dressing, and never said to be for a bed (OR-11311).
    expect(t.gold.map(a => a.label)).toEqual(['Ask Ruth Coll for a dressing, and a prayer said over it, 2 coin']);
    expect(t.gold[0]!.command).toMatch(/^take_healing\(/);
    expect(t.glance.continuance).toMatchObject({ kind: 'gilded', said: 'Wenna is down, and Ruth Coll here can tend them.' });
    expect(BannerClaims.breaches(t.campaign, t.glance)).toEqual([]);
  });
  // s0's warrior down and not a coin among them, the shrine's work for a bed the first row there: the page said no bed
  // was known, and the gold went from the shrine to the landing and back for seventy presses.
  it('is a bed worked for, by a company with no coin', async () => {
    const t = await down(pallet.replace('gold) to 10', 'gold) to 0'));
    expect(t.gold.map(a => a.label)).toEqual([expect.stringMatching(/Ruth Coll/)]);
    expect(t.gold[0]!.for ?? t.gold[0]!.command).toMatch(/^work_keep\(/);
    expect(t.glance.continuance?.said).toBe('Wenna is down, and Ruth Coll here can tend them.');
    await t.perform(t.campaign.offered().find(o => o.schema === 'work_keep')!.id);
    t.look();
    expect(t.gold[0]!.for ?? t.gold[0]!.command).toMatch(/^take_lodging_guest\(/);
  });
  it('is a row of its own on her first page, not inside Trade', async () => {
    const t = await down();
    const ruth = t.screen.people.find(p => /Ruth/.test(p.name))!.id;
    await Played.perform(t.session, `focus:talk:${ruth}`);
    const rows = QuestionAsked.drawn(t.session, { screen: ScreenModel.build(t.campaign), leaf: t.leaf }).question.talk!
      .rows.map(r => r.label);
    expect(rows[0]).toMatch(/^Ask for a dressing, and a prayer said over it/);
  });
  it('catches a banner that says none where the world has one here', async () => {
    const t = await down();
    const lying = { ...t.glance, continuance: { kind: 'frontier' as const, need: true as const,
      said: 'Wenna is down, and no way to a bed or a healer is known from here.' } };
    expect(BannerClaims.breaches(t.campaign, lying)).toEqual([
      'said no bed or healer is known, where Ruth Coll here gives a dressing, and a prayer said over it',
      'said no bed or healer is known, where Ruth Coll here gives a pallet by the fire']);
  });
});
