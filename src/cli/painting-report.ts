import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { PaintingConcepts } from '../paintings/painting-concepts';
import type { Painting } from '../paintings/painting-metadata';
import { AtomicFile } from './atomic-file';

export class PaintingReport {
  static async write(root: string): Promise<void> {
    const registry = JSON.parse(await readFile(join(root, 'data/paintings/registry.json'), 'utf8')) as
      { paintings: Painting[] };
    await AtomicFile.write(join(root, 'doc/paintings/registry.md'), PaintingConcepts.report(registry.paintings));
  }
}