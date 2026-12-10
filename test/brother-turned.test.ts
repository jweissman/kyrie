import { describe, expect, it } from 'bun:test';
import { EngineHost } from '../web/engine/engine-host';
import type { Frame } from '../src/creation/protocol';
import type { Choice } from '../src/presentation/choice-list';

// The brothers' errand at the bridge-foot, as the page plays it, headless (OR-8415: frame-browser's 1440 and 390
// cases had looked for "Ask what he means to do" among the rows after turning to him, where turning asks it). Turned
// to from the place, he is asked the word its four led him for at that press (FourAsks.after, OR-2324): the talk
// opens on his answer, his own words to go on with, and the leave.
const rows = (f: Frame): Choice[] => (f.question as { talk?: { rows: Choice[] } }).talk?.rows ?? [];
describe('the brothers\' errand, turned to at the bridge-foot', () => {
  it('asks your brother what he means to do as the talk opens, and keeps the leave', async () => {
    const host = new EngineHost(() => undefined);
    await host.handle({ kind: 'world', seed: 'kite' });
    await host.handle({ kind: 'creation' });
    let f = await host.handle({ kind: 'set-out', origin: 'kin' }) as Frame;
    const place = (f.question as { place?: { rows: Choice[] } }).place?.rows ?? [];
    f = await host.handle({ kind: 'perform', command: place.find(c => /^To the bridge-foot/.test(c.label))!.command! }) as Frame;
    const turn = ((f.question as { place?: { rows: Choice[] } }).place?.rows ?? [])
      .find(c => c.command === 'talk_to(drover__son)');
    expect(turn).toBeDefined();
    f = await host.handle({ kind: 'perform', command: turn!.command! }) as Frame;
    const lines = (f.question as { talk?: { lines: { kind: string; text: string }[] } }).talk?.lines ?? [];
    expect(lines.filter(l => l.kind === 'you').map(l => l.text)).toEqual([expect.stringMatching(/what he means to do/)]);
    expect(rows(f).map(c => c.command)).toContain('take_leave(drover__son)');
    expect(rows(f).some(c => /what he means to do/.test(c.label))).toBe(false);
  }, 60000);
});
