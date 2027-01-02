import { describe, expect, test } from 'bun:test';
import { FileLengths } from '../../scripts/file-lengths';

describe('how long a file may be', () => {
  test('a new file over the limit is refused, and a kept one past its size', () => {
    const kept = { 'src/old.ts': 40 };
    expect(FileLengths.faults({ 'src/old.ts': 40, 'src/new.ts': 24 }, kept)).toEqual([]);
    expect(FileLengths.faults({ 'src/old.ts': 41, 'web/new.css': 25 }, kept)).toEqual([
      'src/old.ts: 41 KB, and may be 40', 'web/new.css: 25 KB, and may be 24']);
  });
  test('the kept list only falls: lowered, dropped, and never raised or added to', () => {
    const sizes = { 'a.ts': 50, 'b.ts': 30, 'c.ts': 20, 'e.ts': 90 };
    expect(FileLengths.lowered(sizes, { 'a.ts': 40, 'b.ts': 40, 'c.ts': 40, 'gone.ts': 40 }))
      .toEqual({ 'a.ts': 40, 'b.ts': 30 });
  });
  test('code, Kyr, stylesheets and guides are counted; what is looked up by name is not', () => {
    expect(['src/a.ts', 'web/a.css', 'data/a.kyr', 'doc/dev/workflow.md', 'doc/BIBLE.md'].filter(f =>
      !FileLengths.counted(f))).toEqual([]);
    expect(['doc/DECISIONS.md', 'doc/NEWS.md', 'doc/features/I-play/fights.feature', 'doc/architecture/bugs.md',
      'data/a.json'].filter(f => FileLengths.counted(f))).toEqual([]);
  });
});
