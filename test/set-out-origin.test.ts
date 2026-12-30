import { describe, expect, it } from 'bun:test';
import { EngineHost } from '../web/engine/engine-host';
import type { Frame } from '../src/creation/protocol';
import type { Choice } from '../src/presentation/choice-list';
import type { AttentionState } from '../src/presentation/attention';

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
    // kite's own life comes for the reason drawn for it (CreationFlow.circumstance): asked for a reason the country
    // does not hold, it sets out as a life that asks for none (it was pinned to a place, moved by every redraw:
    // OR-8722, then OR-10361).
    expect(await set('nowhere')).toBe(await set());
  }, 60000);
  // The brothers' errand at the bridge-foot, as the page plays it, headless (OR-8415: frame-browser's 1440 and 390
  // cases had looked for "Ask what he means to do" among the rows after turning to him, where turning asks it). Turned
  // to from the place, he is asked the word its four led him for at that press (FourAsks.after, OR-2324): the talk
  // opens on his answer, his own words to go on with, and the way on that the place would light, here the road to your
  // father (OR-13285, DR-611).
  it('asks your brother what he means to do as the talk opens, and has the road to your father for its way on', async () => {
    const host = new EngineHost(() => undefined);
    await host.handle({ kind: 'world', seed: 'kite' });
    await host.handle({ kind: 'creation' });
    let f = await host.handle({ kind: 'set-out', origin: 'kin' }) as Frame;
    // His father's road goes over the edge of the hex, and this country's lives come with the map of it (OR-11254): the
    // errand is there to be taken up first, in the row of the way in to the bridge-foot (OR-13284).
    const offered = () => (f.question as { place?: { rows: Choice[] } }).place?.rows ?? [];
    const take = async (label: RegExp) => await host.handle({ kind: 'perform',
      command: offered().find(c => label.test(c.label))!.command! }) as Frame;
    f = await take(/^Set out to look for your father/);
    const turn = offered().find(c => c.command === 'talk_to(drover__son)');
    expect(turn).toBeDefined();
    f = await host.handle({ kind: 'perform', command: turn!.command! }) as Frame;
    const lines = (f.question as { talk?: { lines: { kind: string; text: string }[] } }).talk?.lines ?? [];
    expect(lines.filter(l => l.kind === 'you').map(l => l.text)).toEqual([expect.stringMatching(/what he means to do/)]);
    expect(rows(f).map(c => c.command)).toContainEqual(expect.stringMatching(/^view:map:/));
    expect(rows(f).some(c => /what he means to do/.test(c.label))).toBe(false);
  }, 60000);
  // The row a client lights is the session's attention (OR-8430): what the host is told is what it answers; an offer
  // recomposed keeps it where it is still offered; a row taken lets it go.
  it('holds the row a client lights in the session, as the client tells it', async () => {
    const host = new EngineHost(() => undefined);
    await host.handle({ kind: 'world', seed: 'kite' });
    await host.handle({ kind: 'creation' });
    const f = await host.handle({ kind: 'set-out', origin: 'kin' }) as Frame;
    const ids = ((f.question as { place?: { rows: Choice[] } }).place?.rows ?? []).map(c => c.command ?? c.id);
    const light = async (id: string) => {
      await host.handle({ kind: 'attention', event: { kind: 'offered', available: ids } });
      await host.handle({ kind: 'attention', event: { kind: 'attend', id } });
    };
    await light(ids[1]!);
    const asked = async () => await host.handle({ kind: 'attention', event: { kind: 'leave' } }) as AttentionState;
    expect((await asked()).attended).toBe(ids[1]);
    await host.handle({ kind: 'attention', event: { kind: 'offered', available: ids.slice(1) } });
    expect((await asked()).attended).toBe(ids[1]);
    await host.handle({ kind: 'attention', event: { kind: 'offered', available: ids.slice(2) } });
    expect((await asked()).attended).toBeUndefined();
    await light(ids[0]!);
    await host.handle({ kind: 'perform', command: ids[0]! });
    expect((await asked()).attended).toBeUndefined();
  }, 60000);
});
