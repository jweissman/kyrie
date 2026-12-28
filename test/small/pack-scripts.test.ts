import { describe, expect, it, spyOn } from 'bun:test';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { Caches, ParseCache, SceneScript, TextHash, type Module, type ParseStorage } from 'kyr-lang';
import { ParseRecord } from '../../src/cli/parse-record';
import { ParsePack } from '../../web/engine/parse-pack';

// The scripts the site's build read, given to an engine that reads the same files from its disk (the gate's start,
// ShippedParses): each is found in the pack, though the build names a file by its path among the tree's and the disk's
// reader names it whole (OR-13112).
describe('the parses the page ships', () => {
  const file = 'data/situations/lap-cat/situation.scene', text = readFileSync(file, 'utf8');
  const during = <T>(store: ParseStorage | undefined, run: () => T): T => {
    const before = ParseCache.store;
    Caches.clear();
    ParseCache.store = store;
    try { return run(); } finally { ParseCache.store = before; Caches.clear(); }
  };
  const packed = () => {
    const record = new ParseRecord();
    during(record, () => SceneScript.read(text, file));
    return new Map([...record.kept].map(([key, made]) => [TextHash.of(key), JSON.parse(made) as Module]));
  };
  it('hold a script by its file wherever the tree stands, and hand it back by the reader\'s own name', () => {
    const root = process.cwd(), whole = join(root, file), pack = packed();
    const disk: ParseStorage = { root, get: () => undefined, set: () => undefined };
    const parsed = spyOn(SceneScript as unknown as { parse(): unknown }, 'parse');
    try {
      const read = during(new ParsePack(disk, pack), () => SceneScript.read(text, whole));
      expect(parsed).not.toHaveBeenCalled();
      expect(read).toEqual(during(undefined, () => SceneScript.read(text, whole)));
      expect(parsed).toHaveBeenCalledTimes(1);
    } finally { parsed.mockRestore(); }
  });
});
