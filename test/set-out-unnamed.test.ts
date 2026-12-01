import { describe, expect, it } from 'bun:test';
import { EngineHost } from '../web/engine/engine-host';
import { SetOut } from '../src/cli/set-out';
import { PlayTool } from '../src/cli/play-tool';
import type { Frame } from '../src/creation/protocol';

// OB-21: with nothing named, every client begins where the page's "A new life, at once" begins, the engine's creation
// choosing who and the circumstance (CreationFlow.circumstance); the terminal and the runner had begun as the wanderer.
// A life scripted --as keeps its fixed start, which the recorded walks and the instruments read (the lead's ruling).
const seed = 'bakoru';
describe('a life begun with nothing named', () => {
  it('is the page\'s own new life at once, in the terminal and the runner alike', async () => {
    const page = new EngineHost(() => undefined);
    await page.handle({ kind: 'world', seed });
    await page.handle({ kind: 'creation' });
    const drawn = (await page.handle({ kind: 'set-out', rolled: true, apart: true }) as Frame).transcript.drawn!;
    const client = (await SetOut.begin(seed)).transcript.drawn!;
    expect(client.origin).toBe(drawn.origin);
    expect(client.party?.[0]).toEqual(drawn.party?.[0]);
    // A scripted life, by contrast, keeps the fixed start the walks were played from.
    const scripted = await PlayTool.start(PlayTool.parse(['--world', seed, '--as', 'human/ranger/Aud']));
    expect(scripted.journey.session.transcript.drawn?.origin).toBe('wanderer');
  }, 120000);
  it('is asked of the clients only where nothing names the start', () => {
    const named = (args: string[]) => SetOut.unnamed(PlayTool.parse(args));
    expect(named(['--world', seed])).toBe(true);
    expect(named(['--world', seed, '--earned'])).toBe(true);
    for (const by of [['--as', 'elf/mage'], ['--origin', 'debt'], ['--opening', 'none'], ['--standing', 'hero']]) {
      expect(named(['--world', seed, ...by])).toBe(false);
    }
    expect(named(['data/campaigns/a-winter-in-carth.campaign.json'])).toBe(false);
  });
});
