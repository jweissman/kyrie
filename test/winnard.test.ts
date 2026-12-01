import { describe, expect, it } from 'bun:test';
import { Journey } from '../src/session/journey';
import { KyrLint } from '../src/cli/kyr-lint';
import steps from './fixtures/winnard/journey.json';

const campaign = 'data/campaigns/winnard.campaign.json';

// Wait, an hour at a time, until the clock reaches a watch (ten minutes each).
async function until(j: Journey, watch: number) {
  for (let i = 0; i < 400 && j.watch() < watch; i++) {
    try { await j.play('^Wait an hour'); } catch { try { await j.play('^Wait a while'); } catch { return; } }
  }
}

describe("The Fair on Old Winnard", () => {
  it('lints clean', async () => {
    expect((await KyrLint.campaign(campaign)).filter(f => f.level === 'error')).toEqual([]);
  }, 60000);

  it('is walked out onto the hill', async () => {
    const j = await Journey.start(campaign, "winnard");
    await j.play(...steps.arrive);
    expect(j.at('party')).toBe("winnard__fairway");
  }, 60000);

  it('the long way round: three levers, the hill answers (The Long Note)', async () => {
    const j = await Journey.start(campaign, "winnard");
    await j.play(...steps.arrive, ...steps.nan, ...steps.thorne_nan, ...steps.home, ...steps.evey, ...steps.merrin,
      ...steps.route);
    expect(j.holds('pitchShut', 'party')).toBe(true);
    expect(j.holds('trayHome', 'party')).toBe(true);
    expect(j.holds('noteGiven', 'party')).toBe(true);
    expect(j.holds('quietMade', 'party')).toBe(true);
    expect(j.holds('routeSeaward', 'party')).toBe(true);
    await until(j, 400);
    expect(j.measure('brood')).toBe(4);
    expect(j.holds('reached', 'long_note')).toBe(true);
  }, 120000);

  it('left alone, the night is Nan\'s again (What Nan Remembered)', async () => {
    const j = await Journey.start(campaign, "winnard");
    await j.play(...steps.arrive);
    await until(j, 400);
    expect(j.measure('brood')).toBe(0);
    expect(j.holds('reached', 'nans_night')).toBe(true);
  }, 120000);

  it('Bywad buys the tray at noon on the second day, and is given the Brow for it', async () => {
    const j = await Journey.start(campaign, "winnard");
    await j.play(...steps.arrive, "^To the showfolk's tents", "^Ask Bywad why he wants the pearls");
    await until(j, 170);
    expect(j.holds('bywadBought', 'party')).toBe(true);
    await j.play("^Offer Bywad a place on the Brow");
    expect(j.holds('bywadSeat', 'party')).toBe(true);
    expect(j.holds('pitchShut', 'party')).toBe(false);
    await j.play("^To the Fairway", "^Into the underside", "^Set the tray of pearls");
    expect(j.holds('trayHome', 'party')).toBe(true);
  }, 120000);

  it('a failed theft loses the tray with the man who has it', async () => {
    const j = await Journey.start(campaign, "winnard");
    await j.play(...steps.arrive, "^To the showfolk's tents");
    await until(j, 170);
    j.roll('fail');
    await j.play("^Lift the tray of pearls");
    expect(j.holds('trayLost', 'party')).toBe(true);
    expect(j.holds('bywadSold', 'party')).toBe(false);
  }, 120000);

  it('Wink shows what is in a pearl, and the hole under the tripe stall', async () => {
    const j = await Journey.start(campaign, "winnard");
    await j.play(...steps.arrive,
      "^To the showfolk's tents", "^Ask Wink how the pearl-race works", "^Ask Wink to show you the one");
    expect(j.holds('knows', 'party', 'light_known')).toBe(true);
    expect(j.holds('knows', 'party', 'pearls_known')).toBe(true);
  }, 120000);

  it('the Brass can be stilled by Folle, or by a gang of children with sedge', async () => {
    const a = await Journey.start(campaign, "winnard");
    await a.play(...steps.arrive, "^Ask Nan what she meant", "^To the bandstand");
    a.roll('pass');
    await a.play("^Ask Folle to hold");
    expect(a.holds('quietMade', 'party')).toBe(true);
    const b = await Journey.start(campaign, "winnard");
    await b.play(...steps.arrive, "^Ask Nan what she meant", "^To the showfolk's tents", "^Ask Wink's gang");
    expect(b.holds('quietMade', 'party')).toBe(true);
    expect(b.holds('folleCross', 'party')).toBe(true);
  }, 120000);

  it('the lamps can be turned in the night, and badly turned costs Thorne', async () => {
    const a = await Journey.start(campaign, "winnard");
    await a.play(...steps.arrive, "^Ask Nan what she meant");
    a.roll('pass');
    await a.play("^Re-hang the Fairway's lanterns");
    expect(a.holds('lampsHung', 'party')).toBe(true);
    const b = await Journey.start(campaign, "winnard");
    await b.play(...steps.arrive, "^Ask Nan what she meant");
    b.roll('fail');
    await b.play("^Re-hang the Fairway's lanterns");
    expect(b.holds('thorneCross', 'party')).toBe(true);
    expect(b.holds('lampsHung', 'party')).toBe(false);
  }, 120000);

  it('and the company that takes the bride\'s lamp to the water has its own ending (The Lamp at the Water)',
    async () => {
      const j = await Journey.start(campaign, "winnard");
      await j.play(...steps.arrive, ...steps.nan, ...steps.thorne_nan, ...steps.home, ...steps.evey, ...steps.merrin,
        ...steps.route);
      await j.play("^To the Fairway", "^To the bandstand", "^To the Hilltop", "^To the Brow");
      await until(j, 367);
      await j.play("^Take Merrin's lamp");
      expect(j.holds('lampCarried', 'party')).toBe(true);
      await until(j, 400);
      expect(j.holds('reached', 'lamp_at_water')).toBe(true);
    }, 120000);

  it('two levers out of three is most of them: pearls home and the Brass in sedge, lamps landward', async () => {
    const j = await Journey.start(campaign, "winnard");
    await j.play(...steps.arrive, ...steps.nan, ...steps.thorne_nan, ...steps.home, "^Out to the Fairway",
      "^To the showfolk's tents", "^Ask Wink's gang");
    await until(j, 400);
    expect(j.measure('brood')).toBe(2);
    expect(j.holds('procession', 'party')).toBe(true);
    expect(j.holds('reached', 'most_of_them')).toBe(true);
  }, 120000);
});

