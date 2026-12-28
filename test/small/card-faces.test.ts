import { describe, expect, it } from 'bun:test';
import { existsSync, readFileSync } from 'node:fs';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { CardFaces } from '../../src/paintings/card-faces';
import { ItemPlates } from '../../src/paintings/item-plates';
import { ItemCatalog } from '../../src/item-catalog';
import { CardDraw } from '../../src/creation/card-draw';
import { CreationArcana } from '../../web/engine/creation-arcana';
import { CardFace } from '../../web/reader/card-face';
import { CardWhole } from '../../web/reader/card-whole';
import faces from '../../data/arcana/faces.json';

// The tarot cards drawn as cards (OR-8188; the owner, 10 December): every card of the catalog has its face, read from
// data (an old master's painting cut as a card, or a black card's cell of the owner's pixel-art sheet), a file the page
// has; a card carried or looked at is its face (ItemPlates); creation's draw gives each card turned over its face; and
// the one treatment (CardFace) is the markup wherever a card is drawn: a card's leaf within a black border, the black
// card's pixels never smoothed, and a card that can be opened opens whole (CardWhole).
describe('the cards\' faces', () => {
  it('give every card of the catalog a face the page has', () => {
    expect(CardFaces.ids.length).toBeGreaterThanOrEqual(28);
    for (const id of CardFaces.ids) {
      const face = CardFaces.of(id);
      expect({ id, face: !!face }).toEqual({ id, face: true });
      expect({ id, src: existsSync(`web/reader/${face!.src}`) }).toEqual({ id, src: true });
      expect(!!face!.crop !== !!face!.pixel || !face!.crop).toBe(true);
    }
    // The five black cards are the owner's pixel art; every other card an old master.
    const black = faces.black.map(b => b.id);
    expect(CardFaces.ids.filter(id => CardFaces.of(id)!.pixel)).toEqual(black);
    expect(CardFaces.of('the_fool')!.src).toBe('paintings/large/jester.webp');
    expect(CardFaces.of('bonfire')!.pixel).toEqual({ w: 128, h: 200, at: 2, of: 3 });
    expect(CardFaces.of('torch')).toBeUndefined();
  });
  it('are a card carried, and a card turned over at the making', () => {
    for (const id of CardFaces.ids) {
      expect({ id, card: ItemPlates.kind(id, ItemCatalog.canon)?.card }).toEqual({ id, card: CardFaces.of(id) });
    }
    expect(ItemPlates.kind('torch', ItemCatalog.canon)?.card).toBeUndefined();
    const cards = CreationArcana.cards(), turned = new Set(cards.map(c => c.id));
    const up = CardDraw.steps({ cards }, turned)[0]!.cards.filter(c => c.face);
    expect(up.length).toBe(cards.length);
    for (const c of up) { expect({ id: c.id, src: !!c.face!.picture?.src }).toEqual({ id: c.id, src: true }); }
  });
  it('are drawn by the one treatment wherever a card shows', () => {
    const painted = renderToStaticMarkup(createElement(CardFace.View, { picture: CardFaces.of('the_fool')! }));
    expect(painted).toContain('data-card-face');
    expect(painted).toContain('class="card-leaf"');
    expect(painted).toContain('jester.webp');
    const black = renderToStaticMarkup(createElement(CardFace.View, { picture: CardFaces.of('winter')!,
      open: 'Winter' }));
    expect(black).toContain('data-pixel');
    expect(black).toContain('data-action="card-whole"');
    expect(CardFace.fit({ width: 300, height: 470 }, { w: 128, h: 200 }, 1)).toEqual({ width: 256, height: 400,
      whole: true });
    const halved = CardFace.fit({ width: 54, height: 84 }, { w: 128, h: 200 }, 1)!;
    expect([Math.round(halved.width * 3), Math.round(halved.height * 3), halved.whole]).toEqual([128, 200, false]);
    CardWhole.open(CardFaces.of('the_fool')!, 'the Fool');
    expect(renderToStaticMarkup(createElement(CardWhole.View))).toContain('aria-modal="true"');
    CardWhole.close();
    for (const f of ['web/reader/creation/draw-spread.tsx', 'web/reader/pack-grid.tsx', 'web/reader/inventory-page.tsx']) {
      expect({ f, drawn: readFileSync(f, 'utf8').includes('<CardFace.View picture=') }).toEqual({ f, drawn: true });
    }
    const css = readFileSync('web/reader/foundations.css', 'utf8');
    // Its corner the face's, within its edge (the corners' scale: DR-527).
    const within = 'calc\\(var\\(--radius-row\\) - 1px\\)';
    const leaf = new RegExp(`\\.card-face \\.card-leaf \\{[^}]*border: 3px solid #000; border-radius: ${within}`);
    expect(css).toMatch(leaf);
    expect(css).toMatch(/prefers-reduced-motion: reduce\) \{ \.card-face \.card-leaf \{ transform: none/);
  });
});
