import { describe, expect, it } from 'bun:test';
import { PlayTool } from '../../../src/cli/play-tool';
import { Runner, type Said } from '../../../src/cli/runner';
import { ScreenModel } from '../../../src/ui/screen-model';
import { RunnerFind } from '../../support/runner-find';

// Feature pins: see test/features/choice/consequence.pin.test.ts. Pleasure › Fog in the first town (the arcana's first
// proof: "one table at the first town's inn"; register OR-2582; doc/design/arcana-2026-11-29.md). In the reference
// game (s0), the first town has no inn: whoever comes out of the woods comes first to Trader 2's house, to the fire,
// and Morwen Ashlock deals there (ReferenceSettlement.table). Sat down to, the hand is the whole frame, the engine
// saying the table as it stands for every client to draw. A whole world: CI's suite, away from the push lane.
const rows = (s: Said) => [...s.offer.primary, ...s.offer.rest].flatMap(o => [o, ...o.opens ?? []]).map(o => o.label);
describe('Pleasure › Fog in the first town', () => {
  it('is dealt at the fire in the house where the woods\' finds are sold, through the four', async () => {
    const { journey } = await PlayTool.start(PlayTool.parse(['--world', 's0', '--as', 'human/thief/Wenna']));
    const r = new Runner(journey.session), c = journey.session.campaign;
    let s = await RunnerFind.act(r, r.said(), /^To Finnan's house/);
    expect(rows(s).some(l => /^Sit down across from Morwen Ashlock/.test(l))).toBe(true);
    // The reading is offered once a hand has been sat out: the first visit offers the hand alone.
    expect(rows(s).some(l => /^Ask Morwen Ashlock to read the old cards/.test(l))).toBe(false);
    s = await RunnerFind.act(r, s, /^Sit down across from Morwen Ashlock/);
    expect(ScreenModel.build(c).engaged?.table).toEqual({ mine: 0, hers: 0, theirs: 'magician', carried: [] });
    expect(rows(s).filter(l => /^(Play the trick|Watch her hands|Cheat back|Lay your cards)/.test(l))).toHaveLength(4);
  }, 120000);
});
