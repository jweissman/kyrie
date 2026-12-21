import { describe, expect, it } from 'bun:test';
import { existsSync, readFileSync } from 'node:fs';
import faces from '../../data/arcana/faces.json';
import table from '../../data/generation/town/neighbours.kyrt' with { type: 'text' };
import rules from '../../data/rules/arcana.kyr' with { type: 'text' };

// The arcana's faces (data/arcana/faces.json; doc/design/arcana-2026-11-29.md (archived: docs-prune-2026-12-28)): the
// twenty-two major arcana in their
// order, each an old master's painting the page has (web/reader/paintings/<painting>.webp), cropped as a card within
// the painting, its meaning upright and reversed and its game effect stated; the rituals and events the same, an effect
// each; and the reading at the window table says the major arcana by the catalog's own names and meanings.
describe('the arcana\'s faces', () => {
  it('number the major arcana nought to twenty-one, each a painting the page has, cropped within it', () => {
    expect(faces.major.map(m => m.n)).toEqual([...Array(22).keys()]);
    for (const card of [...faces.major, ...faces.rituals, ...faces.events]) {
      expect({ card: card.id, painted: existsSync(`web/reader/paintings/${card.painting}.webp`) })
        .toEqual({ card: card.id, painted: true });
      const { x, y, w, h } = card.crop;
      expect(x >= 0 && y >= 0 && w > 0 && h > 0 && x + w <= 1.001 && y + h <= 1.001).toBe(true);
      expect(card.effect.length).toBeGreaterThan(10);
    }
    expect(faces.major.every(m => m.upright && m.reversed)).toBe(true);
    expect(faces.black.map(b => b.id)).toEqual(['masked_heart', 'horned_bride', 'bonfire', 'aphrodite', 'winter']);
  });
  it('are read at the window table by their own names and meanings, the Fool kept apart', () => {
    const cap = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);
    for (const m of faces.major.filter(x => x.n >= 1)) {
      const said = [`Entity face_${m.id}: arcanumface "${m.name}". Initially Set faceNumber(face_${m.id}) to ${m.n}.`,
        `Entity means_${m.id}: fact "${cap(m.upright)}.".`, `Entity turned_${m.id}: fact "${cap(m.reversed)}.".`];
      expect({ card: m.name, read: said.every(x => rules.includes(x)) }).toEqual({ card: m.name, read: true });
    }
    expect(rules).not.toContain('face_fool');
    expect(table).toContain('faceNumber(?f) == {t}_past(party)');
    expect(readFileSync('data/catalog/items/arcana.json', 'utf8')).toContain('"the_fool"');
  });
});
