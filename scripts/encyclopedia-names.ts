#!/usr/bin/env bun
// The encyclopedia's names, for the wikilinks of scene scripts (data/rules/encyclopedia-names.json;
// SceneModules.links):
// every entry by its name and id, to the id a page opens it at. Written again whenever the book's entries change;
// test/small/wikilinks fails while it is stale.
//   bun scripts/encyclopedia-names.ts           write it
//   bun scripts/encyclopedia-names.ts --check   say whether it is the book's
import '../src/boot/preload';
import { readFileSync, writeFileSync } from 'node:fs';
import { SceneModules } from 'kyr-lang';
import { CanonVocabulary } from '../src/canon/canon-vocabulary';
import { CatalogContext } from '../src/item-catalog';
import { Handbooks } from '../src/handbook/handbooks';
import { HandbookPublisher } from '../src/handbook/publish';

const made = HandbookPublisher.names(HandbookPublisher.book(new Handbooks(process.cwd(), CanonVocabulary.context(),
  CatalogContext.canon)));
if (process.argv.includes('--check')) {
  const same = readFileSync(SceneModules.namesPath, 'utf8') === made;
  console.log(same ? 'the names are the book\'s' : `${SceneModules.namesPath} is stale: bun scripts/encyclopedia-names.ts`);
  process.exit(same ? 0 : 1);
}
writeFileSync(SceneModules.namesPath, made);
console.log(`${SceneModules.namesPath}: ${Object.keys((JSON.parse(made) as { names: object }).names).length} names`);
