import { beforeAll, describe, expect, it } from 'bun:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { AimNamed } from '../../src/presentation/aim-named';
import { AimSaid } from '../../src/presentation/aim-said';
import { Typography } from '../../src/presentation/typography';
import { KnownEntry } from '../../src/creation/known-entry';
import { PartyAside } from '../../src/creation/party-aside';
import { MenuTree } from '../../src/frame/menu-tree';
import type { Frame } from '../../src/creation/protocol';
import type { Screen } from '../../src/presentation/screen-types';
import { AsideView } from '../../web/reader/aside-view';
import { EncyclopediaOverlay } from '../../web/reader/encyclopedia-overlay';
import type { ReaderApp } from '../../web/reader/reader-app';
import { Tiny } from '../support/tiny';

// The aim followed is plain to read, and whom and where it names are links into the encyclopedia (OR-11378; the owner,
// 25 December: ""Your aim" is currently underlined which looks gross and unreadable; but it's rather the specific
// _elements_ (places, faces, important events) that should be underlined and made hyperlinks into the encyclopedia …
// ("view in journal" next to Your aim perhaps)"). The engine says which words are a link and to whom or where
// (AimNamed), and makes the page each opens (KnownEntry); a client draws both and finds no name itself.
const town = `
  Place elmham "Elmham" is settlement at 0, 0.
  Place square "the market square" is room within elmham at 0, 0 outdoors.
  Place mill "Dunmill" is room at 4, 0 outdoors.
  Passage road "the mill road" is path between square and mill.
  Company party "You" of 1 at square.
  Person owain "Owain" at square { Role "a drover". Ancestry human. Peaceable. Pronouns he. }
  Objective head when true toward mill "Ask {owain} at Elmham what he saw at {mill}, and go to {mill}. Be back by dark.".
  Goal false.`;
let t: Tiny, frame: Frame, screen: Screen;
beforeAll(async () => {
  t = await Tiny.start(town, { horizon: ['probing', 'inhabitants'], pages: true });
  await t.perform('follow:t__head');
  frame = MenuTree.framed({ screen: t.screen, leaf: t.leaf } as unknown as Frame);
  screen = frame.screen;
}, 20000);
const aim = () => screen.aims!.find(a => a.followed)!;
const app = (state: object = {}, set: unknown[] = []) => ({
  state: { phase: 'play', frame, aside: 'play', options: {}, open: [], ...state }, menu: { choices: [] },
  props: { query: new URLSearchParams() }, setState: (s: unknown) => set.push(s), choose: () => undefined,
  show: () => undefined, opening: { kept: () => undefined, where: () => ({}) } }) as unknown as ReaderApp;
const at = (more: Partial<Screen>) => ({ ...frame, screen: { ...screen, ...more } }) as Frame;

describe('what the aim followed names', () => {
  it('is linked by the engine where it is first named, by what the aim refers to, its words the same', () => {
    expect(Typography.plain(aim().linked!)).toBe(aim().text);
    // Owain and the mill by its references, with the words said of a stranger (AimWords) plain beside him; the square
    // he keeps and the town, which the text has written out, by what the aim is known to be about.
    expect(aim().linked).toBe('Ask [[Owain|#known:t__owain]], a drover at [[the market square|#known:t__square]], '
      + 'at [[Elmham|#known:t__elmham]] what he saw at [[Dunmill|#known:t__mill]], and go to Dunmill. Be back by dark.');
    expect(new Map(aim().names!.map(n => [n.id, `${n.kind}: ${n.name}`]))).toEqual(new Map([
      ['t__owain', 'person: Owain, a drover'], ['t__mill', 'place: Dunmill'], ['t__square', 'place: the market square'],
      ['t__elmham', 'place: Elmham']]));
  });
  it('is linked in as much of the aim as the aside has room for, and nowhere the words would come out otherwise', () => {
    const short = AimSaid.roomy(screen, 20)!, held = aim();
    expect(Typography.plain(short.linked!)).toBe(short.text);
    expect(short.text).not.toContain('Be back');
    const other = { ...held, linked: held.linked!.replace('Ask', 'Beg') };
    expect(AimSaid.roomy({ ...screen, aims: [other] })!.linked).toBeUndefined();
  });
  it('is drawn as links in plain words, the way to the journal its own words beside the label', () => {
    const html = renderToStaticMarkup(createElement(AsideView.View, { app: app({ frame: at({ surfaces: ['the_journal'] }) }) }));
    const said = /<section class="aside-aim".*?<\/section>/.exec(html)![0];
    expect([...said.matchAll(/<a class="wikilink" href="([^"]+)">([^<]+)</g)].map(m => [m[1], m[2]])).toEqual([
      ['#known:t__owain', 'Owain'], ['#known:t__square', 'the market square'], ['#known:t__elmham', 'Elmham'],
      ['#known:t__mill', 'Dunmill']]);
    // The aim's words are in no control: the one button of the section is the way to the journal.
    expect([...said.matchAll(/<button[\s\S]*?<\/button>/g)].map(m => m[0].replace(/<[^>]*>/g, ''))).toEqual(['View in journal']);
    // A client that prints says the words alone.
    expect(PartyAside.lines(PartyAside.of(frame)).find(l => l.startsWith('Your aim'))).toBe(`Your aim: ${aim().text}`);
  });
  it('is words alone in the dark and in a fight, where no page is read', () => {
    expect(PartyAside.of(at({ dark: true })).aim).toEqual({ label: 'Your aim', text: aim().text });
    expect(PartyAside.of({ ...frame, combat: { allies: [] } } as unknown as Frame).aim?.linked).toBeUndefined();
  });
});

