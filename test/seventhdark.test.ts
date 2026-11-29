import { describe, expect, it } from 'bun:test';
import { Journey } from '../src/session/journey';
import { KyrLint } from '../src/cli/kyr-lint';
import steps from './fixtures/seventhdark/journey.json';

// The Seventh Dark, played by the labels a player sees: a day of talk in Selve, a Dimming at nine, a meadow that
// opens at midnight, and the ways the dark can be kept or broken.
describe("The Seventh Dark", () => {
  const campaign = 'data/campaigns/seventhdark.campaign.json';
  const start = async () => Journey.start(campaign, "seventhdark");
  const sd = (id: string) => 'seventhdark__' + id;
  const reached = (j: Journey, ending: string) => j.holds('reached', sd(ending));
  const morning = [...steps.arrive, ...steps.cressida, ...steps.nan, ...steps.notler, ...steps.ilsabet, ...steps.promise];

  it('lints clean', async () => {
    expect((await KyrLint.campaign(campaign)).filter(f => f.level === 'error')).toEqual([]);
  }, 60000);

  it('is played from the road into the Row', async () => {
    const j = await start();
    await j.play(...steps.arrive);
    expect(j.at('party')).toBe(sd('row'));
  }, 60000);

  it('puts the village out at nine and shows the four lights that remain', async () => {
    const j = await start();
    await j.play(...steps.arrive, '=day 1 21:10');
    expect(j.page).toContain('Selve is dark');
    expect(j.holds('knows', 'party', sd('lights_known'))).toBe(true);
  }, 60000);

  it('scatters the moths if the lights are left burning when the lilies open', async () => {
    const j = await start();
    await j.play(...steps.arrive, '=day 2 01:00');
    expect(reached(j, 'scattering')).toBe(true);
  }, 60000);

  it('cuts the meadow if the herald is not met, though every light is out', async () => {
    const j = await start();
    await j.play(...steps.arrive, ...steps.cressida, ...steps.mother, ...steps.dim, ...steps.cart, '=day 2 01:00');
    expect(reached(j, 'stubble')).toBe(true);
  }, 120000);

  it('keeps the dark and the meadow when Mattock takes the cutters for a walk', async () => {
    const j = await start();
    await j.play(...steps.arrive, ...steps.cressida, ...steps.mother, ...steps.dim, ...steps.cart,
      '=day 1 23:10', '>' + sd('stile'));
    expect(j.offers('Ask Mattock to take the cutters')).toBe(true);
    await j.play('Ask Mattock to take the cutters', ...steps.lead, '>' + sd('rise'), '=day 2 03:10');
    expect(j.holds('cuttersLost', 'party')).toBe(true);
    await j.play('=day 2 06:10');
    expect(reached(j, 'column')).toBe(true);
  }, 120000);

  it('will not drown the lamps for a stranger Cressida has not been sat beside', async () => {
    const j = await start();
    await j.play(...steps.arrive, '>' + sd('yard'));
    expect(j.offers('Carry the lamps')).toBe(false);
    expect(j.offers('Send the wagon')).toBe(false);
  }, 60000);

  it('lights nothing, drowns the lamps, and tells Ilsabet what they look like: the best night', async () => {
    const j = await start();
    await j.play(...morning, ...steps.mother, ...steps.dim, ...steps.drown, ...steps.lead, '>' + sd('rise'), '=day 2 03:10');
    expect(j.holds('described', 'party')).toBe(false);
    await j.play('>' + sd('shore'));
    expect(j.offers('Tell Ilsabet what the drowned')).toBe(true);
    await j.play('Tell Ilsabet what the drowned', '=day 2 05:00', '>' + sd('rise'), 'Kneel in the line', '=day 2 06:10');
    expect(reached(j, 'drowned_gleaned')).toBe(true);
    expect(j.page).toContain('From the beginning');
  }, 120000);

  it('feels a bud warm in the dark, and describes the open meadow to Mattock', async () => {
    const j = await start();
    await j.play(...morning, ...steps.mother, ...steps.dim, ...steps.drown, '=day 1 23:10', '>' + sd('stile'), ...steps.lead, "Lay your hand where Nan");
    expect(j.holds('knows', 'party', sd('cutters_known'))).toBe(true);
    expect(j.holds('knows', 'party', sd('warm_known'))).toBe(true);
    await j.play('=day 2 00:10', '>' + sd('stile'), 'Tell Mattock what the meadow looks like');
    expect(j.holds('mattockHeard', 'party')).toBe(true);
  }, 120000);

  it('has the Ditch hurt a company that crosses the dark unled', async () => {
    const j = await start();
    await j.play(...steps.arrive, ...steps.dim.slice(0, 1), '>' + sd('stones'));
    expect(j.offers('To the Rise')).toBe(true);
    expect(j.offers('risk the drainage ditch')).toBe(true);
  }, 60000);

  it('keeps the quiet meadow for a company that never reaches the Rise', async () => {
    const j = await start();
    await j.play(...morning, ...steps.mother, ...steps.dim, ...steps.cart, '=day 2 06:10');
    expect(reached(j, 'quiet_meadow')).toBe(true);
  }, 120000);
});
