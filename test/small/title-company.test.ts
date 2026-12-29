import { describe, expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import '../../web/page-boot';
import { Circuit } from '../../src/paintings/circuit';
import { TitleCompany } from '../../web/reader/title-company';
import { TitlePage } from '../../web/reader/title-page';
import { ColourCensus } from '../support/colour-census';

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
    const company = TitleCompany.drawn(), first = company[0]!.figure!, asked: string[] = [];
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
    const html = renderToStaticMarkup(createElement(TitleCompany.Standing, { company: TitleCompany.drawn() }))
      .replace(/<link [^>]*>/g, '');
    expect(html).toMatch(/^<div class="title-company" aria-hidden="true">/);
    expect([...html.matchAll(/<img [^>]*>/g)].filter(m => !m[0].includes('alt=""'))).toEqual([]);
    expect(html.match(/<img /g)).toHaveLength(TitleCompany.drawn().length);
    expect(html).not.toMatch(/<(button|a|input)\b|tabindex|data-(nav|action|tone|aspect)|--(prism|tone)/);
    expect(html.replace(/<[^>]*>/g, '')).toBe('');
    const rules = [...ColourCensus.rules(readFileSync('web/reader/together.css', 'utf8'))];
    expect(rules.find(r => r.selector === '.title-company')?.body).toContain('pointer-events: none');
  });
  it('is drawn once a visit, and begins at the left with somebody who looks left', () => {
    const company = TitleCompany.drawn();
    expect(TitleCompany.drawn()).toBe(company);
    expect(Circuit.gaze(company[0]!.id)).toBe('left');
    expect(Circuit.gaze(company.at(-1)!.id)).toBe('right');
  });
});
