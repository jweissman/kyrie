import { describe, expect, test } from 'bun:test';
import { Globe, type Globed, type Stain } from '../../web/effects/spells/globe';
import { GlobeShape } from '../../web/effects/spells/globe-shape';

// A globe of leaded panes that people walk through and spells die on (DR-735, OR-14363), by what is told of it alone.
class Ball {
  static of(more: Partial<Globed> = {}): Globed {
    return { key: 'globe', at: [10, 20], far: 2, clear: 1, rises: 1, stains: [], ...more };
  }
  static stain(since: number, way = 1): Stain { return { key: `${way}`, at: [way, 0.5], colour: [1, 0.4, 0.1], since }; }
  static panes(one: Globed): number { return Globe.at(one).among.filter(p => p.of === 'globePane').length; }
}

describe('a globe of invulnerability', () => {
  test('is made of panes that meet, each found again from its own middle', () => {
    for (const of of GlobeShape.all) { expect(GlobeShape.of(GlobeShape.middle(of))).toEqual(of); }
    expect(GlobeShape.of([-0.1, 0.2])).toEqual(GlobeShape.of([2 * Math.PI - 0.1, 0.2]));
  });
  test('has one side behind whoever stands in it and the other before them', () => {
    const rows = Globe.at(Ball.of()).among.map(p => p.row);
    expect(rows).toEqual([18, 22]);
  });
  test('keeps the colour of a spell in the pane that it struck, for some seconds', () => {
    const at = [0.1, 3, Globe.lasts.stains + 0.1].map(since => Ball.panes(Ball.of({ stains: [Ball.stain(since)] })));
    expect(at).toEqual([1, 1, 0]);
    const [stained] = Globe.at(Ball.of({ stains: [Ball.stain(3)] })).among.filter(p => p.of === 'globePane');
    expect(stained!.form.slice(2)).toEqual([...GlobeShape.of([1, 0.5])]);
    expect(stained!.turned!.slice(0, 3)).toEqual([1, 0.4, 0.1]);
  });
  test('breaks into its panes, those with a colour keeping it, and is then gone', () => {
    const stains = [Ball.stain(3)], all = Globe.at(Ball.of({ stains, broke: 0.1 })).among;
    expect(all.length).toBeGreaterThanOrEqual(GlobeShape.all.length);
    expect(all.some(p => p.of === 'globeBody')).toBe(false);
    expect(all.filter(p => p.turned![0] === 1).length).toBe(1);
    expect(Globe.at(Ball.of({ stains, broke: Globe.lasts.breaks + 0.01 })).among).toEqual([]);
  });
});
