import { describe, expect, it } from 'bun:test';
import { EngineHost } from '../web/engine/engine-host';
import type { Frame } from '../src/creation/protocol';
import type { Choice } from '../src/presentation/choice-list';

const rows = (f: Frame): Choice[] => (f.question as { talk?: { rows: Choice[] } }).talk?.rows ?? [];

// A life set out from Play comes for the reason an address names (?origin=, OR-7123), as a world named does: the
// walks from the title (the Spectrum's, the painted first minutes) had met whatever reason the life was drawn by
// (35067d1e2) and could not ask for the one they were written for. A reason the country does not hold is not taken.
const set = async (origin?: string) => {
  const host = new EngineHost(() => undefined);
  await host.handle({ kind: 'world', seed: 'kite' });
  const f = await host.handle({ kind: 'set-out', rolled: true, ...origin ? { origin } : {} }) as Frame;
  return f.screen?.place?.id;
};
describe('a life set out from Play', () => {
  it('comes for the reason the address names, and for its own where the country holds no such reason', async () => {
    expect(await set('kin')).toBe('region__s2_approach');
    // kite's own life comes for its debt, from the shop (the drawn reason: CreationFlow.circumstance).
    expect(await set('nowhere')).toBe('region__s1_shop');
  }, 60000);
  // The brothers' errand at the bridge-foot, as the page plays it, headless (OR-8415: frame-browser's 1440 and 390
  // cases had looked for "Ask what he means to do" among the rows after turning to him, where turning asks it). Turned
  // to from the place, he is asked the word its four led him for at that press (FourAsks.after, OR-2324): the talk
  // opens on his answer, his own words to go on with, and the leave.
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
