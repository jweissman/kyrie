import { beforeAll, describe, expect, it } from 'bun:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import type { Choice } from '../../src/presentation/choice-list';
import type { Frame } from '../../src/creation/protocol';
import { MenuModel } from '../../src/frame/menu-model';
import { QuestionMenu } from '../../src/frame/question-menu';
import { SheetMenu, type SheetPage } from '../../src/frame/sheet-menu';
import { SheetApart } from '../../src/frame/sheet-apart';
import { CharacterPage } from '../../web/reader/character-page';
import { ReaderApp } from '../../web/reader/reader-app';
import { ReaderKeys } from '../../web/reader/reader-keys';
import { SheetRows } from '../../web/reader/sheet-rows';
import { ZxScreen } from '../../web/reader/spectrum/zx-screen';
import { Glanced } from '../support/glanced';
import { Tiny } from '../support/tiny';

// Menu rows are the frame's alone (OR-8545; the owner, 13 December, night: the character sheet drew "quasi-menu rows"
// of its own; "menu rows are on every page, embedded by the page's frame; there are no other interactive items, and
// they are never hidden by a fold or a scroll"; an absurd number of options may scroll within the component): every
// page of the character's menu, walked from its first through every row that turns to another, for one alone and for a
// company of four, a mystic with spells to prepare among them.
const yard = (n: number) => `Place yard "the yard" is room outdoors. Company party "You" of ${n} at yard.`;
const people = [{ name: 'Averil', raceId: 'elf', classId: 'mage', level: 3, gear: ['torch', 'rope', 'ring_of_minor_protection'] },
  { name: 'Brock', raceId: 'human', classId: 'warrior' }, { name: 'Cole', raceId: 'human', classId: 'ranger' },
  { name: 'Dori', raceId: 'dwarf', classId: 'cleric' }];
