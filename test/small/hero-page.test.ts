import { beforeAll, describe, expect, it } from 'bun:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { EngineRehearsal } from '../../web/engine/engine-rehearsal';
import { SheetMenu } from '../../src/frame/sheet-menu';
import { Tiny } from '../support/tiny';
import { HeroPage } from '../../src/frame/hero-page';
import { Heroes } from '../../src/presentation/hero-shown';
import { CharacterSheets } from '../../src/presentation/character-sheet';
import { HeroPage as Page } from '../../web/reader/hero-page';
import { HeroLooked } from '../../web/reader/hero-looked';

// Someone of the company shown, and nothing changed (DR-377; the owner, 28 December: "a really stripped down version of
// the character page … stripped down, just the core"): the page's words and rows are the engine's (HeroPage, Heroes),
// one making of them for the end of creation and for play.
const yard = `
  Place yard "the yard" is room outdoors.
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
      ['Turn to Wenna', `view:hero:${wenna!.id}`], ['Gather the company', `view:company:${odo!.id}#rehearsal`], ['Back', 'view:here']]);
    // Alone, there is no one to turn to; a development waiting is said beside the row that spends it.
    const alone = HeroPage.of({ party: [{ ...wenna!, development: { left: 1 } as never }] })!;
    expect(alone.rows.map(r => [r.label, r.note])).toEqual([['Change gear and skills', 'a development to spend'],
      ['Back', undefined]]);
  });
  it('rehearses a mirror bout on the clock without changing the company or its save', () => {
    const desk = new EngineRehearsal(), session = t.session, before = JSON.stringify(session.checkpoint());
    const start = () => desk.take(session, { kind: 'rehearsal', move: 'start-hold' })!;
    let frame = start();
    const take = (move: string) => desk.take(session, { kind: 'rehearsal', move, revision: frame.revision, bout: frame.bout })!;
    const ready = frame.fighters;
    expect(ready).toHaveLength(4);
    expect(SheetMenu.character(t.screen, [], { page: 'rehearsal', trial: frame })?.rows.at(-1)?.label).toBe('Back');
    frame = take('play'); frame = take('pulse');
    expect(frame.lines.length).toBeGreaterThan(0);
    frame = take('pause');
    expect(take('pulse')).toEqual(frame);
    frame = take('orders'); frame = take('strike'); expect(frame.order).toBe('strike');
    frame = take('play');
    for (let i = 0; i < 100 && !frame.outcome; i++) { frame = take('pulse'); }
    expect(frame.outcome).toBeTruthy();
    const old = frame.bout;
    frame = start();
    expect(frame.fighters).toEqual(ready);
    expect(desk.take(session, { kind: 'rehearsal', move: 'leave', bout: old })).toBeNull();
    frame = take('play'); expect(frame.running).toBe(true);
    desk.close();
    expect(JSON.stringify(session.checkpoint())).toBe(before);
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
  it('says what they are at heart among what made them, and looked at, what that lets them do and where', async () => {
    const made = async (role: string) => HeroPage.of((await Tiny.start(yard.replace('of 2', 'of 1'), { horizon: [],
      party: [{ name: 'Wenna', raceId: 'human', classId: 'warrior', backgroundId: 'soldier',
        role }] })).screen)!.hero.made.at(-1)!;
    expect(await made('provider')).toEqual({ id: 'heart', value: 'a provider at heart',
      said: 'Provider. You can find the company a day\'s food outside a town, once a day.' });
    // One whose role lets them do nothing yet (OR-11025) is still told by it.
    expect(await made('persuader')).toEqual({ id: 'heart', value: 'a persuader at heart' });
  });
  it('has the six bars in its head beside the name, and says what is looked at of whoever is shown (DR-389)', () => {
    const [wenna, odo] = t.screen.party.map(m => HeroPage.of(t.screen, m.id)!.hero);
    const head = renderToStaticMarkup(createElement(Page.Head, { hero: wenna! }));
    const told = (hero = wenna!) => renderToStaticMarkup(createElement(Page.Told, { hero }));
    expect([head, told()].map(h => h.match(/class="hero-bar"/g)?.length)).toEqual([6, undefined]);
    expect(told()).toContain(`aria-hidden="true">${wenna!.rests}</p>`);
    // Turned to the next of them with the hand still on a bar, the line says theirs.
    Page.looked.look('strength');
    try {
      expect([told(), told(odo!)].map(h => /class="hero-said"[^>]*>(\w+ \d+)/.exec(h)?.[1]))
        .toEqual([wenna!, odo!].map(h => h.bars[0]!.said.split(',')[0]!));
    } finally { Page.looked.look(); }
  });
  it('looks at nothing once the page is put away', () => {
    const looked = new HeroLooked();
    let heard = 0;
    const away = looked.subscribe(() => { heard++; });
    looked.look('strength'); looked.look('strength');
    expect([looked.now(), heard]).toEqual(['strength', 1]);
    away();
    expect(looked.now()).toBeUndefined();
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
