import { describe, expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { LookbookSite } from '../../src/cli/lookbook-site';
import { FrameCensus } from '../../src/cli/frame-census';
import { Specimens } from '../../web/lookbook/specimens';
import { Elements } from '../../web/lookbook/elements';

// The lookbook (OR-543; the owner, 29 November: "nail the lookbook and some kind of way to inspect what it is we're
// building from a foundations point of view"): its rows the engine's own answers to one fixed fragment, its specimens
// drawn from them by the game's own components (never a drawing of the lookbook's), both kept fresh so that a change
// to a component or to the rows shows in doc/lookbook/specimens.html; and what does not go through the one frame
// counted by a ratchet that only falls. Written again by `bin/kyrie lookbook`.
const root = join(import.meta.dir, '../..'), read = (path: string) => readFileSync(join(root, path), 'utf8');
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
  });
  // No parallel drawing (AGENTS.md: one projection): every component a specimen draws is the game's, imported from the
  // clients' own files; and the only markup of the lookbook's own is the containers the components' stylesheets read.
  it('draws every element by the game\'s own component, by import', () => {
    for (const file of ['web/lookbook/frames.tsx', 'web/lookbook/elements.tsx']) {
      const text = read(file), drawn = [...text.matchAll(/<([A-Z]\w*)\.\w+/g)].map(m => m[1]!);
      const imported = new Map([...text.matchAll(/import \{([^}]+)\} from '([^']+)'/g)]
        .flatMap(m => m[1]!.split(',').map(n => [n.replace(/type /, '').trim(), m[2]!] as const)));
      const own = drawn.filter(c => c !== 'Elements' && !/^\.\.\/reader\//.test(imported.get(c) ?? ''));
      expect(own, `${file} draws a component not of the clients'`).toEqual([]);
      const classes = [...text.matchAll(/className="([^"]+)"/g)].flatMap(m => m[1]!.split(/\s+/));
      expect(classes.filter(c => !Elements.context.includes(c)), `${file} draws markup of its own`).toEqual([]);
    }
    // Each specimen drawn by at least one client.
    expect(Specimens.all.filter(s => !s.draw.mono && !s.draw.spec).map(s => s.id)).toEqual([]);
  });
  // The sides exchanged (OR-11337, DR-425; the owner, 25 December): a trial for the eye, and no switch of the game's
  // (DR-234). Both dresses of both pages are on one page of the lookbook; no sheet or script of the game's names it.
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
  it('counts what does not go through the one frame, and the count only falls', () => {
    const found = FrameCensus.divergences(), kept = FrameCensus.kept();
    expect(found.length, 'a page made outside the frame, or drawn by one client alone, is new: draw it by '
      + 'PageFrame.View (or both clients), or say why and hold it with bin/kyrie lookbook --census').toBeLessThanOrEqual(kept.count);
    expect(found.length, 'the census has fallen: write it with bin/kyrie lookbook').toBe(kept.count);
    // The resting scene is drawn outside the frame today: the census sees it.
    expect(found.some(d => d.at === 'web/reader/stage/world-stage.tsx')).toBe(true);
  });
});
