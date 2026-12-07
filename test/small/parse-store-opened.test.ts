import { describe, expect, it } from 'bun:test';
import { ParseCache } from 'kyr-lang';
import { ParseStore } from '../../src/campaign/parse-store';
import { EngineHost } from '../../web/engine/engine-host';

// A process that hosts the engine keeps its parses on disk (src/campaign/parse-store-install.ts, preloaded): the specs
// and walks read their bundles from memory (Scenarios.source) and had opened no store, so every spec worker parsed its
// world afresh (7 December: a fresh start's first frame 8.2 s without it, 4.1 s with it warm).
describe('the parse store, where the engine is hosted', () => {
  it('is open on the disk before any bundle is read', () => {
    expect(typeof EngineHost).toBe('function');
    expect(ParseCache.store).toBeInstanceOf(ParseStore);
  });
});
