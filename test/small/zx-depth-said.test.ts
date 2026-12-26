import { describe, expect, it } from 'bun:test';
import type { ReaderApp } from '../../web/reader/reader-app';
import type { Frame } from '../../src/creation/protocol';
import { Depth } from '../../src/topology/depth';
import { ZxPlay } from '../../web/reader/spectrum/zx-play';

// How deep, as every client says it (OR-2750): the Spectrum's head says the engine's words (Depth.said), the painted
// page's own, never a derivation of its own beside them (no web/ file says it: test/small/client-decisions, depth).
describe('the Spectrum\'s head', () => {
  it('says how deep in the engine\'s words', () => {
    const app = { state: {}, props: { query: new URLSearchParams() } } as unknown as ReaderApp;
    const at = (depth?: number, dungeon?: number) => ZxPlay.head(app, { screen: { path: [], place: { id: 'x', name: 'the stair',
      ...depth ? { depth } : {}, ...dungeon ? { dungeon } : {} } }, leaf: {} } as unknown as Frame).head;
    expect(at(4)).toEqual(['The stair', Depth.said(4)]);
    expect(at(1)).toEqual(['The stair', '1 level down']);
    expect(at()).toEqual(['The stair']);
    expect(at(3, 2)).toEqual(['The stair', 'Dungeon, level 2']);
  });
});
