import { describe, expect, it } from 'bun:test';
import type { ReaderApp } from '../../web/reader/reader-app';
import type { Frame } from '../../src/creation/protocol';
import { OpeningPages, type EnginePage, type PageAct } from '../../src/creation/opening-pages';
import { EndingPage } from '../../src/presentation/ending-page';
import { PageActs } from '../../web/reader/page-acts';
import { ZxPages } from '../../web/reader/spectrum/zx-pages';
import { BeginMenu } from '../../web/reader/begin-menu';

// What a row before play does is the engine's (OR-2410): every row of the title, New Game, the game put away, the
// wait, Options and the end of a life carries its act (PageRow.act), and a client sends it as it is (PageActs, both
// of the page's clients; the terminal reads the same acts), never mapping a row's id to a call. Setting-independent:
// the pages need no world, the end of a life a frame of its own.
const kept = { where: 'Iscoed', when: 'day 2', seed: 's0' };
const ending = (memorial: boolean) => ({ ending: { title: 'Fallen', lines: [], ...memorial ? { memorial: { country: 'x' } } : {} },
  screen: { party: [], done: [] } }) as unknown as Frame;
const pages: [string, EnginePage | { rows: EnginePage['rows'] }][] = [
  ['title', OpeningPages.title()], ['title, kept', OpeningPages.title(kept)], ['begin', OpeningPages.begin()],
  ['begin, kept', OpeningPages.begin({ kept: 's0' })], ['closed', OpeningPages.closed(true)],
  ['waiting', OpeningPages.waiting()], ['options', OpeningPages.options({ size: 'usual', rolls: 'shown' }, false)],
  ['options, paused', OpeningPages.options({ size: 'usual', rolls: 'shown' }, true, true)],
  ['ending', EndingPage.of(ending(true))]];
// A page as each client is handed it, the opening's calls recorded as the acts they do.
const app = (phase = 'title', frame?: Frame) => {
  const did: string[] = [], call = (name: string) => (...a: unknown[]) => { did.push([name, ...a].join(' ')); };
  const page = { did, state: { phase, options: { size: 'usual', rolls: 'shown' }, ...frame ? { frame } : {} },
    props: { query: new URLSearchParams() }, setState: (p: { phase?: string }) => { did.push(`phase ${p.phase}`); },
    opening: { kept: () => kept, where: () => ({ kept: 's0' }), way: call('way'), anew: call('anew'),
      beginAs: call('beginAs'), again: call('again'), quit: call('quit'), title: call('title') } };
  return page as unknown as ReaderApp & { did: string[] };
};
describe('a row before play', () => {
  it('carries its act, the engine\'s, on every page before play', () => {
    expect(pages.flatMap(([at, p]) => p.rows.filter(r => !r.act?.kind).map(r => `${at}: ${r.id}`))).toEqual([]);
    const acts = (p: { rows: { act: PageAct }[] }) => p.rows.map(r => r.act);
    expect(acts(OpeningPages.title(kept))).toEqual([{ kind: 'new' }, { kind: 'continue' }]);
    // And its rail's (OR-4850): Options, and the encyclopedia's first page.
    expect(acts({ rows: [...OpeningPages.title(kept).rail!] })).toEqual([{ kind: 'options' },
      { kind: 'read', href: 'encyclopedia/index.html' }]);
    expect(acts(OpeningPages.begin())).toEqual([{ kind: 'begin', how: 'build' }, { kind: 'begin', how: 'set-out-now' },
      { kind: 'title' }]);
    expect(acts(OpeningPages.options({ size: 'usual', rolls: 'shown' }, true, true)).map(a => a.kind))
      .toEqual(['ball', 'set', 'set', 'set', 'set', 'set', 'set', 'file', 'read', 'play', 'title']);
    expect(acts(EndingPage.of(ending(true)))).toEqual([{ kind: 'again' }, { kind: 'title' }]);
  });
  it('sets what its act names, never what its id says', () => {
    const row = { id: 'anything', label: 'Letters', act: { kind: 'set', key: 'size', value: 'larger' } as const };
    expect(OpeningPages.set({ size: 'usual', rolls: 'shown' }, row)).toEqual({ size: 'larger', rolls: 'shown' });
  });
  it('is done by its act in both of the page\'s clients alike', () => {
    const painted = app(), zx = app();
    const title = OpeningPages.title(kept);
    // The encyclopedia opened apart by both (its front door: OpeningPages.book), as a link opens it.
    const opened: string[] = [], was = (globalThis as { window?: unknown }).window;
    (globalThis as { window?: unknown }).window = { open: (href: string) => { opened.push(href); return null; } };
    try {
      for (const row of [...title.rows, ...title.rail!]) { PageActs.take(painted, row)(); }
      for (const row of [...ZxPages.title(zx).rows, ...ZxPages.title(zx).rail!]) { row.go(); }
    } finally { (globalThis as { window?: unknown }).window = was; }
    expect(opened).toEqual(['encyclopedia/index.html', 'encyclopedia/index.html']);
    expect(painted.did).toEqual(['anew', 'way continue', 'phase options']);
    expect(zx.did).toEqual(painted.did);
    const begun = app('begin'), zxBegun = app('begin');
    for (const row of BeginMenu.rows(begun)) { row.go(); }
    for (const row of ZxPages.begin(zxBegun).rows) { row.go(); }
    expect(begun.did).toEqual(['beginAs build', 'beginAs set-out-now', 'title']);
    expect(zxBegun.did).toEqual(begun.did);
    const ended = app('play', ending(true));
    for (const row of ZxPages.ending(ended).rows) { row.go(); }
    expect(ended.did).toEqual(['again', 'title']);
  });
});
