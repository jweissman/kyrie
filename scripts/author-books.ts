#!/usr/bin/env bun
// The encyclopedia alone, built into a directory (`bun scripts/author-books.ts <out>`): what the author's server
// (scripts/author-serve.ts, OR-9994) runs, in a process of its own, each time a file the books read changes, so that
// every record is read afresh. Writes <out>/encyclopedia (book.js and the book apart).
import '../src/boot/preload';
import { join, resolve } from 'node:path';
import { Handbooks } from '../src/handbook/handbooks';
import { HandbookPublisher } from '../src/handbook/publish';
import { CanonVocabulary } from '../src/canon/canon-vocabulary';
import { CatalogContext } from '../src/item-catalog';

const out = resolve(process.argv[2] ?? 'out/author');
const root = resolve(import.meta.dir, '..');
await HandbookPublisher.encyclopedia(new Handbooks(root, CanonVocabulary.context(), CatalogContext.canon),
  join(out, 'encyclopedia'));
