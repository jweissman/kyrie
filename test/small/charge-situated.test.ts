import { describe, expect, it } from 'bun:test';
import { Charge } from '../../src/presentation/charge';
import type { Screen } from '../../src/presentation/screen-types';

// The company's charge at the opening is its origin's and the world's situation it comes into (first-hour-beats,
// 0–30 s): the weir life's, its aunt's weir and the sea-gate that will drown it. With the weir's own errand held as the
// first aim (OR-247), the sea-gate's aim stood second, the charge was read off the first aim alone and taken for none,
// and the first page led with the tinker's daughter and the notice, the sea-gate in none of the four (OR-261). The
// situation is the first of the aims that is the world's own, wherever it stands.
const screen = (aims: string[], observed = ['origin__arrival'], place?: string) =>
  ({ aims: aims.map(id => ({ id, text: id })), observed: observed.map(id => ({ id, text: id })),
    ...place ? { place: { id: place } } : {} }) as unknown as Screen;
describe('the charge at the opening', () => {
  it('is the origin\'s and the first situation\'s among the aims, after the origin\'s own errand too', () => {
    expect([...Charge.of(screen(['origin__weir_lift', 'gate__gate_aim']))]).toEqual(['origin', 'gate']);
    expect([...Charge.of(screen(['drove__held_rhyne']))]).toEqual(['origin', 'drove']);
  });
  it('is none where there is no situation, no origin, or the opening is a meeting on the road', () => {
    expect([...Charge.of(screen(['origin__home', 'region__s1_job']))]).toEqual([]);
    expect([...Charge.of(screen(['gate__gate_aim'], []))]).toEqual([]);
    expect([...Charge.of(screen(['gate__gate_aim'], ['origin__meeting', 'origin__arrival']))]).toEqual([]);
  });
  // A stock opening's first room holds no line of the origin's: its own lines are the charge, told whole (the
  // oubliette's dark: the gear taken and Wenna's threat had been held for a look under the three sentences the dark
  // and "you can hear Wenna" filled; careful-reader-v3-2, OR-10040). Not where the place is the installation's own
  // (a campaign of one module).
  it('is the stock opening\'s own where the life begins in it, its lines telling the place', () => {
    const dark = ['oubliette__pit_dark_1', 'oubliette__pit_dark_5'];
    expect([...Charge.of(screen(['oubliette__o_dark'], dark, 'region__s1_oubliette_pit'))]).toEqual(['origin', 'oubliette']);
    expect([...Charge.of(screen(['oubliette__o_dark'], dark, 'oubliette__pit'))]).toEqual([]);
    expect([...Charge.of(screen(['oubliette__o_dark'], [], 'region__s1_oubliette_pit'))]).toEqual([]);
  });
});
