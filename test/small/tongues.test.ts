import { describe, expect, it } from 'bun:test';
import { Content } from '../../src/content';
import { ItemCatalog } from '../../src/item-catalog';
import { Parley } from '../../src/parley';
import type { Fighter } from '../../src/model';

// Tongues (OR-2632): a tongue is knowledge a character holds, its people's or one learnt, and words in a fight are
// heard only in a tongue the other side speaks. The kobolds speak Draconic alone, as the SRD has them, so that a
// lizardfolk in the company can call on a beaten band of kobolds to yield where a company of humans cannot.
const c = new Content('tongues'), catalog = ItemCatalog.canon;
const kobolds = (): Fighter[] => [c.character('warrior', 'k1', 'goblins', 'kobold'),
  { ...c.character('warrior', 'k2', 'goblins', 'kobold'), hp: 0 }];
const human = () => c.character('warrior', 'h', 'fighters', 'human');

describe('tongues', () => {
  it('are a people\'s, a kind\'s, or learnt', () => {
    expect(Parley.tongues(catalog, human())).toEqual(['common']);
    expect(Parley.tongues(catalog, c.character('warrior', 'l', 'fighters', 'lizardfolk'))).toEqual(['draconic', 'common']);
    expect(Parley.tongues(catalog, kobolds()[0]!)).toEqual(['draconic']);
    expect(Parley.tongues(catalog, c.creature('dragon/red_lineage', 'd', 'goblins', 10))).toContain('draconic');
    expect(Parley.tongues(catalog, { ...human(), traits: [...human().traits ?? [], 'tongue_draconic'] }))
      .toEqual(['common', 'draconic']);
  });
  it('let a lizardfolk call on beaten kobolds to yield, where a company of humans cannot', () => {
    expect(Parley.heard(catalog, [human(), ...kobolds()], 0, false)).toBe(false);
    expect(Parley.heard(catalog, [human(), c.character('warrior', 'l', 'fighters', 'lizardfolk'), ...kobolds()], 0,
      false)).toBe(true);
    // A tongue learnt does as well as one born to.
    const taught = { ...human(), traits: [...human().traits ?? [], 'tongue_draconic'] };
    expect(Parley.heard(catalog, [taught, ...kobolds()], 0, false)).toBe(true);
    // A lizardfolk who has fallen speaks for no one.
    expect(Parley.heard(catalog, [human(), { ...c.character('warrior', 'l', 'fighters', 'lizardfolk'), hp: 0 },
      ...kobolds()], 0, false)).toBe(false);
  });
});
