import { describe, expect, it } from 'bun:test';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

// The campaign's current state (the aim followed, the aims set aside) is the session's to change, never the page's
// (OR-8709; r4 §6: one authority for what the participant has committed to). Undertakings wrote it from
// src/presentation, AimOpen from src/ui; Pursuit (src/session) now changes it. What is left is named with its row.
const left: Record<string, string> = {
  'src/ui/aim-open.ts': 'OR-8712: whether a set-aside aim has a step is read by building the page, the aim followed '
    + 'for the reading only and put back',
};
const writes = /(\bcurrent|tickState\.current)\.[a-zA-Z]+\s*=(?!=)|delete (\w+\.)?current\.[a-zA-Z]+/;
const files = (dir: string): string[] => readdirSync(dir).flatMap(f => {
  const p = join(dir, f);
  return statSync(p).isDirectory() ? files(p) : p.endsWith('.ts') ? [p] : [];
});
describe('the page\'s layers', () => {
  it('write nothing of the campaign\'s current state, but what is named with its row', () => {
    const root = join(import.meta.dir, '../..');
    const found = ['src/presentation', 'src/ui', 'src/frame'].flatMap(d => files(join(root, d)))
      .filter(f => readFileSync(f, 'utf8').split('\n').some(l => !l.trim().startsWith('//') && writes.test(l)))
      .map(f => f.slice(root.length + 1));
    expect(found.filter(f => !(f in left))).toEqual([]);
    expect(Object.keys(left).filter(f => !found.includes(f))).toEqual([]);
  });
});