describe('The Fair on Old Winnard mended at integration', () => {
  // As a placed world plays it, a chapter: reaching an ending lets the world go on. The hill goes down with the ebb,
  // the causeway is drowned, and a company left on the shell is taken off by Teasel's boat to the hard, where the hill
  // is seen gone (it had stood on a hill the endings said was under the sea, with no way off).
  it('takes a company left on the hill off by boat when it goes down, and the hill is gone from the hard', async () => {
    const j = await Journey.start('test/fixtures/winnard/chapter.campaign.json', 'winnard');
    await j.play(...steps.arrive);
    await until(j, 400);
    expect(j.holds('reached', 'nans_night')).toBe(true);
    expect(j.at('party')).toBe('winnard__hard');
    expect(j.matches('To the stake causeway')).toEqual([]);
  }, 120000);
  // Talk whose words were all it did teaches what it tells; the stroll teaches the Walk's custom.
  it('teaches what its talk tells: the Long Pole, the race, the Walk home, the buyer and the boatman', async () => {
    const j = await Journey.start(campaign, 'winnard');
    await j.play(...steps.arrive, '^Stroll the Fairway');
    expect(j.holds('knows', 'party', 'walk_home')).toBe(true);
    await j.play('^To the showfolk', '^Ask Wink how the pearl-race works');
    expect(j.holds('knows', 'party', 'race_known')).toBe(true);
  }, 120000);
});
