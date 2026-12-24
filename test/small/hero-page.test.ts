import { beforeAll, describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';
import { HeroPage } from '../../src/frame/hero-page';
import { Heroes } from '../../src/presentation/hero-shown';
import { CharacterSheets } from '../../src/presentation/character-sheet';

// Someone of the company shown, and nothing changed (DR-377; the owner, 28 December: "a really stripped down version of
// the character page … stripped down, just the core"): the page's words and rows are the engine's (HeroPage, Heroes),
// one making of them for the end of creation and for play.
const yard = `
  Place yard "the yard" is room at 0, 0 outdoors.
  Company party "You" of 2 at yard.`;
let t: Tiny;
beforeAll(async () => {
  t = await Tiny.start(yard, { horizon: [], party: [{ name: 'Wenna', raceId: 'human', classId: 'warrior', level: 1,
    backgroundId: 'soldier' }, { name: 'Odo', raceId: 'human', classId: 'mage', level: 2, backgroundId: 'scribe' }] });
});
describe('the hero page', () => {
  it('leads to the sheet they are changed on, to the next of the company, and back, and to nothing else', () => {
    const [wenna, odo] = t.screen.party, asked = HeroPage.of(t.screen, odo!.id)!;
    expect(HeroPage.of(t.screen)!.member).toBe(wenna!.id);
    expect(asked.hero.name).toBe('Odo');
    expect(asked.rows.map(r => [r.label, r.command])).toEqual([['Change gear and skills', `view:company:${odo!.id}`],
      ['Turn to Wenna', `view:hero:${wenna!.id}`], ['Back', 'view:here']]);
    // Alone, there is no one to turn to; a development waiting is said beside the row that spends it.
    const alone = HeroPage.of({ party: [{ ...wenna!, development: { left: 1 } as never }] })!;
    expect(alone.rows.map(r => [r.label, r.note])).toEqual([['Change gear and skills', 'a development to spend'],
      ['Back', undefined]]);
  });
  it('says the core alone: six attributes, three figures, and what made them in a line', () => {
    const hero = HeroPage.of(t.screen)!.hero;
    expect(hero.line).toBe('Human warrior, level 1');
    expect(hero.bars.map(b => b.short)).toEqual(['STR', 'DEX', 'CON', 'INT', 'WIS', 'CHA']);
    expect(hero.bars.filter(b => b.high <= 0 || b.high > 1 || !/^[+−]\d+$/.test(b.mod))).toEqual([]);
    expect(hero.figures.map(f => f.id)).toEqual(['hits', 'armour', 'hand']);
    expect(hero.made[0]?.value).toMatch(/^Once a /);
    // Everything looked at has its words, which the page says in the one line it keeps for them.
    expect([...hero.bars, ...hero.figures].filter(x => !x.said)).toEqual([]);
  });
  it('marks what a score was born at only where it is changed now', () => {
    const m = t.screen.party[0]!, [first, ...rest] = m.sheet!.qualities;
    expect(HeroPage.of(t.screen)!.hero.bars.some(b => b.born !== undefined)).toBe(false);
    const qualities = [{ ...first!, score: 4, base: 12 }, ...rest];
    const drained = Heroes.member({ ...m, sheet: { ...m.sheet!, qualities } })!;
    expect([drained.bars[0]!.high, drained.bars[0]!.born]).toEqual([0.2, 0.6]);
    expect(drained.bars[0]!.said).toContain('4, 12 of their own');
  });
  it('holds every place of the page before the life is worked out, so that nothing moves when it is', () => {
    const begun = Heroes.begun('Wenna'), hero = HeroPage.of(t.screen)!.hero;
    expect(begun.bars.map(b => b.id)).toEqual([...CharacterSheets.srd]);
    expect(begun.figures.map(f => f.label)).toEqual(hero.figures.map(f => f.label));
  });
});
