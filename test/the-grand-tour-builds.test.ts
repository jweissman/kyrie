import { describe, expect, it } from 'bun:test';
import { Sennet } from './support/sennet';

// The rest of these tests moved into the adventure's own specs (data/adventures/<id>/specs). Those left here are what
// the spec dialect cannot yet say: a support's own waits, arguments and claims (OR-5873: 2 tests).

// What a calling or a background opens in Sennet that the bard's Tour does not use (its builds, in
// doc/adventures/the-grand-tour/ (archived: docs-compact-2026-12-28)). The larger differences are whole
// routes, played in the-grand-tour-outcomes: a labourer-warrior's Undertow, an acolyte's Found Out, a burglar's Letter.
// These are the smaller doors.
describe('The Grand Tour, by calling and background', () => {
  it('a monk climbs the anchor chain, two hours, and comes up into Cloudgate without a coin to the winch-gang', async () => {
    const g = await Sennet.start(undefined, 'sennet', Sennet.one('monk', 'miner', 'human', 'Ines'));
    const purse = g.gold();
    await g.play('>sennet__ascent_yard', '>sennet__landing_stage');
    expect(g.at('party')).toBe('sennet__landing_stage');
    expect(g.gold()).toBe(purse);
    expect(g.watch).toBeGreaterThanOrEqual(12);
  }, 300000);

  it('a bard cannot climb it: the chain is not a way for one without the skill', async () => {
    const g = await Sennet.start();
    await expect(g.play('>sennet__ascent_yard', '>sennet__landing_stage')).rejects.toThrow();
  }, 300000);

});
