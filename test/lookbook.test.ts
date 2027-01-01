import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Scales } from '../web/lookbook/scales';
import { describe, expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { LookbookSite } from '../src/cli/lookbook-site';
import { FrameCensus } from '../src/cli/frame-census';
import { Spread } from '../src/paintings/spread';
import { CompanyPage } from '../web/lookbook/company-page';
import { Specimens } from '../web/lookbook/specimens';
import { Elements } from '../web/lookbook/elements';
import { EffectsInstrument } from '../web/lookbook/effects-instrument';
import { EmbersInstrument } from '../web/lookbook/embers-instrument';
import { EmberWay } from '../web/reader/ember-way';
import { Instruments } from '../web/lookbook/instruments';
import { RowsSheet } from '../web/lookbook/rows-sheet';
import { ClassicalPage, type ClassicalScene } from '../web/lookbook/classical-page';
import { ClassicalSheet } from '../web/lookbook/classical-sheet';
import { ClassicalTelling } from '../web/lookbook/classical-telling';
import type { LookbookRowSet } from '../web/lookbook/lookbook-app';

// The lookbook (OR-543; the owner, 29 November: "nail the lookbook and some kind of way to inspect what it is we're
// building from a foundations point of view"): its rows the engine's own answers to one fixed fragment, its specimens
// drawn from them by the game's own components (never a drawing of the lookbook's), both kept fresh so that a change
// to a component or to the rows shows in doc/lookbook/specimens.html; and what does not go through the one frame
// counted by a ratchet that only falls. Written again by `bin/kyrie lookbook`.
const root = join(import.meta.dir, '..'), read = (path: string) => readFileSync(join(root, path), 'utf8');
// As React writes words into a page.
const escaped = (text: string) => text.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/'/g, '&#x27;');
describe('the lookbook', () => {
  it('builds: its rows are the engine\'s answers now, and its specimens what the components draw of them now', async () => {
    // In a process of its own: what another spec of the lane left drawn (a composition, a touch screen, the hour last
    // said) is never drawn into the record.
    const run = Bun.spawn(['bun', join(root, 'bin/kyrie'), 'lookbook', '--build-only'], { cwd: root, stdout: 'pipe' });
    const said = await new Response(run.stdout).text();
    expect(await run.exited, said).toBe(0);
    expect(JSON.parse(read('web/lookbook/rows.generated.json')).frames.scene).toBeDefined();
    expect(read(LookbookSite.snapshot)).toContain('data-specimen=');
    // Its page holds every specimen, each client's page or why the client draws none.
    const page = LookbookSite.page(LookbookSite.facts());
    for (const s of Specimens.all) {
      expect(page).toContain(escaped(s.title));
      for (const d of Specimens.dresses) {
        expect(page).toContain(s.draw[d] ? Specimens.href(s, d, Specimens.pages(s)[0]) : escaped(s.apart?.[d] ?? '?'));
      }
    }
  }, 30_000);
  // No parallel drawing (AGENTS.md: one projection): every component a specimen draws is the game's, imported from the
  // clients' own files; and the only markup of the lookbook's own is the containers the components' stylesheets read.
  it('draws every element by the game\'s own component, by import', () => {
    const context = [Elements, Instruments, EmbersInstrument, EffectsInstrument].flatMap(i => i.context);
    for (const file of ['web/lookbook/frames.tsx', 'web/lookbook/elements.tsx', 'web/lookbook/instruments.tsx',
      'web/lookbook/embers-instrument.tsx', 'web/lookbook/effects-instrument.tsx']) {
      const text = read(file), drawn = [...text.matchAll(/<([A-Z]\w*)\.\w+/g)].map(m => m[1]!);
      const imported = new Map([...text.matchAll(/import \{([^}]+)\} from '([^']+)'/g)]
        .flatMap(m => m[1]!.split(',').map(n => [n.replace(/type /, '').trim(), m[2]!] as const)));
      // An instrument is held live by a component of the lookbook's (Instruments.Wheel), which draws the game's.
      const mine = ['Elements', 'Instruments', 'EmbersInstrument', 'EffectsInstrument'];
      const own = drawn.filter(c => !mine.includes(c) && !/^\.\.\/reader\//.test(imported.get(c) ?? ''));
      expect(own, `${file} draws a component not of the clients'`).toEqual([]);
      const classes = [...text.matchAll(/className="([^"]+)"/g)].flatMap(m => m[1]!.split(/\s+/));
      expect(classes.filter(c => !context.includes(c)), `${file} draws markup of its own`).toEqual([]);
    }
    // Each specimen drawn by at least one client.
    expect(Specimens.all.filter(s => !s.draw.mono && !s.draw.spec).map(s => s.id)).toEqual([]);
  });
  // The instruments (OR-13355, DR-530; the owner, 28 December: "the sky instrument in isolation, or the circular
  // carousel wheels ... with different objects/entities/glyph sets"): each alone, by the game's own component, with
  // every set it may be tried with. The wheel draws a card by its painting, else its figure, else its glyph; the sky
  // as many signs as the set has, whole, in a window or one at a time; the opened sky the moon at the age it is given.
  it('draws each instrument alone, with every set it may be tried with', () => {
    const rows = JSON.parse(read('web/lookbook/rows.generated.json')) as LookbookRowSet;
    const drawn = (id: string, variant: string) => LookbookSite.drawn(rows, r =>
      Specimens.find(id)!.draw.mono!(r, { variant, told: () => undefined }));
    const count = (html: string, mark: string) => html.split(mark).length - 1;
    const wheel = (set: string) => {
      const html = drawn('wheel', set);
      return ['class="wheel-emblem"', '<img ', 'wheel-figure', 'wheel-glyph'].map(mark => count(html, mark));
    };
    expect(wheel('callings')).toEqual([6, 6, 0, 0]);
    expect(wheel('figures')).toEqual([6, 0, 6, 0]);
    expect(wheel('glyphs')).toEqual([6, 0, 0, 6]);
    expect(wheel('signs')).toEqual([12, 0, 0, 12]);
    expect(wheel('perks')).toEqual([7, 0, 0, 7]);
    expect(wheel('two')[0]).toBe(2);
    const sky = (set: string) => {
      const html = drawn('sky', set), classes = /class="(observatory[^"]*)"/.exec(html)?.[1]?.split(' ') ?? [];
      return [count(html, 'data-sign='), classes.includes('whole'), classes.includes('inset')];
    };
    expect(sky('twelve')).toEqual([12, true, false]);
    expect(sky('window')).toEqual([12, true, true]);
    expect(sky('six')).toEqual([6, true, false]);
    expect(sky('one')).toEqual([12, false, false]);
    expect(drawn('night', 'full')).toContain('data-phase="0.5"');
    expect(drawn('night', 'quarter')).toContain('sky-sense-emblem');
    expect(drawn('night', 'dark')).not.toContain('sky-moon');
    // Every set of every instrument is on its page, a link each, and a line of what it holds under it.
    for (const s of Instruments.all) {
      expect(s.kind).toBe('instrument');
      for (const v of s.variants ?? []) { expect(drawn(s.id, v.id)).toContain('class="lookbook-readout"'); }
    }
  });
  // The embers alone and live, in the motions they may be tried in (OR-13361, DR-532; the owner, 28 December: "they
  // could scatter and become stars, or fall to become rain/meteors"): the game's one field and nothing over it, a
  // set for the fire's and one for each trial; the Spectrum's own embers in its dress; and the title's page with its
  // embers given a motion, reached from the lookbook alone. What each motion does is held headlessly
  // (test/small/ember-trials).
  it('draws the embers alone, a set for each motion they may be tried in, and the title with each', () => {
    const rows = JSON.parse(read('web/lookbook/rows.generated.json')) as LookbookRowSet, embers = Specimens.find('embers')!;
    expect(embers.variants!.map(v => v.id)).toEqual(['fire', 'stars', 'sign', 'turning', 'rain', 'meteors']);
    expect(EmbersInstrument.sets.flatMap(s => s.trial ?? []).sort()).toEqual([...EmberWay.ids].sort());
    for (const { id } of embers.variants!) {
      const html = LookbookSite.drawn(rows, r => embers.draw.mono!(r, { variant: id, told: () => undefined }));
      expect(html).toContain('<div class="motes" aria-hidden="true"><canvas></canvas></div></button>');
      expect(html).toContain(`data-set="${id}" data-motion="fire"`);
      expect(html).toContain('class="lookbook-readout"');
      expect(html.includes('disabled=""')).toBe(id === 'fire');
    }
    expect(LookbookSite.drawn(rows, r => embers.draw.spec!(r, { told: () => undefined }))).toContain('class="zx-embers"');
    const title = Specimens.find('title')!, page = LookbookSite.page(LookbookSite.facts());
    for (const motion of ['stars', 'sign', 'meteors', 'rain'] as const) {
      expect(Specimens.read(Specimens.moved(title, motion).replace(/^[^#]*/, '')).motion).toBe(motion);
      expect(page).toContain(`src="${Specimens.moved(title, motion)}"`);
    }
    expect(Specimens.read('#title/mono/-/-/-/-/lightning').motion).toBeUndefined();
    expect(read('web/lookbook/lookbook.css')).toContain('html[data-embers] .title-page[data-mode="title"] .motes');
  });
  // The ladder and the template (OR-13360, DR-531; the owner, 28 December: "from foundations to atoms all the way to
  // fully built-out templates", "exactly one page-level template"): the lookbook is read in that order, every element
  // on a rung; the three main flows are outlined side by side; and a page of its own measures where every frame puts
  // its menu, from the pages as they are drawn.
  it('is read as a ladder from the foundations to the templates, the one template measured on a page of its own', () => {
    const page = LookbookSite.page(LookbookSite.facts());
    const rungs = ['id="foundations"', 'id="palette"', 'id="type"', 'id="atoms"', 'id="organisms"', 'id="instruments"',
      'id="templates"', 'id="frame"', 'id="frames"', 'id="divergences"'].map(mark => page.indexOf(mark));
    expect(rungs.every(at => at > 0)).toBe(true);
    expect(rungs).toEqual([...rungs].sort((a, b) => a - b));
    expect(Specimens.all.filter(s => s.kind === 'element' && !s.tier).map(s => s.id)).toEqual([]);
    for (const [id, variant] of [['scene', undefined], ['talk', 'told'], ['fight', undefined]] as const) {
      expect(page).toContain(`src="${Specimens.href(Specimens.find(id)!, 'mono', variant, true)}"`);
    }
    expect(page).toContain('href="lookbook/template.html"');
    expect(LookbookSite.template()).toContain('<div id="template"');
  });
  // The sides exchanged (OR-11337, DR-425; the owner, 25 December): a trial for the eye, and no switch of the game's
  // (DR-234). Both dresses of both pages are on one page of the lookbook; no sheet or script of the game's names it.
  // The foundations' short scales (DR-535: corners, ink, shade, the dark about a word, the keys' ring, time), drawn on
  // the ladder's first rung from the page's own tokens: each one named there is defined in foundations.css.
  it('draws the foundations\' scales from the page\'s own tokens, each defined in the foundations', () => {
    const sheet = read('web/reader/foundations.css'), drawn = renderToStaticMarkup(createElement(Scales.View));
    for (const token of Scales.tokens) {
      expect({ token, defined: sheet.includes(`--${token}:`) }).toEqual({ token, defined: true });
      expect(drawn).toContain(`var(--${token})`);
    }
    expect(drawn).not.toMatch(/#[0-9a-f]{3,8}\b|rgba?\(/i);
    expect(read('web/lookbook/lookbook-page.tsx')).toContain('<Scales.View />');
  });
  it('shows the resting scene and a fight with their sides exchanged, and the game has no switch for it', () => {
    const page = LookbookSite.sides();
    for (const id of ['scene', 'fight']) {
      const s = Specimens.find(id)!;
      expect(page).toContain(`src="${Specimens.href(s, 'mono')}"`);
      expect(page).toContain(`src="${Specimens.exchanged(s)}"`);
      expect(Specimens.read(Specimens.exchanged(s).split('#')[1]!).exchanged).toBe(true);
      expect(Specimens.read(Specimens.href(s, 'mono').split('#')[1]!).exchanged).toBeUndefined();
    }
    const game = ['web/reader', 'web/compositions', 'src'].flatMap(dir =>
      [...new Bun.Glob('**/*.{ts,tsx,css}').scanSync(join(root, dir))].map(f => join(dir, f)));
    expect(game.length).toBeGreaterThan(100);
    expect(game.filter(f => /data-sides|dataset\.sides/.test(read(f)))).toEqual([]);
  });
  // The menu's row and three closer (OR-14111, DR-682): the game's own row, by the menu that draws it in play, at each
  // density in each state; how many lines of the telling the four take is measured in the window it is open in.
  it('shows the menu\'s row at four densities in every state it has, and no page of the game\'s has a density', () => {
    const rows = JSON.parse(read('web/lookbook/rows.generated.json')) as LookbookRowSet;
    const html = renderToStaticMarkup(createElement(RowsSheet.View, { rows })), parts = html.split('<section ');
    const count = (text: string, mark: string) => text.split(mark).length - 1, one = 'data-control="row"';
    const row = (id: string) => parts.find(p => p.startsWith(`data-state="${id}"`))!;
    for (const { id } of RowsSheet.densities) {
      expect(count(parts.find(p => p.startsWith(`data-density="${id}"`))!, 'led-act')).toBe(4);
      for (const s of RowsSheet.shown) { expect(row(s.id)).toContain(`data-density="${id}"`); }
    }
    expect(RowsSheet.shown.map(s => s.id)).toEqual(['neutral', 'keyed', 'lit', 'taken', 'shut', 'aside', 'cost', 'figure']);
    // Each says what it is in words: why it is shut, what it risks, what it costs.
    expect([count(row('shut'), 'The cellar hatch is barred from below.'), count(row('shut'), 'aria-disabled="true"')]).toEqual([4, 4]);
    for (const [id, said] of [['aside', 'an even chance'], ['cost', '3 coin']]) { expect(row(id!)).toContain(said!); }
    expect([count(row('figure'), 'row-figure'), count(row('figure'), one)]).toEqual([4, 4]);
    expect([RowsSheet.lines(208, 28), RowsSheet.lines(112, 28)]).toEqual([7.4, 4]);
    // Under a finger no row is lower than 44 px.
    const touched = /@media \(max-width: 600px\), \(any-pointer: coarse\) \{([^@]+)/.exec(read('web/lookbook/lookbook.css'))![1]!;
    expect([...touched.matchAll(/--choice-h: (\d+)px/g)].map(m => Number(m[1]))).toEqual([44, 44]);
    expect(LookbookSite.page(LookbookSite.facts())).toContain('href="lookbook/rows.html"');
    const game = ['web/reader', 'web/compositions', 'src'].flatMap(dir =>
      [...new Bun.Glob('**/*.{ts,tsx,css}').scanSync(join(root, dir))].map(f => join(dir, f)));
    expect(game.filter(f => /data-density|dataset\.density/.test(read(f)))).toEqual([]);
  });
  // The company across the title (OR-13383, DR-537), the game's own page, the owner's five among draws of every kind.
  it('shows draws of the title\'s company of every kind, each named by who looks where', () => {
    const page = LookbookSite.company(), title = Specimens.find('title')!;
    expect(CompanyPage.draws.length).toBe(4 + Spread.every.length * CompanyPage.each);
    for (const { id, company } of CompanyPage.draws) {
      const at = Specimens.accompanied(title, id);
      expect(page.split(`src="${at}"`).length - 1).toBe(CompanyPage.sizes.length);
      expect(Specimens.read(at.split('#')[1]!)).toMatchObject({ id: 'title', dress: 'mono', company: id });
      expect(CompanyPage.faces(id)!.company.map(f => f.id)).toEqual([...company]);
    }
    expect(page).toContain('Andromache (left), General (viewer), Green Knight (viewer), Courage (right), Atalanta (right)');
  });
  it('counts what does not go through the one frame, and the count only falls', () => {
    const found = FrameCensus.divergences(), kept = FrameCensus.kept();
    expect(found.length, 'a page made outside the frame, or drawn by one client alone, is new: draw it by '
      + 'PageFrame.View (or both clients), or say why and hold it with bin/kyrie lookbook --census').toBeLessThanOrEqual(kept.count);
    expect(found.length, 'the census has fallen: write it with bin/kyrie lookbook').toBe(kept.count);
    // An instrument a client may leave is no divergence: listed apart, and none of the count.
    expect(FrameCensus.instruments().map(d => d.at)).toEqual(['lookbook:wheel', 'lookbook:sky', 'lookbook:night',
      'lookbook:effects']);
    expect(found.filter(d => FrameCensus.instruments().some(i => i.at === d.at))).toEqual([]);
    // The resting scene is drawn outside the frame today: the census sees it.
    expect(found.some(d => d.at === 'web/reader/stage/world-stage.tsx')).toBe(true);
  });
});
// A classical look (OR-14112, DR-682): a place, a talk and a hall by the game's own page from the engine's own rows, in
// a dress of the lookbook's sheet alone. What a reader is told is as in play: the rows are buttons of the one labelled
// menu, after what is told, four at the most.
describe('the classical look, a trial', () => {
  it('draws a place, a talk and a hall, each with its choices marked and bare, from the engine\'s rows', () => {
    // Read here, and not as the file is loaded, before the first spec has made it (OR-14222's job has nothing built).
    const rows = JSON.parse(read('web/lookbook/rows.generated.json')) as LookbookRowSet;
    const page = LookbookSite.classical(), drawn = (scene: ClassicalScene) => LookbookSite.drawn(rows,
      r => createElement(ClassicalPage.Drawn, { rows: r, scene }));
    for (const scene of ClassicalPage.scenes) {
      for (const choices of ['marked', 'bare'] as const) {
        const at = ClassicalPage.href(scene, choices);
        expect(page.split(`src="${at}"`).length - 1).toBe(ClassicalSheet.sizes.length);
        expect(ClassicalPage.read(at.split('#')[1]!)).toMatchObject({ scene, choices });
      }
      const html = drawn(scene), menu = html.slice(html.indexOf('data-menu="true"'));
      const lines = [...menu.matchAll(/<button[^>]*class="[^"]*choice-row/g)];
      expect(lines.length).toBeGreaterThan(2);
      expect(lines.length).toBeLessThanOrEqual(4);
      expect(html.indexOf('data-slot="narrative"')).toBeLessThan(html.indexOf('data-menu="true"'));
      expect(html).toMatch(/<ol[^>]*aria-label="What (you could do now|you might say to Warryn)"/);
    }
    expect(drawn('hall')).toContain('<div aria-hidden="true"><div class="lb-hall lb-foes">');
    expect(LookbookSite.page(LookbookSite.facts())).toContain('href="lookbook/classical.html"');
    expect(LookbookSite.page(LookbookSite.facts())).toContain('href="lookbook/fight-goes-on.html"');
  });
  it('goes round its lines by the arrows, and keeps a finger\'s height but by a mouse; the game has no switch for it', () => {
    expect([ClassicalPage.next(0, -1, 4), ClassicalPage.next(3, 1, 4), ClassicalPage.next(1, 1, 4)]).toEqual([3, 0, 2]);
    // A long telling is broken between two sentences, and never inside one.
    expect(ClassicalTelling.split('‘Is it far?’ he says. You ask Mr. Pryce!  The cart is 2.5 m long')).toEqual(
      ['‘Is it far?’ he says. ', 'You ask Mr. Pryce!  ', 'The cart is 2.5 m long']);
    const sheet = read('web/lookbook/lookbook.css'), dress = sheet.slice(sheet.indexOf('A classical look, a trial'));
    const [touched, mouse] = dress.split('@media (min-width: 601px) and (pointer: fine) and (not (any-pointer: coarse)) {');
    expect([/--choice-h: ([^;]+)/.exec(touched!)![1], /--choice-h: ([^;]+)/.exec(mouse!)![1]]).toEqual(['44px', '1lh']);
    const game = ['web/reader', 'web/compositions', 'src'].flatMap(dir =>
      [...new Bun.Glob('**/*.{ts,tsx,css}').scanSync(join(root, dir))].map(f => join(dir, f)));
    expect(game.filter(f => /data-look=|dataset\.look\b/.test(read(f)))).toEqual([]);
  });
});
