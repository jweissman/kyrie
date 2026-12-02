import { describe, expect, it } from 'bun:test';
import { PlayTool } from '../../../src/cli/play-tool';
import { Runner, type Said } from '../../../src/cli/runner';
import { ScreenModel } from '../../../src/ui/screen-model';
import { RunnerFind } from '../../support/runner-find';
import { Glanced } from '../../support/glanced';
import { MenuTree } from '../../../src/frame/menu-tree';
import { EngagedRows } from '../../support/engaged-rows';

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
  // OR-6160 (the owner's play, 1 December: a soft-lock at the table): the four had been "the cards on the window
  // table", the way to the landing and the character, none of the hand's moves among them, and the Spectrum's table
  // drew those rows and nothing they opened. Sat down to, the hand's moves are the four, by their commands, for every
  // client; no row of the question does nothing; the way out is a deliberate page further, and walks out on the hand
  // to where it says.
  it('is played from the four, every row doing something, and left where the way out says (OR-6160)', async () => {
    const { journey } = await PlayTool.start(PlayTool.parse(['--world', 's0', '--as', 'human/thief/Wenna']));
    const r = new Runner(journey.session), c = journey.session.campaign;
    let s = await RunnerFind.act(r, r.said(), /^To Finnan's house/);
    s = await RunnerFind.act(r, s, /^Sit down across from Morwen Ashlock/);
    expect(s.offer.primary.map(o => o.label).filter(l => /^(Play the trick|Watch her hands|Cheat back|Lay your cards)/
      .test(l))).toHaveLength(4);
    const frame = Glanced.of(journey.session).frame(), first = MenuTree.question(frame, journey.session.focus).place!;
    expect(first.rows.slice(0, 4).every(x => /_cards_(straight|watch|cheat|lay)\(/.test(x.command ?? ''))).toBe(true);
    expect(EngagedRows.idle(frame)).toEqual([]);
    const later = MenuTree.question(frame, { kind: 'place', page: 1 }).place!;
    expect(later.rows.map(x => x.label)).toContain('To the landing at Oakhythe');
    s = await RunnerFind.act(r, s, /^To the landing at Oakhythe/);
    expect(ScreenModel.build(c).engaged).toBeUndefined();
    expect(ScreenModel.build(c).place.id).toBe('region__s1_green');
  }, 120000);
});
