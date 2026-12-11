import { describe, expect, it } from 'bun:test';
import { EngineHost } from '../web/engine/engine-host';
import { TerminalCreation } from '../src/cli/terminal-creation';
import type { Frame } from '../src/creation/protocol';
import type { Asking } from '../src/cli/terminal-input';

// OR-120 in the terminal: one at the keys is asked first how the game begins, as the page asks it (the engine's
// question and its rows, numbered: the two ways, another world, and Back, OR-1072), and A new life, at once, typed by
// the number printed beside its name, sets out at once rolled, the country drawn while the question was read. Another
// world is the player's own way to Tethys (the owner, 14 December: no hidden switch without a way in the player).
describe('the terminal\'s first question', () => {
  it('is the page\'s: Create a character or A new life, at once, which sets out rolled', async () => {
    const host = new EngineHost(() => undefined), said: string[] = [];
    const input = { close: () => undefined, ask: async () => {
      const line = said.find(l => / A new life, at once /.test(`${l} `));
      return line ? /^ {2}(\d+)\./.exec(line)![1]! : '';
    } } as Asking;
    const begun = (await new TerminalCreation(input, l => said.push(l)).begin(host, 'bakoru'))!;
    const rolled = 'rolled' in begun && begun.rolled;
    expect(said.filter(l => l.startsWith('\n')).map(l => l.trim())).toEqual(['How will you begin?']);
    expect(said.filter(l => /^ {2}\d\./.test(l)).map(l => l.replace(/ —.*/, '').trim()))
      .toEqual(['1. Create a character', '2. A new life, at once', '3. Another world: Tethys', '4. Back']);
    expect(rolled).toBe(true);
    const frame = await host.handle({ kind: 'set-out', rolled }) as Frame;
    expect(frame.transcript.seed).toBe('bakoru');
    expect(frame.transcript.drawn?.party?.[0]?.traits?.length).toBeGreaterThan(0);
  }, 90000);
  it('offers another world beside this one, which begins its campaign', async () => {
    const host = new EngineHost(() => undefined), said: string[] = [];
    const input = { close: () => undefined, ask: async () => {
      const line = said.find(l => / Another world: Tethys /.test(`${l} `));
      return line ? /^ {2}(\d+)\./.exec(line)![1]! : '';
    } } as Asking;
    expect(await new TerminalCreation(input, l => said.push(l)).begin(host, 'bakoru'))
      .toEqual({ campaign: 'data/campaigns/tethys.campaign.json' });
  }, 90000);
});
