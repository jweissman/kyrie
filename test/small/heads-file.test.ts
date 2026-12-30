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
  // A head is written in no template of a country, and is the same in every world (OR-13784).
  it('are the same after an edit to a country\'s template, and none after one to anything else', () => {
    const root = mkdtempSync(join(tmpdir(), 'kyrie-heads-')), at = (f: string) => join(root, 'data', f);
    try {
      mkdirSync(join(root, 'data'));
      for (const f of ['town.kyrt', 'story.scene']) { writeFileSync(at(f), 'one'); }
      new HeadsFile(root).write('the heads');
      writeFileSync(at('town.kyrt'), 'one, and another');
      expect(new HeadsFile(root).read()).toBe('the heads');
      writeFileSync(at('story.scene'), 'one, and another');
      expect(new HeadsFile(root).read()).toBeUndefined();
    } finally { rmSync(root, { recursive: true, force: true }); }
  });
});
