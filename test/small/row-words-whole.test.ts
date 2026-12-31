import { describe, expect, it } from 'bun:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { TalkStage } from '../../web/reader/stage/talk-stage';
import type { Choice } from '../../src/presentation/choice-list';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { ColourCensus } from '../support/colour-census';
import { RowDepths } from '../../scripts/row-depths';
import type { Question } from '../../src/frame/talk-question';

// A row's words are never cut short (the owner's play, 27 November, OR-1681: "three blue items that are all
// conversation options … I can't tell what any of them actually are because they're cut off"), and never broken onto a
// second line (the owner's playtest, 13 December, OR-8558: a title on two lines unreadable on a client narrower than
// the page; OR-8485: a row grown taller than the others). The engine gives words that hold a row's one line
// (RowDepth.line: its intent on a phone, its title where there is room; the census over the golden walk:
// test/label-length-walk), and only what a row says of itself beside them (an aside, why it is shut, what it risks)
// gives way, whole or not at all (RowAside).
// The page's style sheets read, as the colour grammar reads them: no rule on a row's words cuts them to "…" or clamps
// them, the one rule on them holds them to one line, and no row is made taller for a second.
const sheets = readdirSync(ColourCensus.dir).filter(f => f.endsWith('.css'))
  .map(f => [f, ColourCensus.strip(readFileSync(join(ColourCensus.dir, f), 'utf8'))] as const);
// Every rule, its selector and its body, with the @media blocks opened.
const rules = sheets.flatMap(([f, css]) => [...css.replace(/@media[^{]*\{/g, '').matchAll(/([^{}]+)\{([^{}]*)\}/g)]
  .map(m => ({ f, selector: m[1]!.trim(), body: m[2]! })));
const cut = /text-overflow:\s*ellipsis|line-clamp/;
describe('a row\'s words', () => {
  it('counts intents ending on an object pronoun in the row-depth census', () => {
    const census = new RowDepths();
    census.take({ place: { depths: {
      first: { title: 'Ask about you', intent: 'Ask about you' },
      second: { title: 'Let them by', intent: 'Let them by' },
      third: { title: 'Talk to him', intent: 'Talk to him' },
    } } } as unknown as Question);
    expect(census.read().pronounEnds).toEqual(['Ask about you', 'Talk to him']);
  });
  it('are cut short by no rule, at any width', () => {
    expect(rules.filter(r => /\.row-label(?![-\w])(?!\s*(small|>|\.))/.test(r.selector) && cut.test(r.body))
      .map(r => `${r.f}: ${r.selector}`)).toEqual([]);
  });
  it('hold one line, the row one height at every width (OR-8558, OR-8485)', () => {
    const row = rules.filter(r => /\.choice-row\.choice-row\s*$/.test(r.selector.split(',').at(-1)!)
      && /all:\s*unset/.test(r.body));
    expect(row.length).toBe(1);
    expect(row[0]!.body).toMatch(/min-height:\s*var\(--choice-h\)/);
    expect(row[0]!.body).toMatch(/flex-wrap:\s*nowrap/);
    // But for the painted place's own rows (place.css), whose words go on to a second line where the engine's shortest
    // do not fit one, and are never cut (OR-13798; test/small/place-pane).
    const label = rules.filter(r => r.f !== 'place.css' && /\.choice-row\.choice-row > \.row-label\s*$/.test(r.selector)
      && /white-space/.test(r.body));
    expect(label.map(r => /white-space:\s*nowrap/.test(r.body))).toEqual([true]);
    // No width's rule lets them take a second line, nor makes a row's height room for one (a phone's had been 56 px).
    expect(rules.filter(r => /\.row-label/.test(r.selector) && /line-height/.test(r.body)
      && /choice-row/.test(r.selector)).map(r => r.selector)).toEqual([]);
    expect(rules.filter(r => /--choice-h:\s*56px/.test(r.body))
      .map(r => `${r.f}: ${r.selector}`)).toEqual([]);
  });
  // Who told of a question, and that it was asked already, had been part of its words, and cut with them on a phone
  // ("· aske"): they are its aside, dropped whole where there is no room, and never say again what its words say.
  it('leave who told of a question, and that it was asked, to its aside', () => {
    const draw = { index: new Map(), open: new Set(), app: { state: {}, numbered: new Map() } } as unknown as
      Parameters<typeof TalkStage.Reply>[0]['draw'];
    const drawn = (label: string, asked: boolean, again = false) => {
      const choice = { id: 'a', label, command: 'ask(a)', note: 'Gosse told you', again } as unknown as Choice;
      const html = renderToStaticMarkup(createElement(TalkStage.Reply, { choice, draw, asked }));
      return [/row-label"[^>]*>(.*?)<\/span><\/span>/s.exec(html)?.[1]?.replace(/<[^>]+>/g, ''),
        /row-aside"[^>]*>(.*?)<\/span>/s.exec(html)?.[1]];
    };
    expect(drawn('Ask Hepzibah about Lem', true)).toEqual(['Ask Hepzibah about Lem', '· Gosse told you · asked']);
    expect(drawn('Ask Hepzibah again about Lem', true, true)).toEqual(['Ask Hepzibah again about Lem', '· Gosse told you']);
    expect(drawn('Ask Hepzibah about Lem', false)).toEqual(['Ask Hepzibah about Lem', '· Gosse told you']);
  });
});
