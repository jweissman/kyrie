import { cp, mkdir, writeFile } from 'node:fs/promises';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { createElement, type ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { SiteBuild } from './site-build';
import { FrameCensus } from './frame-census';
import { LookbookColours } from './lookbook-colours';
import { ColoursPage } from '../../web/lookbook/colours-page';
import { CompanyPage } from '../../web/lookbook/company-page';
import { SidesPage } from '../../web/lookbook/sides-page';
import { ClassicalSheet } from '../../web/lookbook/classical-sheet';
import { LookbookPage, type LookbookFacts } from '../../web/lookbook/lookbook-page';
import { Specimens } from '../../web/lookbook/specimens';
import type { LookbookRowSet } from '../../web/lookbook/lookbook-app';

// The lookbook written (OR-543): its specimens' markup, the record a change to a component shows in
// (doc/lookbook/specimens.html, held fresh by test/lookbook); and the pages published beside the handbooks
// (out/site/lookbook: the lookbook itself, a page for each specimen to be drawn in, its script and stylesheet), whose
// specimens the game's own components draw in the browser from the same rows.
export class LookbookSite {
  static readonly snapshot = 'doc/lookbook/specimens.html';
  static readonly script = 'web/lookbook/specimen-main.tsx';
  // Every specimen in every client and variant, as the game's components draw it from the rows, one after another.
  static specimens(rows: LookbookRowSet): string {
    const out = ['<!doctype html>', '<!-- The lookbook\'s specimens as the game\'s components draw them from its rows '
      + '(web/lookbook/rows.generated.json). Written by `bin/kyrie lookbook`; do not edit. -->'];
    for (const s of Specimens.all) {
      for (const d of Specimens.dresses) {
        for (const v of Specimens.pages(s)) {
          const draw = s.draw[d], at = [s.id, d, v ?? '-'].join('/');
          const variant = { ...v ? { variant: v } : {}, told: LookbookSite.quiet };
          const html = draw ? LookbookSite.drawn(rows, r => draw(r, variant)) : `<p>${s.apart?.[d] ?? ''}</p>`;
          out.push(`<section data-specimen="${at}">`, LookbookSite.even(html).replace(/></g, '>\n<'), '</section>');
        }
      }
    }
    return `${out.join('\n')}\n`;
  }
  private static quiet(): void { /* drawn once */ }
  // A drawn number to three places: the sky's lines are worked out by sines and cosines, whose last digits differ from
  // one machine to the next (CI's runner and this one, at the sixteenth place), which no reader of the record sees.
  static even(html: string): string {
    return html.replace(/-?\d+\.\d{4,}/g, n => String(Number(Number(n).toFixed(3))));
  }
  // Drawn as a page already open draws it: once, then again from the same rows anew, and kept as drawn the second
  // time, so that what a page says only the first time (the title's studio mark, the Spectrum's console booting, the
  // like) is never the record's, whatever
  // the process drew before it (the push lane draws many pages in one).
  static drawn(rows: LookbookRowSet, draw: (rows: LookbookRowSet) => ReactNode): string {
    renderToStaticMarkup(createElement('div', null, draw(structuredClone(rows))));
    return renderToStaticMarkup(createElement('div', null, draw(structuredClone(rows))));
  }
  static facts(): LookbookFacts {
    const foundations = readFileSync(join(SiteBuild.root, 'web/reader/foundations.css'), 'utf8');
    // Each token as it is first set (a narrower screen's own are set again below it).
    const type = [...new Map([...foundations.matchAll(/--type-([a-z-]+): ([^;]+);/g)].toReversed()
      .map(m => [m[1]!, m[2]!] as [string, string])).entries()].toReversed();
    return { commit: SiteBuild.commit(), divergences: FrameCensus.divergences(),
      instruments: FrameCensus.instruments(), held: FrameCensus.kept().count, type,
      grammar: LookbookSite.grammar() };
  }
  // The colour grammar as AGENTS.md rules it, and the two rulings on where an Atlas colour may stand.
  static grammar(): string[] {
    const text = readFileSync(join(SiteBuild.root, 'AGENTS.md'), 'utf8');
    const at = text.indexOf('- **Colour grammar:**'), end = text.indexOf('\n- **', at + 1);
    const bullets = text.slice(at, end).split('\n').slice(1).join('\n').split(/\n {2}- /).map(b => b.replace(/^ {2}- /, '')
      .replace(/\s+/g, ' ').trim()).filter(Boolean);
    const ruled = ['Atlas indicators belong to menu action rows alone', 'The place-mark is for physical places alone']
      .map(t => { const i = text.indexOf(`**${t}**`); return text.slice(i, text.indexOf('.', text.indexOf(')', i)) + 1); })
      .map(t => t.replace(/\*\*/g, '').replace(/\s+/g, ' '));
    return [...bullets, ...ruled];
  }
  static page(facts: LookbookFacts): string {
    return LookbookSite.document(renderToStaticMarkup(createElement(LookbookPage.View, { facts })),
      { title: 'The lookbook', base: '../', script: LookbookSite.sizing });
  }
  // The sheet of colours (OR-11375), read from the sheets as it is made.
  static colours(): string {
    const facts = LookbookColours.facts();
    return LookbookSite.document(renderToStaticMarkup(createElement(ColoursPage.View, { facts })),
      { title: 'The colours', base: '../', script: LookbookSite.sizing });
  }
  // The trial of the sides exchanged (OR-11337).
  static sides(): string {
    return LookbookSite.document(renderToStaticMarkup(createElement(SidesPage.View, { commit: SiteBuild.commit() })),
      { title: 'The sides exchanged', base: '../', script: LookbookSite.sizing });
  }
  // The classical look, three pages of it each drawn twice (OR-14112).
  static classical(): string {
    const sheet = createElement(ClassicalSheet.View, { commit: SiteBuild.commit() });
    return LookbookSite.document(renderToStaticMarkup(sheet),
      { title: 'A classical look', base: '../', script: LookbookSite.sizing });
  }
  // The company across the title, a dozen draws of it (OR-13383).
  static company(): string {
    return LookbookSite.document(renderToStaticMarkup(createElement(CompanyPage.View, { commit: SiteBuild.commit() })),
      { title: 'The company across the title', base: '../', script: LookbookSite.sizing });
  }
  // The one template, measured (DR-531): drawn in the browser by the specimens' own script, from the pages as they are.
  static template(): string {
    return LookbookSite.document('<div id="template" class="lookbook colours template"></div>',
      { title: 'The one template, measured', base: '../', script: '<script src="lookbook/lookbook.js"></script>' });
  }
  // The menu's row and three closer (OR-14111), drawn and measured in the browser by the same script.
  static rows(): string {
    return LookbookSite.document('<div id="rows" class="lookbook colours rows"></div>',
      { title: 'The menu\'s row, and three closer', base: '../', script: '<script src="lookbook/lookbook.js"></script>' });
  }
  // A page of the site's: the game's stylesheets in the game's order, the lookbook's after them, from the site's root.
  static document(body: string, at: { title: string; base: string; script: string }): string {
    const sheets = [...SiteBuild.sheets, 'lookbook/lookbook.css'].map(s => `<link rel="stylesheet" href="${s}">`).join('');
    return '<!doctype html>\n<html lang="en"><head><meta charset="utf-8"><meta name="viewport" '
      + 'content="width=device-width,initial-scale=1"><meta name="color-scheme" content="dark">'
      + `<title>${at.title}</title><base href="${at.base}">${sheets}</head>\n<body>${body}${at.script}</body></html>\n`;
  }
  // The frames set down to their columns, and each element's page as high as it is, as it says.
  static readonly sizing = '<script>(function(){function fit(){document.querySelectorAll(".lb-screen").forEach('
    + 'function(s){var w=+getComputedStyle(s).getPropertyValue("--w");s.style.setProperty("--k",s.clientWidth/w);});}'
    + 'addEventListener("resize",fit);fit();addEventListener("message",function(e){var d=e.data;if(!d||!d.lookbook)'
    + '{return;}document.querySelectorAll("iframe.lb-element").forEach(function(f){if(f.contentWindow===e.source)'
    + '{f.style.height=Math.max(60,d.height)+"px";}});});})();</script>';
  static async site(out: string) {
    const { LookbookTool } = await import('./lookbook');
    await LookbookTool.main(['--build-only']);
    await mkdir(out, { recursive: true });
    await LookbookSite.pages(out);
    await cp(join(SiteBuild.root, 'web/lookbook/lookbook.css'), join(out, 'lookbook.css'));
    await LookbookSite.bundle(out);
  }
  // The lookbook's page, its sheet of colours, its trial of the sides, and the page each specimen is drawn in.
  static async pages(out: string) {
    await writeFile(join(out, 'index.html'), LookbookSite.page(LookbookSite.facts()));
    await writeFile(join(out, 'colours.html'), LookbookSite.colours());
    await writeFile(join(out, 'sides.html'), LookbookSite.sides());
    await writeFile(join(out, 'classical.html'), LookbookSite.classical());
    await writeFile(join(out, 'classical-page.html'), LookbookSite.document('<div id="classical"></div>',
      { title: 'A classical page', base: '../', script: '<script src="lookbook/lookbook.js"></script>' }));
    await writeFile(join(out, 'fight-goes-on.html'), LookbookSite.document('<div id="fight-goes-on"></div>',
      { title: 'A fight that goes on', base: '../', script: '<script src="lookbook/lookbook.js"></script>' }));
    await writeFile(join(out, 'company.html'), LookbookSite.company());
    await writeFile(join(out, 'template.html'), LookbookSite.template());
    await writeFile(join(out, 'rows.html'), LookbookSite.rows());
    await writeFile(join(out, 'specimen.html'), LookbookSite.document('<div id="specimen"></div>',
      { title: 'A specimen', base: '../', script: '<script src="lookbook/lookbook.js"></script>' }));
  }
  // The specimens' script: the game's own components.
  static async bundle(out: string) {
    const built = await Bun.build({ entrypoints: [join(SiteBuild.root, LookbookSite.script)], target: 'browser',
      format: 'iife', outdir: out, naming: 'lookbook.js', minify: true,
      plugins: [{ name: 'single-ohm', setup: SiteBuild.singleOhm }],
      define: { 'process.env.NODE_ENV': '"production"', KYRIE_COMMIT: JSON.stringify(SiteBuild.commit()),
        KYRIE_DEV: 'false' } });
    if (!built.success) { throw new AggregateError(built.logs, 'Lookbook build failed'); }
  }
}
