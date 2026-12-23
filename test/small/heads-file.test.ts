import { describe, expect, it } from 'bun:test';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { HeadsFile } from '../../src/campaign/heads-file';

// The adventures' heads kept for a tree (HeadsFile), as one start asks for them: once as its world is drawn, and again
// as they are installed (OR-10932).
describe('the heads kept for a tree', () => {
  it('are the same to one process however the tree changes under it, and none of another process\'s tree', () => {
    const root = mkdtempSync(join(tmpdir(), 'kyrie-heads-')), file = join(root, 'data', 'word.txt');
    try {
      mkdirSync(join(root, 'data'));
      writeFileSync(file, 'one');
      const mine = new HeadsFile(root);
      expect(mine.read()).toBeUndefined();
      mine.write('the heads');
      writeFileSync(file, 'one, and another');
      expect(mine.read()).toBe('the heads');
      expect(new HeadsFile(root).read()).toBeUndefined();
    } finally { rmSync(root, { recursive: true, force: true }); }
  });
});
