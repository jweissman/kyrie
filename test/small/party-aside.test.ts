import type { ConditionMark } from '../../src/presentation/condition-marks';
import { beforeAll, describe, expect, it } from 'bun:test';
import { Glob } from 'bun';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Tiny } from '../support/tiny';
import { PartyAside, type Asided, type AsideMember } from '../../src/creation/party-aside';
import { HeroPage } from '../../src/frame/hero-page';
import { MenuModel } from '../../src/frame/menu-model';
import { MenuTree } from '../../src/frame/menu-tree';
import { QuestionMenu } from '../../src/frame/question-menu';
import { TerminalGame } from '../../src/cli/terminal-game';
import type { Frame } from '../../src/creation/protocol';
import type { CombatScreen, MemberRow, Screen } from '../../src/presentation/screen-types';
import type { Asking } from '../../src/cli/terminal-input';
import { ReaderApp, type AppState } from '../../web/reader/reader-app';
import { GameMark } from '../../web/reader/game-mark';
import { News } from '../../web/reader/news';
import { Stage } from '../../web/reader/stage/stage';
import { PageCensus } from '../support/page-census';
import { AsideView } from '../../web/reader/aside-view';
import { AsideStands } from '../../web/reader/aside-stands';

// The party's aside (DR-382, OR-8668; the owner, 28 December: "The 'Game [hamburger]' at the top of every page is
// immersion breaking … It needs to just be a hamburger that activates a thin aside … it should reflect HUD-style
// information about your party, it could bear the book link … it doesn't change or pause the game"): one page of the
// engine's (PartyAside) that the painted page and the terminal draw alike, the Spectrum as a page of rows (DR-630),
// made afresh of every frame. No act of play is a row of it (DR-389; the owner, 28 December: "there really shouldn't be
// _any_ in the aside"): its faces open the character and its aim the page the aims are kept on.
const yard = `
  Place yard "the yard" is room outdoors.
  Place lane "the lane" is room outdoors.
  Passage gate "the gate" is path between yard and lane.
  Company party "You" of 2 at yard.`;
const party = [{ name: 'Ilse', raceId: 'human', classId: 'mage' }, { name: 'Odo', raceId: 'human', classId: 'warrior' }];
let t: Tiny, frame: Frame;
beforeAll(async () => {
  t = await Tiny.start(yard, { party, pages: true, horizon: ['probing'] });
  frame = MenuTree.framed({ screen: t.screen, leaf: t.leaf } as unknown as Frame);
}, 20000);
const changed = (screen: Partial<Screen>, more: Partial<Asided> = {}): Asided =>
  ({ ...frame, screen: { ...frame.screen, ...screen }, ...more }) as Asided;
const members = (of: (m: MemberRow, i: number) => Partial<MemberRow>) =>
  ({ party: frame.screen.party.map((m, i) => ({ ...m, ...of(m, i) })) });
const app = (state: object) => ({ state: { phase: 'play', frame, aside: 'play', options: { render: 'painted' }, open: [], ...state },
  menu: { choices: [] },
  props: { query: new URLSearchParams() }, setState: () => undefined, choose: () => undefined, show: () => undefined,
  opening: { kept: () => undefined, where: () => ({}) } }) as unknown as ReaderApp;
const drawn = (state: object = {}) => renderToStaticMarkup(createElement(AsideView.View, { app: app(state) }));
const words = (html: string) => html.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ');

