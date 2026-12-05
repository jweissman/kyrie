import { describe, expect, test } from 'bun:test';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { RaisedIds } from '../../scripts/scene-raise/raised-ids';
import kept from './scene-raise-ids.json';

// A raise to scene scripts keeps every stable id (OR-7875): saves, replays, kept traces and the register's citations
// key on them. Each raised adventure's declarations, its scripts lowered and its Kyr as written, include every id its
// Kyr declared before its raise (kept beside this spec, read from `git show <raise>^`): a rename is caught here.
const root = join(import.meta.dir, '../..');
describe('a raised adventure keeps its ids', () => {
  for (const [adventure, was] of Object.entries(kept as Record<string, { raise: string; ids: string[] }>)) {
    test(`${adventure} (raised in ${was.raise})`, () => {
      const dir = join(root, 'data/adventures', adventure), files = readdirSync(dir).sort();
      const kyr = files.filter(f => f.endsWith('.kyr')).map(f => readFileSync(join(dir, f), 'utf8'));
      const scenes = files.filter(f => /\.(scene|persona)$/.test(f))
        .map(f => ({ file: join(dir, f), text: readFileSync(join(dir, f), 'utf8') }));
      const now = RaisedIds.lowered(kyr, scenes, root);
      expect(was.ids.filter(id => !now.has(id))).toEqual([]);
    });
  }
});