describe('the page of someone or somewhere the company knows of', () => {
  it('says who they are, what is known of them and the aim that names them, and goes back to the place', () => {
    const owain = KnownEntry.page(screen, AimNamed.href('t__owain'), {} as never)!;
    expect(owain).toMatchObject({ ask: 'Owain', back: 'out', leaf: { kind: 'A drover', entry: { facts: [['Where', 'Here, with you']],
      text: [{ heading: 'Your aim', text: aim().text }] } } });
    expect(owain.rows.map(r => [r.label, r.act.kind])).toEqual([['Back to the market square', 'play']]);
    const known = { text: 'Owain came down with ten head.', how: 'Agnes told you', kind: 'reported' as const,
      about: [{ id: 't__owain', name: 'Owain, a drover', kind: 'person' as const }] };
    expect(KnownEntry.page({ ...screen, knowledge: [known] }, '#known:t__owain', {} as never)!.leaf!.entry.text![0])
      .toEqual({ heading: 'What you know', text: 'Owain came down with ten head. (Agnes told you.)' });
    // On the books' own paper, in either client.
    expect(owain.hints.theme).toBe('books');
    expect(KnownEntry.page(screen, '#known:t__elmham', {} as never)!.leaf!.entry.facts).toEqual([['You', 'are here now']]);
    // Of nobody the company knows, none.
    expect(KnownEntry.page(screen, '#known:t__nobody', {} as never)).toBeUndefined();
  });
  it('is opened over the game from the words that name them, and drawn on the books\' paper', () => {
    const set: unknown[] = [], pressed = { getAttribute: () => '#known:t__mill',
      closest: (sel: string) => sel.includes('#known:') ? pressed : null };
    // Pressed in the aside, which stands beside the shell and catches its own links.
    const aside = AsideView.framed(app({}, set), { name: 'The party', over: false }, null);
    aside.props.onClickCapture({ target: pressed, preventDefault: () => undefined });
    expect(set).toEqual([{ entry: '#known:t__mill' }]);
    // Where the aside covers the page (a phone), it is put away, so that the entry is seen; beside it, it stays.
    let away = 0;
    const link = { closest: (sel: string) => sel.includes('a[href]') ? {} : null } as unknown as EventTarget;
    const on = { aside: () => { away++; } } as unknown as ReaderApp;
    for (const over of [false, true]) { AsideView.taken(on, over, { target: link }); }
    expect(away).toBe(1);
    const html = renderToStaticMarkup(createElement(EncyclopediaOverlay.View, { app: app({ entry: '#known:t__mill' }) }));
    expect(html).toContain('role="dialog"');
    expect(html).toContain('data-books');
    expect(html).toContain('Dunmill</h1>');
    expect(html).toContain('Back to the market square');
    expect(html).not.toContain('<iframe');
  });
});
