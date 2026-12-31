import { describe, expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import '../../web/page-boot';
import { Spread } from '../../src/paintings/spread';
import { Oracle } from '../../src/presentation/oracle';
import { OptionsPage } from '../../web/reader/options-page';
import { TitleCompany } from '../../web/reader/title-company';
import { TitlePage } from '../../web/reader/title-page';
import { ColourCensus } from '../support/colour-census';

// The title's ways in are the engine's (OR-300, OR-1072, OR-4850): with nothing kept, New Game alone, and no row
// carries an icon; Options and the encyclopedia are its rail's marks, apart from the rows. In a game, the encyclopedia
// is Options' row, still marked at its left in the knowledge blue and with no icon (the owner, 18 November, OR-86:
// "there shouldn't be icons for the encyclopedia; I just meant the left atlas-indicator should be blue").
describe("the title's ways in", () => {
  const opening = { way: () => undefined, kept: () => undefined };
  const app = { state: {}, props: { query: new URLSearchParams() }, opening } as never;
  const html = renderToStaticMarkup(createElement(TitlePage.View, { app }));
  it('offers New Game alone as a way in with nothing kept, the serial, the arenas, Options and the encyclopedia on its rail', () => {
    const menu = /<nav class="title-menu[^"]*"[^>]*>(.*?)<\/nav>/s.exec(html)?.[1] ?? '';
    expect([...menu.matchAll(/data-action="([^"]+)"/g)].map(m => m[1])).toEqual(['begin']);
    const rail = /<nav class="title-rail"[^>]*>(.*?)<\/nav>/s.exec(html)?.[1] ?? '';
    expect([...rail.matchAll(/data-action="([^"]+)"/g)].map(m => m[1])).toEqual(['serial', 'arenas', 'options', 'encyclopedia']);
    expect(menu).toContain('>New Game<');
    // No row carries an icon (the studio's emblem beside the name is the heading's, not a row's).
    expect([...menu.matchAll(/<li>.*?<\/li>/gs)].some(m => m[0].includes('<svg'))).toBe(false);
  });
  // Once earned, in a game paused, by a library stood in (compactification, OR-1243); never a row of the title.
  it('keeps the encyclopedia in Options, marked in the knowledge blue at its left, with no icon', () => {
    const options = renderToStaticMarkup(createElement(OptionsPage.View, { app: { state: { options: { size: 'usual',
      rolls: 'shown' }, optionsAt: 'more', frame: { screen: { surfaces: ['the_encyclopedia'] } } },
    props: { query: new URLSearchParams() } } as never }));
    const row = /<a [^>]*data-action="encyclopedia"[^>]*>(.*?)<\/a>/.exec(options)?.[1] ?? '';
    expect(row).toMatch(/^<i class="prism-bar row-mark" style="--prism:var\(--tone-blue\)"/);
    expect(row).not.toContain('<svg');
    // On the title, only its book on the rail: no row of it, and no link opening it apart (OR-2514, OR-4850).
    expect(html).not.toContain('href="encyclopedia/');
    expect(html.match(/class="choice-row[^"]*"[^>]*data-action="encyclopedia"/)).toBeNull();
  });
});

// The company across the title (DR-537, OR-13383): behind the name, never waited for, a picture and nothing else.
describe('the company across the title', () => {
  const app = { state: { phase: 'title', options: {} }, props: { query: new URLSearchParams() },
    opening: { way: () => undefined, kept: () => undefined } } as never;
  it('is not waited for: the name and New Game are the title before any picture has come', () => {
    const html = renderToStaticMarkup(createElement(TitlePage.View, { app }));
    expect(html).toContain('>westernesse.<');
    expect(html).toContain('>New Game<');
    expect(html).not.toMatch(/<img|title-company/);
  });
  it('stands there only when every one of them has come: one that fails leaves the title as it was', async () => {
    const { company } = TitleCompany.drawn(), first = company[0]!.figure!, asked: string[] = [];
    const had = (fails?: string) => (src: string) => {
      asked.push(src);
      return src === fails ? Promise.reject(new Error(src)) : Promise.resolve();
    };
    expect(await TitleCompany.fetched(company, had())).toBe(true);
    expect(asked).toEqual(company.map(f => f.figure!));
    expect(await TitleCompany.fetched(company, had(first))).toBe(false);
    expect(await TitleCompany.fetched([], had())).toBe(false);
  });
  it('takes no press and says nothing', () => {
    // (Drawn to a string, an image is asked for in a link before it, which no page has.)
    const html = renderToStaticMarkup(createElement(TitleCompany.Standing, { company: TitleCompany.drawn().company }))
      .replace(/<link [^>]*>/g, '');
    expect(html).toMatch(/^<div class="title-company" aria-hidden="true">/);
    expect([...html.matchAll(/<img [^>]*>/g)].filter(m => !m[0].includes('alt=""'))).toEqual([]);
    expect(html.match(/<img /g)).toHaveLength(TitleCompany.drawn().company.length);
    expect(html).not.toMatch(/<(button|a|input)\b|tabindex|data-(nav|action|tone|aspect)|--(prism|tone)/);
    expect(html.replace(/<[^>]*>/g, '')).toBe('');
    const rules = [...ColourCensus.rules(readFileSync('web/reader/together.css', 'utf8'))];
    expect(rules.find(r => r.selector === '.title-company')?.body).toContain('pointer-events: none');
  });
  it('is drawn once a visit, and begins at the left with somebody who looks left', () => {
    const drawn = TitleCompany.drawn(), { company } = drawn;
    expect(TitleCompany.drawn()).toBe(drawn);
    expect(Spread.gaze(company[0]!.id)).toBe('left');
    expect(Spread.gaze(company.at(-1)!.id)).toBe('right');
  });
  // (The owner, 29 December, DR-610: "it would be nice to show the spread you got (just the titles) in the oracle".)
  it('is told by the oracle, by what drew it and what each picture is called, once they have come', () => {
    const report = Oracle.of({ commit: 'c', stamp: 's' }), page = { viewport: '1×1', agent: 'a' };
    const title = { by: 'hue', called: ['sitting-bradamante', 'sitting-green-knight', 'sitting-lady-of-the-lake'].map(id => Spread.called(id)) };
    expect(Oracle.text(report, { ...page, title })).toContain('title by hue: Bradamante, Green Knight, Lady of the Lake\n');
    expect(TitleCompany.stood()).toBeUndefined();
    expect(Oracle.text(report, page)).not.toContain('title');
  });
});
