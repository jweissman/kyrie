import { describe, expect, it } from 'bun:test';
import { PageTemplateCensus } from '../../scripts/page-template-census';

// The page template's census (OR-8298): the rules of the page's stylesheets that place a part by a page's own class
// at a size, counted, the count held by its ratchet (ratchets.json: page-template.placements), which only falls as
// pages move onto the one frame's grid (scripts/page-template-census.ts).
describe('the page template\'s census', () => {
  it('places no more parts by a page\'s own class at a size than it did', () => {
    const kept = PageTemplateCensus.kept();
    expect(kept).toBeDefined();
    expect(PageTemplateCensus.census().length).toBeLessThanOrEqual(kept!);
  });
  it('counts a rule that places by a page\'s class inside a size, and not one outside a size or placing nothing', () => {
    const css = '.fight .moves { padding: 0 } @media (max-width: 600px) { .fight .moves { margin-bottom: 8px; '
      + 'color: red } .fight .x { color: red } .shell .y { top: 0 } }';
    expect(PageTemplateCensus.of('x.css', css).map(p => [p.selector, p.properties]))
      .toEqual([['.fight .moves', ['margin-bottom']]]);
  });
});
