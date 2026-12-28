import { describe, expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import { Tiny } from './support/tiny';
import { Runner } from '../src/cli/runner';
import { TalkWay } from './support/talk-way';

// A line that teaches what its own condition says the company does not know yet (a word chalked on a gate, read on
// coming into the yard) is told with the place that once: it had been gone before the page was drawn, so that what
// it taught arrived unsaid (the Banns at Hessel's friction 4, the register's HSL-04; its author latched it by hand).
describe('a line seen once', () => {
  it('is told on coming to it, though seeing it taught what it says', async () => {
    const kyr = readFileSync('test/fixtures/probes/shown-once/gate.kyr', 'utf8');
    const j = (await Tiny.start(kyr, { pages: true, seed: 'k', horizon: [] })).journey;
    await j.play('^To the yard');
    expect(j.taken.at(-1)!.page).toContain('A word is chalked on the yard gate');
    expect(j.holds('knows', 'party', 'p__word')).toBe(true);
    await j.play('^To the lane');
    await j.play('^To the yard');
    expect(j.taken.at(-1)!.page).not.toContain('A word is chalked');
  }, 60000);
  // The terminal and the runner tell an arrival by the glance, which reads what still shows: the way a waymark taught
  // had been offered there with no word of it (OR-10560).
  it('is told by the terminal and the runner as by the page', async () => {
    const kyr = readFileSync('test/fixtures/probes/shown-once/gate.kyr', 'utf8');
    const j = (await Tiny.start(kyr, { seed: 'k', horizon: [] })).journey, r = new Runner(j.session);
    const go = async (label: RegExp) => {
      const said = r.said(), row = [...said.offer.primary, ...said.offer.rest].find(TalkWay.called(label))!;
      const now = await r.ask(JSON.stringify({ act: row.id }));
      return 'error' in now ? now.error : now.scene.prose.join(' ');
    };
    expect(await go(/yard/i)).toContain('A word is chalked on the yard gate');
    await go(/lane/i);
    expect(await go(/yard/i)).not.toContain('A word is chalked');
  }, 60000);
});
