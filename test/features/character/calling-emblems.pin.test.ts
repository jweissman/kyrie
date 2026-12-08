import { describe, expect, it } from 'bun:test';
import { existsSync } from 'node:fs';
import making from '../../../data/origins/making.json';
import emblems from '../../../data/paintings/emblems.json';
import { Creation } from '../../../web/engine/creation';
import { DrawnEmblems } from '../../../src/presentation/drawn-emblems';

// Feature pins: see test/features/choice/consequence.pin.test.ts. Character › The callings' emblems (the owner, 9
// December): the sheet (assets/emblems/classes.png) follows the class portraits for ancestries, three to a row:
// fighter, mage, priest; thief, bard, ranger; mystic, commoner, aristocrat. Its eighth cell, the commoner's pack, staff
// and lantern, had been cut as the mystic's; and the monk and the mystic are one calling, the monk, drawn by the
// seventh, the beads and lotus. Each name here is its cell, in both registries, so the order cannot drift again.
const sheet = ['warrior', 'mage', 'cleric', 'thief', 'bard', 'ranger', 'monk', 'commoner', 'noble'];
describe('Character › The callings\' emblems', () => {
  it('gives each name its own cell of the owner\'s sheet: the monk the beads and lotus, the commoner the pack', () => {
    const drawn = emblems.drawn.sheets.find(s => s.sheet === 'classes.png')!;
    expect([making.emblems.cells, drawn.cells]).toEqual([sheet, sheet]);
    expect(sheet.filter(id => !existsSync(`web/reader/paintings/emblems/${id}.webp`))).toEqual([]);
    expect(existsSync('web/reader/paintings/emblems/mystic.webp')).toBe(false);
    expect([DrawnEmblems.of('callings:monk')?.src, DrawnEmblems.of('callings:mystic')])
      .toEqual(['paintings/emblems/monk.webp', undefined]);
    // A calling draws its own emblem or none, never another's.
    const art = Object.fromEntries(Creation.catalog().callings.map(c => [c.id, c.art]));
    expect([art.monk, art.mystic, art.warrior]).toEqual(['emblems/monk.webp', undefined, 'emblems/warrior.webp']);
  });
});
