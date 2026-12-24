import { describe, expect, it } from 'bun:test';
import { SourceLinks } from '../../src/presentation/source-links';
import { OpeningPages } from '../../src/creation/opening-pages';
import { BookEntries } from '../../src/creation/book-entries';
import { EncyclopediaOrigins } from '../../src/handbook/encyclopedia-origins';

// The way from an entry of the books to its line in the editor (OR-9994): VS Code's own address, in its remote form
// where the checkout is in WSL, the distribution the author's server read at run time; offered by Options only where
// the page is served by the author's own server.
describe('the way to the line', () => {
  const origin = { file: 'data/catalog/animals.json', line: 1966 };
  it('opens a line in VS Code, in WSL by the distribution\'s remote form', () => {
    expect(SourceLinks.href(origin, { root: '/home/a/kyrie', distro: 'Ubuntu-24.04' }))
      .toBe('vscode://vscode-remote/wsl+Ubuntu-24.04/home/a/kyrie/data/catalog/animals.json:1966');
    expect(SourceLinks.href(origin, { root: '/home/a/kyrie/' })).toBe('vscode://file/home/a/kyrie/data/catalog/animals.json:1966');
    expect(SourceLinks.href(origin, { root: 'C:\\work\\kyrie' })).toBe('vscode://file/C:/work/kyrie/data/catalog/animals.json:1966');
    expect(SourceLinks.href({ file: 'data/a b.json', line: 2 }, { root: '/w', distro: 'My Distro' }))
      .toBe('vscode://vscode-remote/wsl+My%20Distro/w/data/a%20b.json:2');
    expect(SourceLinks.label(origin)).toBe('animals.json:1966');
  });
  it('takes the author\'s place only as the server tells it', () => {
    expect(SourceLinks.authoring({ root: '/w', distro: 'Ubuntu' })).toEqual({ root: '/w', distro: 'Ubuntu' });
    expect(SourceLinks.authoring({ root: '/w', distro: '' })).toEqual({ root: '/w' });
    expect([SourceLinks.authoring(null), SourceLinks.authoring({}), SourceLinks.authoring('x')]).toEqual([undefined,
      undefined, undefined]);
  });
  it('offers Sources in Options only where the author\'s server serves the page', () => {
    const now = { size: 'usual', rolls: 'shown', render: 'painted' } as const;
    const ids = (local: boolean) => OpeningPages.options(now, { local, at: 'saves' }).rows.map(r => r.id);
    expect(ids(false).some(id => id.startsWith('option:sources'))).toBe(false);
    expect(ids(true)).toContain('option:sources:shown');
    expect(OpeningPages.set(now, { id: 'option:sources:shown', label: 'Sources',
      act: { kind: 'set', key: 'sources', value: 'shown' } })).toEqual({ ...now, sources: 'shown' });
  });
  it('gives a rule its way to the line where the entry knows it, and nothing without an author', () => {
    const e = { id: 'species-x', title: 'X', rules: ['Bite.', 'Gaze.'], rulesFrom: [null, origin] };
    expect(BookEntries.leafOf(e).rulesFrom).toBeUndefined();
    expect(BookEntries.leafOf(e, { root: '/w' }).rulesFrom).toEqual([null,
      'vscode://file/w/data/catalog/animals.json:1966']);
  });
  it('reads a record\'s line by its key, the least indented first, and a Kyr declaration\'s', () => {
    const json = '{\n  "wolf": {\n    "bite": { "x": 1 }\n  },\n  "bite": {\n  }\n}';
    expect([...EncyclopediaOrigins.read(json, false)]).toEqual([['wolf', 2], ['bite', 5]]);
    expect([...EncyclopediaOrigins.read('Module m.\n  Entity steeped_willow: recipe "x".\nPlace imbar "Imbar" is plane.',
      true)]).toEqual([['steeped_willow', 2], ['imbar', 3]]);
  });
});
