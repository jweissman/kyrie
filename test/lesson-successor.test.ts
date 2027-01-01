import { describe, expect, it } from 'bun:test';
import { Earned } from 'kyr-lang';
import { WorldAssembler } from '../src/world/world-assembler';
import { PlaySession } from '../src/session/play-session';
import { NodeBundleSource } from '../src/campaign/node-bundle-source';
import { Journey } from '../src/session/journey';
import { Runner, type Said } from '../src/cli/runner';
import { SeenThrough } from '../src/presentation/seen-through';
import type { Campaign } from '../src/campaign/campaign';
import { TalkWay } from './support/talk-way';
import { Called } from './support/called';

// An aim's successor may be a new verb within reach (BX-01's progression gap; OR-60): an aim seen through, with a
// lesson earned and its fee in the purse, what pulls next is the mentor who would teach it now, and the way to them.
// In a1, the boundary stones followed and seen through (300 experience), the purse holding a lesson's fee: Ebba at
// the drill-yard.
class Stones {
  static campaign?: Campaign;
  static async walk(purse: number): Promise<Said> {
    // The quarrel drawn from a library that holds it (OR-10361: a1's town draws the fever now).
    const w = await WorldAssembler.assemble('a1', NodeBundleSource.shared, { library: 'test/fixtures/quarrel/library.json',
      origin: 'wanderer', party: [{ name: 'Wenna', raceId: 'human', classId: 'warrior' }] });
    const journey = Journey.of(await PlaySession.start(w.path, 'a1', w.source));
    Earned.grant(journey.session.campaign);
    journey.coin(purse);
    Stones.campaign = journey.session.campaign;
    const r = new Runner(journey.session);
    let s = await r.ask(JSON.stringify({ follow: 'quarrel__stones' })) as Said;
    // The drill-yard looked into first, and Ebba seen there: the gold leads only to someone the company knows where to
    // find (OR-881), and a mentor never met is not one.
    for (const words of [/^To the landing at/, /^To the home fields/, /^To the drill-yard/,
      /^To the taproom of the Lucky Phoenix/,
      /^Out to the back garden/, /^Search here/, /^To {merchant}'s salt-house/,
      /^Tell {merchant} about the old holes/]) {
      const label = Called.town(journey).like(words);
      const o = [...s.offer.primary, ...s.offer.rest].find(TalkWay.called(label));
      if (!o) { throw new Error(`not offered: ${label} (${[...s.offer.primary, ...s.offer.rest].map(x => x.label).join(' | ')})`); }
      s = await r.ask(JSON.stringify({ act: o.id })) as Said;
    }
    return s;
  }
}
describe('an aim seen through, a lesson earned', () => {
  it('leads to the mentor who would teach it now, where the fee can be paid', async () => {
    const s = await Stones.walk(30);
    // Seen through as the world keeps it, and the Book's news and the Log say it: no longer in the flow (the owner, 29
    // November: engine updates leave the narrative).
    expect(SeenThrough.of(Stones.campaign!).join(' ')).toMatch(/The boundary stones — /);
    expect(s.next).toMatchObject({ text: Called.town({ campaign: Stones.campaign! }).say('{drill_master} would teach you now, at the drill-yard behind the Lucky Phoenix.'),
      act: 'travel:region__s1_drill' });
    // Without the fee, the next is the town's own business, as before.
    expect((await Stones.walk(5)).next?.text).not.toMatch(/would teach you/);
  }, 240000);
});