class Walked {
  // Every page of one member's menu, by its id, as the page asks for it (QuestionMenu.drawn).
  static of(frame: Frame, member: string): Map<string, SheetPage> {
    const pages = new Map<string, SheetPage>();
    const read = (page: string): void => {
      if (pages.has(page)) { return; }
      const at = QuestionMenu.drawn(frame, 'company', [], { member, page }).page!;
      expect(at.id).toBe(page);
      pages.set(page, at);
      for (const r of at.rows) { const to = SheetMenu.turned(r.command); if (to !== undefined) { read(to); } }
    };
    read('');
    return pages;
  }
}
describe('the sheet\'s menu', () => {
  let alone: Map<string, SheetPage>, four: Map<string, SheetPage>[], frame: Frame;
  beforeAll(async () => {
    const one = await Tiny.start(yard(1), { horizon: [], party: [{ ...people[0]!, level: 1 }] });
    alone = Walked.of(Glanced.of(one.session).frame(), one.screen.party[0]!.id);
    const t = await Tiny.start(yard(4), { horizon: ['care', 'canon'], party: people });
    frame = Glanced.of(t.session).frame();
    four = frame.screen.party.map(m => Walked.of(frame, m.id));
  });
  it('holds four rows a page, its way back the last of them, a longer list hinted as one', () => {
    for (const pages of [alone, ...four]) {
      for (const p of pages.values()) {
        const list = p.list ?? 0, rows = p.rows.length - list + (list ? 1 : 0);
        expect([p.id, rows <= 4, p.rows.at(-1)!.id]).toEqual([p.id, true, SheetMenu.scene.id]);
        expect(p.rows.at(-1)!.command).toBe(p.back === undefined ? 'view:here' : `sheet:${p.back}`);
        expect(new Set(p.rows.map(r => r.id)).size).toBe(p.rows.length);
        expect(p.rows.filter(r => !r.label.trim() || r.children)).toEqual([]);
        // Options is the party's aside's alone (DR-382), never a second time on a sheet beside it.
        expect(p.rows.filter(r => r.label === 'Options')).toEqual([]);
        const faces = pages === alone || p.rehearsal ? [] : frame.screen.party.map(m => m.id);
        expect(p.rail.map(r => MenuModel.book(r.command!)?.at)).toEqual(faces);
      }
    }
  });
  // A dress with no rail of faces (the Spectrum: DR-630) had three presses from one of the company to the next.
  it('has the next of the company as a row where no faces are drawn, within the four, and round to the first again', () => {
    const at = (member: string) => QuestionMenu.drawn(frame, 'company', [], { member, page: '', railless: true }).page!;
    let who = frame.screen.party[0]!.id;
    const seen = frame.screen.party.map(() => {
      const { rows, ask } = at(who), next = rows.at(-2)!;
      expect([rows.length <= 4, rows.at(-1)!.id]).toEqual([true, SheetMenu.scene.id]);
      who = MenuModel.book(next.command!)!.at!;
      return `${ask}: ${next.label}`;
    });
    expect(seen).toEqual(['Averil: Next: Brock', 'Brock: Next: Cole', 'Cole: Next: Dori', 'Dori: Next: Averil']);
    // To one who has joined, it is the page their terms are on, as from anywhere else (OR-13997).
    const party = frame.screen.party.map((m, i) => i === 1 ? { ...m,
      terms: { who: m.id, said: '', waits: '', parts: '', wait: '', part: '' } } : m);
    const joined = QuestionMenu.drawn({ ...frame, screen: { ...frame.screen, party } }, 'company', [],
      { member: party[0]!.id, page: '', railless: true }).page!;
    expect(joined.rows.at(-2)).toMatchObject({ label: 'Next: Brock', command: `view:hero:${party[1]!.id}` });
    // What was pushed from the first page is a page on; one alone has no such row, nor a page with the faces by it.
    const all = QuestionMenu.drawn(frame, 'company', [], { member: who, page: 'read', railless: true }).page!;
    expect(all.of).toBe('read');
    expect([...four[0]!.values(), ...alone.values()].flatMap(p => p.rows).filter(r => r.id === 'next')).toEqual([]);
  });
  // Nothing the sheet had offered is lost by it: every act of every section is on a page of its own member's menu (what
  // the whole company can do together, tend, on the page of whoever does it).
  it('reaches everything the sheet offers of them', () => {
    const commands = (choices: Choice[]): string[] =>
      choices.flatMap(c => [...c.command ? [c.command] : [], ...commands(c.children ?? [])]);
    const reached = four.map(pages => new Set([...pages.values()].flatMap(p => p.rows.map(r => r.command))));
    const company = frame.screen.party.map(m => frame.question!.books!.company[m.id]!.sections);
    const kinds = new Set<string>();
    for (const [i, sections] of company.entries()) {
      const own = sections.filter(s => !['members', 'tend'].includes(s.id)).flatMap(s => commands(s.choices));
      expect(own.filter(c => !reached[i]!.has(c))).toEqual([]);
      own.forEach(c => kinds.add(c.split('(')[0]!));
    }
    expect(commands(company[0]!.find(s => s.id === 'tend')!.choices).filter(c => !reached.some(r => r.has(c)))).toEqual([]);
    expect([...kinds].sort()).toEqual(
      ['equip_item', 'field_spell', 'light_item', 'prepare_spell', 'put_item', 'transfer_item', 'unequip_item']);
  });
  // A spell's name is a row of the menu that reads it (OR-6193: in the old spell window it could not be pressed).
  it('reads every spell of the sheet from a row of its own', () => {
    const mage = frame.screen.party[0]!, read = four[0]!.get('else>read')!.rows.map(r => r.id);
    const spells = mage.sheet!.does.filter(d => ['cantrip', 'spell'].includes(d.kind) && !d.yet);
    expect(spells.length).toBeGreaterThan(6);
    expect(spells.filter(d => !read.includes(`act:${d.id}`))).toEqual([]);
  });
  it('turns to the nearest page there is where the one shown is gone, a thing given away under it', () => {
    const member = frame.screen.party[0]!.id, at = (page: string) => QuestionMenu.drawn(frame, 'company', [], { member, page }).page!.id;
    expect([at('carries>a_thing_gone'), at('gone>altogether')]).toEqual(['carries', '']);
  });
  // Escape from the aims, opened from the party's aside, came to "Something else…", a page never opened, and the scene
  // was two presses further (OR-12959): a page asked for by its name goes back to where it was asked for, and the pages
  // under it to it.
  it('goes back from a page asked for by its name to where that was, never to the page it is folded under', () => {
    const member = frame.screen.party[0]!.id;
    const at = (page: string) => QuestionMenu.drawn(frame, 'company', [], { member, page });
    for (const [name, way] of [['carries', 'view:here'], ['read', 'view:here'], ['prepare', 'view:here'],
      ['rehearsal', `view:hero:${member}`]] as const) {
      const menu = at(SheetApart.page(name)), page = menu.page!, done: unknown[] = [];
      expect([page.of, page.back, page.rows.at(-1)!.command]).toEqual([name, undefined, way]);
      const app = { menu, state: { frame, view: 'company', open: [] }, setState: (s: object) => { done.push(s); },
        choose: (c: Choice) => { done.push(c.command); } } as never;
      ReaderApp.backOf(app);
      expect(done).toEqual([name === 'rehearsal' ? way : expect.objectContaining({ view: 'here' })]);
    }
    const pack = at(SheetApart.page('carries')).page!, thing = at(SheetMenu.turned(pack.rows[0]!.command)!).page!;
    expect([thing.of, thing.back]).toEqual([pack.rows[0]!.id, pack.id]);
  });
  // The painted page: what is read has nothing in it to press; the menu's list scrolls within the menu's own place, the
  // way back outside it. The Spectrum: the same rows, a list turned by its frame, the way back under every page of it.
  it('is drawn beside a sheet with nothing on it to press, and its way back never scrolled away', () => {
    const member = frame.screen.party[0]!.id, app = (page: string) => ({ state: { frame, member, view: 'company', open: [], cursor: 0 },
      menu: QuestionMenu.drawn(frame, 'company', [], { member, page }) }) as never;
    expect(renderToStaticMarkup(createElement(CharacterPage.View, { app: app('') }))).not.toMatch(/<(button|a|input|summary)\b|data-(action|act|choice)=/);
    const html = renderToStaticMarkup(createElement(SheetRows.View, { app: app('carries') })), carries = four[0]!.get('carries')!;
    const [board = '', foot = ''] = html.split('<ol');
    expect(board).toContain('class="pack-scroll"');
    const ids = [...board.matchAll(/data-choice="([^"]+)"/g)].map(m => m[1]).sort();
    expect(ids).toEqual(carries.rows.slice(0, carries.list).map(c => c.id).sort());
    expect(foot.match(/data-choice="[^"]*"/g)).toEqual([`data-choice="${SheetMenu.scene.id}"`]);
    const zx = carries.rows.map(r => ({ id: r.id, label: r.label, go: () => undefined }));
    const fixed = carries.rows.length - carries.list!;
    const turned = [0, 1].map(page => ZxScreen.paged(zx, { per: 4, page, fixed }));
    expect(turned.every(p => p.rows.at(-1)!.id === SheetMenu.scene.id && p.rows.length <= 6)).toBe(true);
  });
  it('reads the belongings of the chosen member and turns from one thing back to their pack', () => {
    const member = frame.screen.party[0]!.id;
    const draw = (page: string) => {
      const menu = QuestionMenu.drawn(frame, 'company', [], { member, page });
      const app = { state: { frame, member, view: 'company' }, menu } as never;
      return { page: menu.page!, html: renderToStaticMarkup(createElement(CharacterPage.View, { app })) };
    };
    const character = draw(''), pack = draw('carries');
    const read = [...four[0]!.values()].find(p => p.of === 'read')!;
    expect(draw(read.id).html).toContain('class="study-spread"');
    expect(read.rail.every(c => MenuModel.book(c.command)?.page === 'read')).toBe(true);
    expect(character.html).not.toContain('class="study-spread"');
    expect(character.html).toContain('class="body-of"');
    expect(character.html).not.toContain('class="body-plan"');
    expect(pack.html).toContain('class="body-plan"');
    expect(pack.html).not.toContain('class="body-of"');
    const row = pack.page.rows.find(r => frame.screen.items.some(i => i.id === r.id))!;
    const thing = draw(SheetMenu.turned(row.command)!);
    expect(thing.html).toContain('class="item-account"');
    expect(thing.page.inventory?.item).toBe(row.id);
    expect(thing.html).not.toContain('class="body-plan"');
    expect(thing.page.back).toBe(pack.page.id);
    for (const face of thing.page.rail) {
      expect(MenuModel.book(face.command)).toEqual({ view: 'company', at: face.id, page: 'carries' });
    }
    expect(draw('carries>given-away').page.inventory).toEqual({});
  });
  // C, then I, had put the character away and shown the place: I is what they carry, whichever page is open.
  it('turns to what they carry by I from any page of theirs, and puts it away by I again', () => {
    const state: Record<string, unknown> = { phase: 'play', view: 'company', options: {}, frame: { screen: {} }, keyed: false };
    const app = { state, setState: (s: object) => { Object.assign(state, s); }, show: () => { state.view = 'here'; } };
    const g = globalThis as { document?: unknown }, before = g.document;
    g.document = { querySelector: () => null, querySelectorAll: () => [], activeElement: null,
      documentElement: { dataset: {} } };
    const pressed = [1, 2].map(() => {
      new ReaderKeys(app as never).press({ key: 'i', target: null, preventDefault: () => undefined } as never);
      return [state.view, state.sheet];
    });
    g.document = before;
    expect(pressed).toEqual([['company', 'carries'], ['here', 'carries']]);
  });
});
