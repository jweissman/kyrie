import { describe, expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import { NodeBundleSource } from '../../src/campaign/node-bundle-source';
import { OverlayBundleSource } from '../../src/campaign/overlay-bundle-source';
import { Tiny } from '../support/tiny';
import { PlayTranscript } from '../../src/session/play-transcript';
import type { ActionFeedback } from '../../src/presentation/action-feedback';
import type { CampaignEvent } from '../../src/campaign/campaign';

// Words changed, the game the same (OR-9547): each case rewords a line, a name or an id the engine once read something
// from, and finds what it decides unchanged; or gives something else the words it once went by, and finds it not taken
// for the thing.
describe('reworded, the game the same', () => {
  const event = { action: 'wait', elapsed: 1, changes: [], result: 'success', combat: [] } as CampaignEvent;
  const feedback = (line: string): ActionFeedback => ({ attempt: 'You do as you said', result: '', resources: [],
    time: 'day 1 · 09:00', immediate: [{ text: line }], discoveries: [], observations: [], events: [], available: [],
    unavailable: [] });
  const entry = (line: string, said: string) => PlayTranscript.entry(event, feedback(line), { id: 1, said, move: true,
    moved: false, place: 'yard', placeName: 'the yard', elapsed: 1 });
  it('keeps a line of the Story whatever it says was set down', () => {
    expect(entry('Bran: set down in the book as a thief.', 'Read it').lines)
      .toEqual(['Bran: set down in the book as a thief.']);
  });
  it('echoes a way in its own words, whatever mark is in them', () => {
    expect(entry('A gull calls.', 'To the pier › the far end').said).toBe('To the pier › the far end');
  });
  it('tells unpaged only the hours of a long wait the rules call one, never another act by its label', async () => {
    const core = readFileSync('data/rules/core.kyr', 'utf8');
    // The rules' hour closed to the company, and the module's own act the one row that begins as it does.
    const closed = core.replace(/(Action wait_hour[^\n]*\n[^\n]*\n\s*Requires )able\(actor\)/, '$1false');
    expect(closed).not.toBe(core);
    const kyr = `Place yard "The yard" is room.
      Company party "You" of 1 at yard.
      Relation stood(group).
      Action linger(actor: group) "Wait an hour by the wall" {
        Requires able(actor) and company(actor). Time 6. On success { Assert stood(actor). } }
      Goal false.`;
    const waited = async (rules: string) => {
      const base = new OverlayBundleSource(NodeBundleSource.shared, { 'data/rules/core.kyr': rules });
      const t = await Tiny.start(kyr, { horizon: [], base });
      await t.play('==+24');
      return t.journey.taken.map(x => [x.command, !!x.untold]);
    };
    expect(await waited(core)).toEqual([false, true, true, false].map(untold => ['wait_hour', untold]));
    expect(await waited(closed)).toEqual([0, 1, 2, 3].map(() => ['t__linger', false]));
  });
});