const prone: ConditionMark = { id: 'prone', name: 'Prone', glyph: 'worn_prone', turns: 1, said: 'Prone.' };
describe('the party\'s aside', () => {
  it('says who is in the company and how each is, what they go by, the hour and the aim', () => {
    const a = PartyAside.of(frame);
    expect(a.members.map(m => m.name)).toEqual(['Ilse', 'Odo']);
    expect(a.members.every(m => /^\d+ hit points, unhurt$/.test(m.said) && !m.down && m.opens?.command === `view:hero:${m.id}`))
      .toBe(true);
    expect(a.when?.hour).toBe(frame.screen.clock);
    expect(a.facts.map(f => f.id)).toEqual(['food', 'coin']);
    // The light only where it bears on anything: the dark with none.
    expect(PartyAside.of(changed({ dark: true })).facts[0]).toEqual({ id: 'light', label: 'Light', value: 'None', pressing: true });
  });
  // The owner, 25 December: "Party member rows should show their level/ancestry/class combination" (OR-11376). The
  // lead's alone had been said, and with no level.
  it('says of each of the company their level, their people and their calling, every one alike', () => {
    const a = PartyAside.of(frame), html = drawn();
    expect(a.members.map(m => m.line)).toEqual(['Level 1 human mage', 'Level 1 human warrior']);
    for (const m of a.members) { expect(words(html)).toContain(`${m.name} ${m.line}`); }
    expect(PartyAside.of(changed(members((_, i) => ({ level: 3 + i })))).members.map(m => m.line.slice(0, 7)))
      .toEqual(['Level 3', 'Level 4']);
    expect(PartyAside.lines(a).some(l => l.startsWith('Odo, level 1 human warrior: '))).toBe(true);
  });
  // Each held an act of play as a row until 28 December: "Your character" beside "Yourself", which read as one.
  it('has no row of play: a face opens the character, and the aim the page the aims are kept on', () => {
    const lead = frame.screen.party[0]!.id, aims = [{ id: 'q', text: 'Find the miller. He is owed.', followed: true }];
    const at = (screen: object, more: Partial<Asided> = {}) =>
      PartyAside.of(changed(screen as Partial<Screen>, more)).aim;
    expect(at({ aims, surfaces: ['the_journal'] })).toMatchObject({ label: 'Your aim', text: 'Find the miller. He is owed.',
      opens: { label: 'View in journal', command: 'view:journal' } });
    // With no journal the aims are on a page of the character's sheet; with none followed, the way in is there still.
    expect(at({ aims, surfaces: [] })?.opens?.command).toBe(`view:company:${lead}#asked:aims`);
    expect(at({ aims: [], surfaces: ['the_journal'] })).toMatchObject({ text: 'None yet', opens: { command: 'view:journal' } });
    // Nothing is read in the dark, in a fight, or once the life is over.
    expect(at({ aims, dark: true })).toEqual({ label: 'Your aim', text: 'Find the miller. He is owed.' });
    expect(at({ aims }, { combat: { allies: [] } as unknown as CombatScreen })?.opens).toBeUndefined();
    expect(at({ aims, running: false }, { ending: {} })?.opens).toBeUndefined();
    const html = drawn({ frame: changed({ aims } as unknown as Partial<Screen>) });
    expect([...html.matchAll(/<button[^>]*class="[^"]*choice-row/g)]).toHaveLength(PartyAside.of(frame).foot.length);
    expect([...html.matchAll(/data-choice="(aside:\w+)/g)].map(m => m[1])).toEqual(['aside:member', 'aside:member', 'aside:aim']);
  });
  // OR-11561 (cold play, 25 December): "See your aims" opened the character's health and qualities, no aim on the page.
  it('opens the page the aims are on, its words the row\'s own, whether one is followed or none; none where none is held', async () => {
    const held = await Tiny.start(`${yard} Objective one when true toward lane "Find the miller. He is owed.".`,
      { party, horizon: ['probing'] });
    const page = () => {
      const now = MenuTree.framed({ screen: held.screen, leaf: held.leaf } as unknown as Frame);
      const book = MenuModel.book(PartyAside.of(now).aim?.opens?.command)!;
      return QuestionMenu.drawn(now, 'company', [], { member: book.at!, page: book.page! }).page!;
    };
    expect([page().ask, page().says]).toEqual(['What you mean to do', ['An aim: Find the miller. He is owed.']]);
    expect(page().rows.map(r => r.label)).toEqual(['Follow your aim to find the miller', 'Back to the scene']);
    held.follow('one');
    expect([page().ask, page().says]).toEqual(['What you mean to do', ['Followed: Find the miller. He is owed.']]);
    expect(page().rows.map(r => r.label)).toEqual(['Back to the scene']);
    expect(PartyAside.of(frame).aim).toEqual({ label: 'Your aim', text: 'None yet' });
  });
  it('follows play: a wound, what ails them, and one down, with why', () => {
    const hurt = PartyAside.of(changed(members((m, i) => i ? { hp: 0, fallen: 'Dying: 2 rounds left.' }
      : { hp: 1, conditions: ['Poisoned', 'poisoned', 'weary'] })));
    const [ilse, odo] = hurt.members as [AsideMember, AsideMember];
    expect([ilse.said, ilse.ails]).toEqual(['badly hurt', ['poisoned', 'weary']]);
    expect([odo.said, odo.down]).toEqual(['Down', 'Dying: 2 rounds left.']);
  });
  it('has each as the fight has them in a fight, only to be read, and no row of the place\'s', () => {
    const [ilse, odo] = frame.screen.party as [MemberRow, MemberRow];
    const combat = { allies: [{ id: ilse.id, hp: 2, maxHp: ilse.maxHp, statuses: [prone] },
      { id: odo.id, hp: 0, maxHp: odo.maxHp, statuses: [], down: true }] } as unknown as CombatScreen;
    const a = PartyAside.of(changed({}, { combat }));
    expect(a.members.map(m => [m.said, m.ails, m.opens])).toEqual([['hurt', ['prone'], undefined],
      ['Down', [], undefined]]);
    expect(a.foot.map(r => r.id)).toEqual(['options', 'anew']);
  });
  // Blind run v3-13: "See your aims" and the character's face had done nothing as the opening was told, and the page
  // came up two presses later in place of the opening's next.
  it('opens the character and the aims over the opening at once, which stands there again after', () => {
    const opening = { ...frame, question: { opening: { told: {}, page: { kind: 'beat', at: 0 }, rows: [] } } } as unknown as Frame;
    const at = (view: AppState['view']) => Stage.mode(PageCensus.app(opening, { view }));
    expect([at('here'), at('hero'), at('company'), at('here')]).toEqual(['prologue', 'book', 'book', 'prologue']);
  });
  // OR-11070 (the owner, 28 December: "the aside seems broken when you're in the after-action battle report (I couldn't
  // click or use anything?)"): the report still holds its fight, so no face was a button, the aim and the book were
  // gone, and a page asked for was refused. The presses in the browser: test/way-out-browser.
  it('opens the character and the notes over the report of a fight that has ended, and the report is there again after', () => {
    const [ilse, odo] = frame.screen.party as [MemberRow, MemberRow];
    const combat = { outcome: 'fighters', allies: [{ id: ilse.id, hp: 2, maxHp: ilse.maxHp, statuses: [prone] }],
      exchanges: [], foes: [] } as unknown as CombatScreen;
    const report = { ...changed({ surfaces: ['the_journal'] }), combat } as Frame, a = PartyAside.of(report as Asided);
    expect(a.members.map(m => m.opens?.command)).toEqual([`view:hero:${ilse.id}`, `view:hero:${odo.id}`]);
    // Each as they stand now, not as the fight last had them.
    expect(a.members.map(m => m.ails)).toEqual([[], []]);
    expect(a.aim?.opens).toBeDefined();
    const page = PageCensus.app(report), set: Partial<AppState>[] = [];
    (page as unknown as { setState: (s: Partial<AppState>) => void }).setState = s => { set.push(s); };
    expect(Stage.mode(page)).toBe('combat');
    page.show('hero', odo.id);
    expect(set.at(-1)).toMatchObject({ view: 'hero', member: odo.id });
    const html = PageCensus.html(report, { view: 'hero', member: odo.id });
    expect(html).toContain('data-mode="hero"');
    expect(words(html)).toContain('Change gear and skills');
    // Its way back is to the report, never past it.
    const over = PageCensus.app(report, { view: 'hero' });
    (over as unknown as { setState: (s: Partial<AppState>) => void }).setState = s => { set.push(s); };
    ReaderApp.backOf(over);
    expect(set.at(-1)).toEqual({ view: 'here', sheet: undefined, cursor: 0 });
    // In the fight itself, nothing is opened over it.
    const fighting = PageCensus.app({ ...frame, combat: { ...combat, outcome: null } } as Frame), had = set.length;
    fighting.show('hero', odo.id);
    expect(set).toHaveLength(had);
  });
  // OR-13997: the Spectrum's "Your character" opened the hired woman's page, hers having been the last one looked at.
  it("opens the player's own page by the row that says so, whoever's was open last", () => {
    const [ilse, odo] = frame.screen.party as [MemberRow, MemberRow], set: Partial<AppState>[] = [];
    const page = PageCensus.app(frame, { member: odo.id });
    (page as unknown as { setState: (s: Partial<AppState>) => void }).setState = s => { set.push(s); };
    page.show('hero');
    expect(set.at(-1)).toMatchObject({ view: 'hero', member: ilse.id });
  });
  it('is back at the place, where one told to wait or parted with answers, and stays open for what is done from a sheet', () => {
    const after = (sheet?: string) => ReaderApp.pageAfter({ view: 'company', sheet }, frame, false);
    expect(after(HeroPage.hubbed(frame.screen, 'company', undefined, 'carries'))).toEqual({ view: 'company', sheet: 'carries' });
    expect([after(`${HeroPage.hub}>${HeroPage.part}`), after(HeroPage.hub)])
      .toEqual([{ view: 'here', sheet: undefined }, { view: 'here', sheet: undefined }]);
  });
  // Two or more stand together (OR-12534), and how much is left of one who is hurt is the meter under their name, as a
  // fight and the fire have it; the ring is of one who goes alone.
  it('draws hit points on the hurt alone, its word for a reader; in words what ails them, and one down', () => {
    const whole = drawn();
    // No ring about one who is whole (OR-11374), and what they are still said to a reader.
    expect(whole).not.toMatch(/aside-ring|class="hp"/);
    expect(words(whole)).not.toMatch(/\d+ of \d+|unhurt/);
    expect(whole).not.toContain('aside-how');
    expect(whole).toMatch(/aria-label="Ilse, \d+ hit points, unhurt: their page"/);
    const [ilse, odo] = frame.screen.party as [MemberRow, MemberRow];
    const html = drawn({ frame: changed({ party: [{ ...ilse, hp: 2, conditions: ['Poisoned'] },
      { ...odo, hp: 0, fallen: 'Dying: 2 rounds left.' }] }) as Frame });
    expect(words(html)).not.toMatch(/\d+ of \d+/);
    expect(html).toContain('aria-label="Ilse, hurt: their page"');
    expect(html.match(/class="hp"/g)).toHaveLength(2);
    const alone = drawn({ frame: changed({ party: [{ ...ilse, hp: 2 }] }) as Frame });
    expect(alone).toContain('role="img" aria-label="hurt"');
    expect(alone.match(/class="aside-ring"/g)).toHaveLength(1);
    for (const said of ['poisoned', 'Down', 'Dying: 2 rounds left.']) { expect(words(html)).toContain(said); }
    // Of one down it is a passage under their row, and not a column beside it (OR-13045).
    expect(html.match(/class="aside-how[^"]*"/g)).toEqual(['class="aside-how"', 'class="aside-how whole"']);
  });
  // Someone led out of a deep, who goes with the company and is not one of it, stood nowhere in it (OR-11201).
  it('has whoever follows the company after it, by name and how they go, with no ring and no page to open', () => {
    const gil = { id: 'gil', kind: 'person', name: 'Gilbert Thorne, a delver', acts: [], companion: true, lame: true };
    const html = drawn({ frame: changed({ people: [gil, { ...gil, id: 'odo', member: 'odo' }] } as unknown as Partial<Screen>) });
    expect(html.match(/data-follower="[^"]*"/g)).toEqual(['data-follower="gil"']);
    const his = /<div class="aside-other" data-follower.*?<\/p><\/div>/.exec(html)![0];
    expect(words(his).trim()).toBe('G Gilbert Thorne with you, lame');
    expect(his).not.toMatch(/<button|<svg/);
  });
  it('is its foot alone before play', () => {
    const a = PartyAside.of();
    expect([a.members, a.facts, a.when, a.aim]).toEqual([[], [], undefined, undefined]);
    expect(a.foot.map(r => r.id)).toEqual(['options', 'title']);
  });
  it('is drawn beside play, the company together or one alone large, with the mark that puts it away and no word "game" on that mark', () => {
    const html = drawn();
    expect(html).toMatch(/^<aside class="aside" data-region="aside" aria-label="The party">/);
    // The company as the one picture a fight has of it, each pressed for their page; one who goes alone in the round.
    expect(html.match(/<ul class="together"/g)).toHaveLength(1);
    expect(html.match(/class="fighter"/g)).toHaveLength(2);
    expect(html.match(/<button[^>]*aria-label="[^"]*: their page"/g)).toHaveLength(2);
    expect(html).not.toMatch(/class="aside-(lead|other)"/);
    const alone = drawn({ frame: changed({ party: frame.screen.party.slice(0, 1) }) as Frame });
    expect([alone.includes('class="aside-lead"'), alone.includes('class="together"')]).toEqual([true, false]);
    for (const said of ['Ilse', 'Odo', 'Food', 'Your aim', 'Options', 'A new life']) {
      expect(words(html)).toContain(said);
    }
    expect(html).toMatch(/<button[^>]*class="game-mark"[^>]*aria-expanded="true"/);
    // The owner, for the third time: no "GAME" (its rows' own sentences may say the game is kept).
    expect(words(html)).not.toMatch(/GAME|\bGame\b/);
    expect(drawn({ aside: undefined })).toBe('');
    // An aside left open before play is not play's, nor play's the making's.
    expect(drawn({ aside: 'before' })).toBe('');
  });
});

describe('the party\'s aside, put away and unfolded', () => {
  it('is unfolded and put away with nothing else changed: play is neither left nor paused', () => {
    expect(AsideStands.toggled(app({ aside: undefined }))).toEqual({ aside: 'play', help: false });
    expect(AsideStands.toggled(app({}))).toEqual({ aside: undefined, help: false });
    expect(AsideStands.toggled(app({ phase: 'company', frame: undefined, aside: undefined })).aside).toBe('before');
    expect([AsideStands.open(app({})), AsideStands.open(app({ phase: 'options' }))]).toEqual([true, false]);
  });
  // Continue on a phone came up on the aside, its scene hidden (nightly 51817116452): Save and quit is a row of Options
  // now, opened from the aside, and nothing had put the aside away.
  it('is put away where it covers the page as a game is come into, and left as it was beside the scene', () => {
    expect((['over', 'beside'] as const).map(s => AsideStands.entered(app({}), s).aside)).toEqual([undefined, 'play']);
  });
  // A size container on the shell left the whole window unpainted as New Game followed the title (Chromium: every
  // element visible, nothing drawn, the picture of the page one flat colour), so a page that is laid out by its own
  // width is its own container (the character's sheet: folio.css).
  it('leaves the shell no size container, by which New Game was drawn blank', async () => {
    const css = (await Promise.all([...new Glob('web/reader/**/*.css').scanSync('.')].map(f => Bun.file(f).text())))
      .join('\n').replace(/\/\*[\s\S]*?\*\//g, '');
    const holds = [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].filter(m => /(^|[;\s])container(-type)?:/.test(m[2]!));
    expect(holds.length).toBeGreaterThan(0);
    expect(holds.map(m => m[1]!.trim()).filter(s => /\.shell(?![^,]*[\s>])/.test(s))).toEqual([]);
  });
  // The owner, 28 December: "Why is there a notification on the hamburger, is there something you're supposed to do?"
  // At creation it had said "The party and your aim", and unfolded the options alone (returner-v3-1, P17; OR-12348).
  it('is said by what it unfolds: the options alone before play, the party and the aim in it', () => {
    type App = Parameters<typeof GameMark.row>[0];
    const said = (phase: string) => GameMark.row({ state: { phase } } as unknown as App).said;
    expect([said('creation'), said('play')]).toEqual(['The game\'s options', 'The party and your aim, and the game\'s options']);
  });
  it('marks what is new by the aim, where it is read, and never on the way in; read, the mark is gone', () => {
    const news = [{ text: 'A new aim: find the miller.' }], noted = changed({ surfaces: ['the_journal'] });
    expect(drawn({ news, frame: noted })).toMatch(/aside-aim-of">Your aim<span class="unread"/);
    const mark = (state: object) => renderToStaticMarkup(createElement(GameMark.View,
      { app: app({ aside: undefined, ...state }) }));
    expect(mark({ news })).toBe(mark({}));
    // The page the aims are kept on reads them, whichever it is: with no journal it is the sheet, which never had.
    for (const [surfaces, view] of [[['the_journal'], 'journal'], [[], 'company']] as const) {
      const set: Partial<AppState>[] = [];
      const page = PageCensus.app(changed({ surfaces: [...surfaces] }) as Frame, { news });
      (page as unknown as { setState: (s: Partial<AppState>) => void }).setState = s => { set.push(s); };
      News.read(page, 'hero');
      expect(set).toEqual([]);
      News.read(page, view);
      expect(set).toEqual([{ reading: news, news: [] }]);
    }
  });
  it('is printed by the terminal, its foot\'s rows numbered', async () => {
    const said: string[] = [], log = console.log;
    console.log = (line: string) => { said.push(line); };
    const taking = (answer: string): Asking => ({ ask: () => Promise.resolve(answer), close: () => undefined });
    try {
      await TerminalGame.asked(t.session, 'party', taking(''), { current: frame });
    } finally { console.log = log; }
    const text = said.join('\n');
    expect(text).toMatch(/The party\n {2}.*\n {2}Ilse, .*: \d+ hit points, unhurt/);
    expect(text).toMatch(/\n1\. Options.*\n2\. A new life/);
  });
});
