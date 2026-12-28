import { describe, expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import { Glob } from 'bun';
import { CompanionRows } from '../../../src/creation/companion-rows';
import type { Catalog, Member } from '../../../src/creation/protocol';
import { ColourCensus } from '../../support/colour-census';

// Feature pins: see test/features/choice/consequence.pin.test.ts. Interface › Type and affordance on the paper (an
// external design review of 1 December, weighed by the lead, OR-5144 and OR-5145): a companion is changed by the
// engine's rows, never the page's own selects ("the page invents no controls"); the paper's words in one strict scale
// of four sizes and read at a measure of 45 to 75 characters; the paper a faint grain, never a glow; and in creation
// the one chosen told apart from the one considered.
const folio = readFileSync('web/reader/folio.css', 'utf8'), rules = [...ColourCensus.rules(folio)];
describe('Interface › Type and affordance on the paper', () => {
  it('changes a companion by the engine\'s rows, each naming what it changes and to what, and no select', async () => {
    for await (const f of new Glob('web/reader/**/*.tsx').scan('.')) {
      expect([f, /<select\b/.test(await Bun.file(f).text())]).toEqual([f, false]);
    }
    const catalog = { ancestries: [{ id: 'human', name: 'Human' }, { id: 'elf', name: 'Elf' }],
      callings: [{ id: 'warrior', name: 'Warrior', specializations: [] }],
      backgrounds: [{ id: 'trader', name: 'Trader', kind: 'trade' }] } as unknown as Catalog;
    const rows = CompanionRows.of(catalog, { name: 'Elen', raceId: 'elf', classId: 'warrior' } as Member);
    expect(rows.map(r => [r.label, r.next])).toEqual([['Ancestry: Elf', 'human'], ['Calling: Warrior', 'warrior'],
      ['Background: None', 'trader']]);
  });
  it('sets the paper\'s words in four sizes, and what is read at a measure of 45 to 75 characters', () => {
    const sized = rules.flatMap(r => [...r.body.matchAll(/font(?:-size)?:([^;]*)/g)]
      .map(m => [r.selector, m[1]!.trim()]));
    expect(sized.filter(([, v]) => /\d(px|rem|em)\b/.test(v!.split('/')[0]!) && !/var\(--fs-/.test(v!))).toEqual([]);
    // The four are the foundations' (OR-13288), set in the folio alone.
    expect(readFileSync('web/reader/foundations.css', 'utf8'))
      .toMatch(/--fs-title: 34px; --fs-subtitle: 21px; --fs-body: 16px; --fs-caption: 12px;/);
    const measured = rules.filter(r => /max-width: (\d+)ch/.test(r.body))
      .map(r => Number(/max-width: (\d+)ch/.exec(r.body)![1]));
    expect(measured.length).toBeGreaterThan(0);
    expect(measured.every(n => n >= 45 && n <= 75)).toBe(true);
    expect(rules.some(r => r.selector.includes('.note-facts p') && /max-width: 66ch/.test(r.body))).toBe(true);
    // The books' entries too, in whatever part is read (EncyclopediaEntry.css).
    expect(readFileSync('src/handbook/encyclopedia-entry.ts', 'utf8'))
      .toMatch(/\.entry :is\(\.seen, \.text[^{]*\{ max-width: 66ch/);
  });
  // The glass since OR-8148: a faint light from above, as the library's had been, never a glow.
  it('lays a faint light from above on the table, never a glow', () => {
    const ground = rules.filter(r => /data-theme="folio"/.test(r.selector) && /background:/.test(r.body));
    expect(ground.filter(r => /radial-gradient|box-shadow: 0 0 \d+px/.test(r.body)).map(r => r.selector)).toEqual([]);
    expect(ground.some(r => /linear-gradient\(180deg, rgba\(255, 255, 255, \.025\)/.test(r.body))).toBe(true);
  });
  it('tells the one chosen in creation from the one considered, whether or not the keys are on it', () => {
    const row = [...ColourCensus.rules(readFileSync('web/reader/row.css', 'utf8'))];
    const chosen = row.find(r => r.selector.startsWith(':root .composed .choice-row.choice-row[aria-current="true"]'));
    expect(chosen?.selector).not.toMatch(/data-considered|focus-visible/);
    expect(chosen?.body).toMatch(/font-weight: 600/);
    expect(chosen?.body).toMatch(/inset 0 0 0 1\.5px/);
  });
});
