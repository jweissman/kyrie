#!/usr/bin/env bun
// Prints every plate the books show in ink (scripts/ink-plates.py; OR-8507): the encyclopedia's entries read for
// their paintings, and those without a print, or all with --all, handed to the converter.
//   bun scripts/ink-plates.ts           print the plates not yet printed
//   bun scripts/ink-plates.ts --all     print them all again
import '../src/boot/preload';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { CanonVocabulary } from '../src/canon/canon-vocabulary';
import { CatalogContext } from '../src/item-catalog';
import { Handbooks } from '../src/handbook/handbooks';
import { HandbookPublisher } from '../src/handbook/publish';
import { EncyclopediaPlates } from '../src/handbook/encyclopedia-plates';

const root = process.cwd(), all = process.argv.includes('--all');
const book = HandbookPublisher.book(new Handbooks(root, CanonVocabulary.context(), CatalogContext.canon));
const wanted = EncyclopediaPlates.of(book.chapters)
  .filter(p => all || !existsSync(join(root, 'web/reader', EncyclopediaPlates.ink(p))));
console.log(`${wanted.length} plates to print`);
if (wanted.length) {
  const run = Bun.spawnSync(['python3', join(root, 'scripts/ink-plates.py')],
    { stdin: Buffer.from(`${wanted.join('\n')}\n`), stdout: 'inherit', stderr: 'inherit' });
  process.exit(run.exitCode);
}
