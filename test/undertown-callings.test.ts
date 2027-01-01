import { describe, expect, it } from 'bun:test';
import { Kept } from './support/kept';
import { Called } from './support/called';

// A calling makes a difference in the first town (Mission 19, Priority Three; journey 2): at Lowmouth in a1 a thief
// picks the corn-store padlock without asking anyone, a warrior wrenches its hasp out of the old door, and of the
// dead under the churchyard a cleric says the rite of rest over them, and a mage reads in the chalk ring what the
// raiser's book left out and tells him so; at the quarry a ranger reads in the web what the boy saw. Each is the
// town template's (data/generation/town/undertown.kyrt), so every generated town has them.
// OR-8722, 19 December: the first country's places named in Common, its names re-pinned on purpose (Thornhaven is
// Brookwatch, Lowmouth Riverview).
describe('a calling\'s own way in the first town', () => {
  const start = (calling: string) => Kept.asked(['--world', 'a1', '--as', `human/${calling}/Wat`]);
  const spiders = (calling: string) => Kept.asked(['--world', 'kahitude', '--as',
    `human/${calling}/Wat`]);
  // The notice on the well-post read first: a job is asked after only by one who has heard of it (OR-370).
  const crypt = ['To the landing at Riverview', 'Read the notice on the well-post', 'To the shrine of Nodens', 'Ask {priest} about the noises',
    'To the landing at Riverview', 'To the churchyard', 'Down to the crypt', 'a candle: Light', 'To the ossuary'];
  it('lets a thief pick the corn-store, and a warrior wrench it, unasked', async () => {
    const thief = await start('thief');
    // The corn-store off the market street, its quarter (ways follow topology, OR-8098).
    await thief.step('To the landing at Riverview');
    await thief.step('To the market street');
    expect(await thief.step('pick the corn-store padlock')).toMatch(/hangs open on its hasp/);
    expect(thief.takes('To the old corn-store')).toBe(true);
    const warrior = await start('warrior');
    await warrior.step('To the landing at Riverview');
    await warrior.step('To the market street');
    expect(warrior.offers('pick the corn-store padlock')).toBe(false);
    // Torn out, not opened: the hasp hangs by one bolt, and the store's owner will know (Mission 20).
    const wrenched = await warrior.step('Wrench the padlock');
    expect(wrenched).toMatch(/hasp hangs out of the corn-store door/);
    // Whose store it is has heard it a door away, and says so (OR-12574): nothing more of theirs until it is paid for.
    // Picked, nobody heard.
    const refuses = (j: typeof warrior) => j.campaign.world.related('refusesService').map(r => r.args[0]);
    expect(wrenched).toMatch(/comes to look at the corn-store padlock/);
    expect([refuses(warrior), refuses(thief)]).toEqual([['region__s1_merchant'], []]);
  }, 120000);
  it('lets a cleric lay the dead by the rite, and a mage end it by what the ring says', async () => {
    const cleric = await start('cleric');
    for (const step of crypt) { await cleric.step(Called.town(cleric).say(step)); }
    expect(cleric.offers('Say the rite of rest')).toBe(true);
    expect(cleric.offers('his ring lacks its warding line')).toBe(false);
    const mage = await start('mage');
    for (const step of crypt.slice(0, -1)) { await mage.step(Called.town(mage).say(step)); }
    expect(mage.latest).toMatch(/[Tt]he warding line/);
    await mage.step('To the ossuary');
    expect(mage.offers('Say the rite of rest')).toBe(false);
    expect(await mage.step('his ring lacks its warding line')).toMatch(/out of Riverview before morning/);
  }, 120000);
  // The spiders in kahitude's quarry (a1's has the she-bear since the pit's second cause).
  it('lets a ranger read in the web at the quarry what is laying at the back', async () => {
    const adit = ['To the landing at Brookwatch', 'Read the notice on the well-post', 'Into the Stormy Horn', 'Ask .* about the old quarry',
      'To the landing at Brookwatch', 'To the old quarry pit', '^Down to the quarry adit$', 'a candle: Light'];
    const ranger = await spiders('ranger'), warrior = await spiders('warrior');
    for (const step of adit) { await ranger.step(step); await warrior.step(step); }
    expect(ranger.latest).toMatch(/[Ss]omething big at the back is laying/);
    expect(warrior.latest).not.toMatch(/[Ss]omething big at the back is laying/);
  }, 120000);
  // Prepared at the chandler's, a lone mage can do the jobs a warrior fights through: ratsbane laid in the cellar
  // kills the rats by morning, and an oil firebomb thrown into the web burns the spiders out (Mission 19: alone, a mage
  // was reckoned "deadly" against both).
  it('lets a lone mage do the rats and the spiders by what the chandler sells', async () => {
    const mage = await start('mage'), j = mage;
    for (const step of ['To the landing at Riverview', 'Read the notice on the well-post', 'To {chandler}\'s chandlery', 'Buy › A twist of ratsbane', 'Buy › An oil firebomb',
      'To the landing at Riverview', 'To {merchant}\'s salt-house', 'Ask {merchant} about the rats', 'To the landing at Riverview',
      'To the old corn-store', 'Down to the corn-store cellar', 'a candle: Light', 'Lay ratsbane',
      'Up to the old corn-store', 'Wait until dark', 'Wait an hour', 'Wait an hour', 'Wait an hour']) {
      await j.step(Called.town(j).say(step));
    }
    expect([j.holds('able', 'region__s1_u_rats'), j.holds('region__s1_u_done', 'region__s1_u_rats_job')]).toEqual([false, true]);
    // And the spiders, in a quarry that has them.
    const k = await spiders('mage');
    for (const step of ['To the landing at Brookwatch', 'Read the notice on the well-post', 'To {chandler}\'s chandlery', 'Buy › An oil firebomb',
      'To the landing at Brookwatch', 'Into the Stormy Horn', 'Ask .* about the old quarry', 'To the landing at Brookwatch',
      'To the old quarry pit', '^Down to the quarry adit$', '?a candle: Light', 'Throw an oil firebomb', 'Wait a while']) {
      await k.step(Called.town(k).say(step));
    }
    expect(k.holds('region__s1_u_done', 'region__s1_u_spiders_job')).toBe(true);
  }, 180000);
});
