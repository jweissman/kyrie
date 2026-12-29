import { describe, expect, it } from 'bun:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Tiny } from '../../support/tiny';
import { CombatProjection } from '../../../src/combat-projection';
import { Effects } from '../../../src/effects';
import { Fighting } from '../../../src/rules/fighting';
import { PersonaStory } from '../../../src/presentation/persona-story';
import { QualityWords } from '../../../src/presentation/quality-words';
import { CharacterSheets } from '../../../src/presentation/character-sheet';
import type { MemberRow } from '../../../src/presentation/screen-types';
import { CharacterPage } from '../../../web/reader/character-page';

// Feature pins: see test/features/choice/consequence.pin.test.ts. Interface › The character and the body (the character
// page's section A, doc/design/character-page-2026-12-11.md (archived: docs-prune-2026-12-28), slice 1; OR-8189): a
// first-level elf mage's sheet says
// each quality's modifier as a signed figure and its graded word, both from one score; each save the SRD's way, its
// quality short and its figure; no persona quarter holds a word for a quality's faculty, the quality's own word
// standing for it (OR-7999: "INTELLIGENCE dense" beside "Mental incisive"); the armour figure is the one a fight reads.
const yard = 'Place yard "the yard" is room outdoors. Company party "You" of 1 at yard.';
const mage = () => Tiny.start(yard, { horizon: [], party: [{ name: 'Averil', raceId: 'elf', classId: 'mage', level: 1,
  backgroundId: 'sage' }] });

describe('Interface › The character and the body', () => {
  it('says each quality by its signed modifier and its graded word, both from one score', async () => {
    const t = await mage(), sheet = t.screen.party[0]!.sheet!;
    expect(sheet.qualities.map(q => q.short)).toEqual(['STR', 'DEX', 'CON', 'INT', 'WIS', 'CHA']);
    for (const q of sheet.qualities) {
      expect([q.id, q.said]).toEqual([q.id, QualityWords.of(q.id, q.score)]);
      expect([q.id, q.mod]).toEqual([q.id, q.check]);
    }
    const member = t.screen.party[0]! as MemberRow;
    const html = renderToStaticMarkup(createElement(CharacterPage.Qualities, { member }));
    for (const q of sheet.qualities) { expect(html).toContain(`<b class="figure-of">${CharacterSheets.signed(q.mod)}</b>`); }
  });
  it('says each save the SRD\'s way, by its quality short and its figure, in the SRD\'s order', async () => {
    const sheet = (await mage()).screen.party[0]!.sheet!;
    expect(sheet.saves.length).toBeGreaterThan(0);
    const order = ['STR', 'DEX', 'CON', 'INT', 'WIS', 'CHA'];
    expect(sheet.saves.map(b => b.short)).toEqual(order.filter(s => sheet.saves.some(b => b.short === s)));
    for (const b of sheet.saves) {
      expect(b.line).toMatch(new RegExp(`^${b.short} save [+−]\\d+( · [a-z ,]+ [+−]\\d+)*$`));
      expect(b.line!.startsWith(`${b.short} save ${b.value.split(' · ')[0]}`)).toBe(true);
    }
  });
  it('holds no persona word for a quality\'s faculty: one word per faculty', async () => {
    const sheet = (await mage()).screen.party[0]!.sheet!, faculties = Object.values(QualityWords.faculty);
    expect(PersonaStory.said.filter(w => faculties.includes(w))).toEqual([]);
    const words = new Set(Object.values(QualityWords.scales).flat());
    expect(sheet.persona!.words.flatMap(q => q.words).filter(w => words.has(w))).toEqual([]);
  });
  it('says the armour class a fight reads, and the armour worn by its name', async () => {
    const t = await mage(), m = t.screen.party[0]!, c = t.campaign.readout.creatures.find(x => x.id === m.id)!;
    const ac = Fighting.armorClass(Effects.combatant(CombatProjection.fighter(t.campaign.catalog, c, 'fighters')));
    expect(m.sheet!.battle!.armour).toBe(ac);
    const html = renderToStaticMarkup(createElement(CharacterPage.Body, { member: m as MemberRow }));
    expect(html).toContain(`<b>${ac}</b>`);
    expect(html).toContain('<span class="label">Armour Class</span>');
    // How much health they have whole, and on one who is hurt alone the meter of what is left (OR-11374, OR-13517).
    const health = (hp: number) => /<p class="gauge health">.*?<\/p>/.exec(renderToStaticMarkup(createElement(
      CharacterPage.Body, { member: { ...m, hp } as MemberRow })))![0];
    expect(health(m.maxHp)).toMatch(new RegExp(`<b>${m.maxHp}</b>\\s*</span></p>`));
    expect(health(m.maxHp)).not.toContain('class="hp"');
    expect(health(m.maxHp / 2)).toMatch(/class="hp"[^>]*><i[^>]*style="width:50%"/);
  });
});
