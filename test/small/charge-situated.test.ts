import { describe, expect, it } from 'bun:test';
import { Charge } from '../../src/presentation/charge';
import type { Screen } from '../../src/presentation/screen-types';

// The company's charge at the opening is its origin's and the world's situation it comes into (first-hour-beats,
// 0–30 s): the weir life's, its aunt's weir and the sea-gate that will drown it. With the weir's own errand held as the
// first aim (OR-247), the sea-gate's aim stood second, the charge was read off the first aim alone and taken for none,
// and the first page led with the tinker's daughter and the notice, the sea-gate in none of the four (OR-261). The
// situation is the first of the aims that is the world's own, wherever it stands.
// Whose each is by what installed it (InstalledBy), its id's front not read (OR-9547): each here is named n1, n2…, and
// said to be installed by the one before its name.
const charge = (aims: string[], observed = ['origin arrival'], place = 'region green') => {
  const ids = new Map<string, string>();
  const of = (said: string) => {
    const [installation, name] = said.split(' ') as [string, string];
    const id = ['arrival', 'meeting'].includes(name) ? `origin__${name}` : `n${ids.size}`;
    ids.set(id, installation);
    return { id, text: name, installation };
  };
  const objectives = aims.map(of), observations = observed.map(of), entities = [of(place)];
  const campaign = { module: { objectives, observations, entities }, history: [] };
  const screen = { aims: objectives, observed: observations, place: entities[0] };
  const at = Charge.at(campaign as unknown as Parameters<typeof Charge.at>[0], screen as unknown as Screen);
  return at && [...ids].filter(([id]) => at.line(id)).map(([, whose]) => whose);
};
describe('the charge at the opening', () => {
  it('is the origin\'s and the first situation\'s among the aims, after the origin\'s own errand too', () => {
    expect(charge(['origin weir_lift', 'gate gate_aim'], ['origin arrival', 'gate bell', 'region pump'])).toEqual(['origin', 'gate']);
    expect(charge(['drove held_rhyne'], ['origin arrival', 'drove stick'])).toEqual(['origin', 'drove']);
  });
  it('is none where there is no situation, no origin, or the opening is a meeting on the road', () => {
    expect(charge(['origin home', 'region job'])).toBeUndefined();
    expect(charge(['gate gate_aim'], [])).toBeUndefined();
    expect(charge(['gate gate_aim'], ['origin meeting', 'origin arrival'])).toBeUndefined();
  });
  // A stock opening's first room holds no line of the origin's: its own lines are the charge, told whole (the
  // oubliette's dark: the gear taken and Wenna's threat had been held for a look under the three sentences the dark
  // and "you can hear Wenna" filled; careful-reader-v3-2, OR-10040). Not where the place is the installation's own
  // (a campaign of one module).
  it('is the stock opening\'s own where the life begins in it, its lines telling the place', () => {
    const dark = ['oubliette pit_dark_1', 'oubliette pit_dark_5'];
    expect(charge(['oubliette o_dark'], dark, 'region oubliette_pit')).toEqual(['oubliette', 'oubliette']);
    expect(charge(['oubliette o_dark'], dark, 'oubliette pit')).toBeUndefined();
    expect(charge(['oubliette o_dark'], [], 'region oubliette_pit')).toBeUndefined();
  });
  // Its acts are known by what declared them, though a row says no more of one than its name (the match struck in the
  // dark, whose command binds nobody: the oubliette's gold had been lost with it).
  it('leads with an act its situation declares, whatever the row binds', () => {
    const at = { campaign: { history: [], module: { observations: [], entities: [{ id: 'pit', installation: 'region' }],
      objectives: [{ id: 'dark', installation: 'gate' }], actions: [
        { id: 'strike', identity: { installation: 'gate', declaration: 'strike' } }, { id: 'search' }] } },
    screen: { aims: [{ id: 'dark' }], place: { id: 'pit' }, observed: [{ id: 'cold' }] }, arrival: 'opening' };
    (at.campaign.module.observations as object[]).push({ id: 'cold', installation: 'gate' });
    const rows = ['search', 'strike'].map(does => ({ choice: `company/0:${does}`, command: does, does, whys: [] }));
    const led = Charge.acts(rows as unknown as Parameters<typeof Charge.acts>[0],
      at as unknown as Parameters<typeof Charge.acts>[1]);
    expect(led.map(c => c.does)).toEqual(['strike']);
  });
});
