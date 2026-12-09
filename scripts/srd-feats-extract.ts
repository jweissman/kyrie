#!/usr/bin/env bun
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { SrdPages } from '../src/cli/srd-pages';
import { AtomicFile } from '../src/cli/atomic-file';

// The core Revised 3.5 SRD feat page from the same pinned source used for monsters and spells. This is deliberately a
// separate extraction: refreshing feats cannot accidentally replace the two established corpora with empty files.
const file = process.argv[2];
if (!file) { throw new Error('Usage: bun scripts/srd-feats-extract.ts <basic-rules-and-legal/feats.html> [output]'); }
const out = process.argv[3] ?? 'data/sources/srd35/feats.json';
const source = { url: 'https://github.com/olimot/srd-v3.5', commit: 'faab739130921026db42b96e6adff6d3661bffbd',
  licence: 'Open Game License v1.0a (System Reference Document, Wizards of the Coast)' };
const feats = Object.fromEntries(SrdPages.feats(readFileSync(file, 'utf8')));
await AtomicFile.write(join(process.cwd(), out), `${JSON.stringify({ about: 'Revised (v.3.5) SRD core feats as '
  + 'reference values (scripts/srd-feats-extract.ts); never read by play.', source, feats }, null, 1)}\n`);
console.log(Object.keys(feats).length, 'feats');
