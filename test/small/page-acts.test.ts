import { describe, expect, it } from 'bun:test';
import type { ReaderApp } from '../../web/reader/reader-app';
import type { Frame } from '../../src/creation/protocol';
import { OpeningPages, type EnginePage, type OptionsAt, type PageAct } from '../../src/creation/opening-pages';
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
  ['waiting', OpeningPages.waiting()], ['options', OpeningPages.options({ size: 'usual', rolls: 'shown' })],
  ...(['settings', 'page', 'dice', 'saves', 'more'] as const).map(at => [`options, paused, ${at}`, OpeningPages.options(
    { size: 'usual', rolls: 'shown' }, { paused: true, read: true, local: true, at })] as [string, EnginePage]),
  ['ending', EndingPage.of(ending(true))]];
// A page as each client is handed it, the opening's calls recorded as the acts they do.
const app = (phase = 'title', frame?: Frame) => {
  const did: string[] = [], call = (name: string) => (...a: unknown[]) => { did.push([name, ...a].join(' ')); };
  const page = { did, state: { phase, options: { size: 'usual', rolls: 'shown' }, ...frame ? { frame } : {} },
    props: { query: new URLSearchParams() }, setState: (p: { phase?: string; entry?: string }) => {
      did.push(p.entry ? `entry ${p.entry}` : `phase ${p.phase}`); },
    opening: { kept: () => kept, where: () => ({ kept: 's0' }), way: call('way'), anew: call('anew'),
      beginAs: call('beginAs'), again: call('again'), quit: call('quit'), title: call('title') }, engine: { request: () => Promise.resolve(null) } };
  return page as unknown as ReaderApp & { did: string[] };
};
describe('a row before play', () => {
  it('carries its act, the engine\'s, on every page before play', () => {
    expect(pages.flatMap(([at, p]) => p.rows.filter(r => !r.act?.kind).map(r => `${at}: ${r.id}`))).toEqual([]);
    const acts = (p: { rows: { act: PageAct }[] }) => p.rows.map(r => r.act);
    expect(acts(OpeningPages.title(kept))).toEqual([{ kind: 'new' }, { kind: 'continue' }]);
    // And its rail's (OR-4850): the serial (DR-393), the arenas (DR-686), Options, and the encyclopedia's first page.
    expect(acts({ rows: [...OpeningPages.title(kept).rail!] })).toEqual([{ kind: 'serial', to: 'on' },
      { kind: 'read', href: 'arenas/index.html' }, { kind: 'options' }, { kind: 'read', href: 'encyclopedia/index.html' }]);
    expect(acts(OpeningPages.begin())).toEqual([{ kind: 'begin', how: 'build' }, { kind: 'begin', how: 'set-out-now' },
      { kind: 'title' }]);
    // Options' rows turn to its parts, each part's set or open, and Back goes to where it was turned to from (OR-8546).
    const options = (at?: OptionsAt) => acts(OpeningPages.options({ size: 'usual', rolls: 'shown' },
      { paused: true, read: true, ...at ? { at } : {} }));
    expect(options()).toEqual([{ kind: 'options', at: 'settings' }, { kind: 'ball' }, { kind: 'quit' }, { kind: 'play' }]);
    expect(options('settings')).toEqual([{ kind: 'options', at: 'page' }, { kind: 'options', at: 'dice' },
      { kind: 'options', at: 'saves' }, { kind: 'options' }]);
    expect(options('page').map(a => a.kind)).toEqual(['set', 'set', 'set', 'options']);
    expect(options('dice').map(a => a.kind)).toEqual(['set', 'set', 'set', 'options']);
    expect(options('saves').map(a => a.kind)).toEqual(['file', 'export', 'read', 'options']);
    expect(acts(EndingPage.of(ending(true)))).toEqual([{ kind: 'again' }, { kind: 'title' }]);
  });
  it('sets what its act names, never what its id says', () => {
    const row = { id: 'anything', label: 'Letters', act: { kind: 'set', key: 'size', value: 'larger' } as const };
    expect(OpeningPages.set({ size: 'usual', rolls: 'shown' }, row)).toEqual({ size: 'larger', rolls: 'shown' });
  });
  it('is done by its act in both of the page\'s clients alike', () => {
    const painted = app(), zx = app();
    const title = OpeningPages.title(kept);
    // The encyclopedia's front door over the page in both (EncyclopediaOverlay), never a window of its own.
    for (const row of [...title.rows, ...title.rail!]) { PageActs.take(painted, row)(); }
    for (const row of [...ZxPages.title(zx).rows, ...ZxPages.title(zx).rail!]) { row.go(); }
    expect(painted.did).toEqual(['anew', 'way continue', 'phase serial', 'entry arenas/index.html', 'phase options',
      'entry encyclopedia/index.html']);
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
