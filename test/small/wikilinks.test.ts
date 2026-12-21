import { describe, expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { DeclaredLines, Grammars, MercyPhrases, SceneLowering, SceneModules, Wikilinks } from 'kyr-lang';
import { Typography } from '../../src/presentation/typography';
import { Told } from '../../web/reader/stage/told';
import { CanonVocabulary } from '../../src/canon/canon-vocabulary';
import { CatalogContext } from '../../src/item-catalog';
import { Handbooks } from '../../src/handbook/handbooks';
import { HandbookPublisher } from '../../src/handbook/publish';
import { EncyclopediaHtml } from '../../src/handbook/encyclopedia-html';

// Wikilinks in told words (the owner, 2 December: `SONYA. So you want to visit [[the big city|Dun Rierdan, City of
// Seven Gates]]`): `[[label|Entry]]` in a scene script is resolved against the encyclopedia's names as the script is
// lowered, to a typed link (`[[label|id]]`) the page draws as a link into the entry and a plain client says as its
// label;
// a target the encyclopedia does not hold fails the script at its line. The book's own text is resolved the same way as
// it is built.
const root = join(import.meta.dir, '../..');
const phrases = MercyPhrases.library(readFileSync(join(root, 'data/rules/scene.mercy'), 'utf8'), 'scene.mercy');
const names = readFileSync(join(root, SceneModules.namesPath), 'utf8'), index = SceneModules.index(names);
const script = (line: string) => `---
id: harbour
title: The Harbour
cast: ama (the harbourmaster)
---
\`\`\`kyr
Place quay "the quay" is room at 0, 0 outdoors.
Person ama "Ama Venn" at quay { Role "the harbourmaster". Pronouns she. Peaceable. }
\`\`\`
SCENE talk with ama
> Ask Ama about the fair folk
${line}
`;
// Each read as its Kyr, its values their twins (DeclaredLines.text).
const lower = (line: string) => DeclaredLines.text(SceneLowering.texts([{ file: 'h.scene', text: script(line) }],
  phrases, index)[0]!.kyr);
// Lowered with no encyclopedia's names given.
const bare = (line: string) => DeclaredLines.text(SceneLowering.texts([{ file: 'h.scene', text: script(line) }],
  phrases)[0]!.kyr);
const book = HandbookPublisher.book(new Handbooks(root, CanonVocabulary.context(), CatalogContext.canon));

describe('wikilinks in told words', () => {
  it('lowers a scene\'s wikilink to a typed link into the entry it names, and the Kyr still reads', () => {
    const kyr = lower('AMA. The [[fair folk|Dryad]] keep the wood, and [[Aengus]] keeps them.');
    expect(kyr).toContain('[[fair folk|species-dryad]]');
    expect(kyr).toContain('[[Aengus|deity-aengus]]');
    expect(Grammars.kyr.match(kyr).failed()).toBe(false);
  });
  it('fails the script at its line where the encyclopedia holds no such entry, or none is given', () => {
    expect(() => lower('AMA. Go to [[the big city|Dun Nowhere, City of None]].'))
      .toThrow('h.scene:12:13: [[the big city|Dun Nowhere, City of None]]: the encyclopedia has no entry "Dun Nowhere, '
        + 'City of None"\n  12 | AMA. Go to [[the big city|Dun Nowhere, City of None]].');
    expect(() => bare('AMA. The [[Dryad]].')).toThrow(/^h\.scene:12(:\d+)?: a wikilink, and no encyclopedia/);
    // A script with none lowers as it did, with or without the names.
    expect(bare('AMA. Mind the bar.')).not.toContain('[[');
  });
  it('resolves an unchanged scene against each book even when only the entry changes', async () => {
    const text = script('AMA. The [[fair folk|Dryad]] keep the wood.');
    const read = async (dryad?: string) => {
      const [out] = await SceneModules.lower(['book.scene'], [text], { resolve: p => p,
        read: async path => path === SceneModules.namesPath ? JSON.stringify({ names: { dryad } })
          : readFileSync(join(root, path), 'utf8') });
      return DeclaredLines.text(out!);
    };
    expect(await read('ash')).toContain('[[fair folk|ash]]');
    expect(await read('elm')).toContain('[[fair folk|elm]]');
    await expect(read()).rejects.toThrow(/book.scene:12.*no entry/);
  });
  // A .kyr's says as well (OR-7300): resolved as its module is read, every reader going through SceneModules.lower,
  // failed at its file and line where the encyclopedia holds no such entry.
  it('resolves a .kyr\'s wikilink as its module is read, and fails it at its line where none is named', async () => {
    const source = { read: async () => names, resolve: (p: string) => p };
    const kyr = 'Module m "M" {\n  Observe a at quay "The [[fair folk|Dryad]] keep the wood.".\n}';
    const [read] = await SceneModules.lower(['m/module.kyr'], [kyr], source);
    expect(read).toContain('[[fair folk|species-dryad]]');
    await expect(SceneModules.lower(['m/module.kyr'], [kyr.replace('Dryad', 'Nobody Here')], source))
      .rejects.toThrow('m/module.kyr:2: [[fair folk|Nobody Here]]: the encyclopedia has no entry "Nobody Here"');
    // One with none is read as written, and the names never read.
    expect(await SceneModules.lower(['m/module.kyr'], ['Module m "M" {}'], { read: async () => { throw new Error('read'); },
      resolve: (p: string) => p })).toEqual(['Module m "M" {}']);
  });
  it('is drawn by the page as a link into the entry, in the words\' ink, and said by a plain client as its label', () => {
    const said = 'The [[fair folk|species-dryad]] keep the *old* wood.';
    expect(Typography.spans(said)).toEqual([{ text: 'The ' }, { text: 'fair folk', link: 'species-dryad' },
      { text: ' keep the ' }, { text: 'old', stressed: true }, { text: ' wood.' }]);
    expect(Typography.plain(said)).toBe('The fair folk keep the old wood.');
    expect(Typography.curl(said)).not.toContain('[[');
    expect(renderToStaticMarkup(createElement(Told.Said, { text: said }))).toBe('The <a class="wikilink" '
      + 'href="encyclopedia/index.html?id=species-dryad" target="_blank" rel="noopener">fair folk</a> keep the '
      + '<em>old</em> wood.');
    expect(Wikilinks.plain('[[Aengus]] and [[the god|Aine]]')).toBe('Aengus and the god');
  });
  it('resolves the book\'s own wikilinks into its entries as it is built', () => {
    const gods = new EncyclopediaHtml(book).chapter(book.chapters.find(c => c.id === 'gods')!);
    const prayer = /Prayed to through <a class="wikilink" href="gods\.html\?entry=deity-[a-z-]+">[A-Z][a-z]+<\/a>/;
    expect(gods).toMatch(prayer);
    expect(gods).not.toContain('[[');
  });
  it('holds the names a script resolves against to the book (bun scripts/encyclopedia-names.ts)', () => {
    expect(names === HandbookPublisher.names(book)).toBe(true);
  });
});
