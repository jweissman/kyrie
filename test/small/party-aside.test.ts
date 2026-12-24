import { beforeAll, describe, expect, it } from 'bun:test';
import { Glob } from 'bun';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Tiny } from '../support/tiny';
import { PartyAside, type Asided, type AsideMember } from '../../src/creation/party-aside';
import { MenuTree } from '../../src/frame/menu-tree';
import { TerminalGame } from '../../src/cli/terminal-game';
import type { Frame } from '../../src/creation/protocol';
import type { CombatScreen, MemberRow, Screen } from '../../src/presentation/screen-types';
import type { Asking } from '../../src/cli/terminal-input';
import type { ReaderApp } from '../../web/reader/reader-app';
import { AsideView } from '../../web/reader/aside-view';
import { AsideStands } from '../../web/reader/aside-stands';

// The party's aside (DR-382, OR-8668; the owner, 28 December: "The 'Game [hamburger]' at the top of every page is
// immersion breaking … It needs to just be a hamburger that activates a thin aside … it should reflect HUD-style
// information about your party, it could bear the book link … it doesn't change or pause the game"): one page of the
// engine's (PartyAside) that the painted page, the Spectrum and the terminal draw alike, made afresh of every frame.
const yard = `
  Place yard "the yard" is room at 0, 0 outdoors.
  Place lane "the lane" is room at 1, 0 outdoors.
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
const app = (state: object) => ({ state: { phase: 'play', frame, aside: 'play', options: {}, open: [], ...state },
  menu: { choices: [] },
  props: { query: new URLSearchParams() }, setState: () => undefined, choose: () => undefined, show: () => undefined,
  opening: { kept: () => undefined, where: () => ({}) } }) as unknown as ReaderApp;
const drawn = (state: object = {}) => renderToStaticMarkup(createElement(AsideView.View, { app: app(state) }));
const words = (html: string) => html.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ');

describe('the party\'s aside', () => {
  it('says who is in the company and how each is, what they go by, the hour and the aim', () => {
    const a = PartyAside.of(frame);
    expect(a.members.map(m => m.name)).toEqual(['Ilse', 'Odo']);
    expect(a.members.every(m => /^\d+, unhurt$/.test(m.said) && !m.down && m.opens?.command === `view:hero:${m.id}`))
      .toBe(true);
    expect(a.when?.hour).toBe(frame.screen.clock);
    expect(a.facts.map(f => f.id)).toEqual(['food', 'coin']);
    // The light only where it bears on anything: the dark with none.
    expect(PartyAside.of(changed({ dark: true })).facts[0]).toEqual({ id: 'light', label: 'Light', value: 'None', pressing: true });
    // Your character, and Yourself, which were the rail's.
    expect(a.rows.map(r => r.choice.label)).toEqual(['Your character', 'Yourself']);
  });
  it('follows play: a wound, what ails them, and one down, with why', () => {
    const hurt = PartyAside.of(changed(members((m, i) => i ? { hp: 0, fallen: 'Dying: 2 rounds left.' }
      : { hp: 1, conditions: ['Poisoned', 'poisoned', 'weary'] })));
    const [ilse, odo] = hurt.members as [AsideMember, AsideMember];
    expect([ilse.said, ilse.ails]).toEqual([`1 of ${ilse.maxHp}`, ['poisoned', 'weary']]);
    expect([odo.said, odo.down]).toEqual(['Down', 'Dying: 2 rounds left.']);
  });
  it('has each as the fight has them in a fight, only to be read, and no row of the place\'s', () => {
    const [ilse, odo] = frame.screen.party as [MemberRow, MemberRow];
    const combat = { allies: [{ id: ilse.id, hp: 2, maxHp: ilse.maxHp, statuses: ['Prone'] },
      { id: odo.id, hp: 0, maxHp: odo.maxHp, statuses: [], down: true }] } as unknown as CombatScreen;
    const a = PartyAside.of(changed({}, { combat }));
    expect(a.members.map(m => [m.said, m.ails, m.opens])).toEqual([[`2 of ${ilse.maxHp}`, ['prone'], undefined],
      ['Down', [], undefined]]);
    expect(a.rows).toEqual([]);
    expect(a.foot.map(r => r.id)).toEqual(['options', 'anew', 'ball', 'quit']);
  });
  it('is its foot alone before play', () => {
    const a = PartyAside.of();
    expect([a.members, a.facts, a.rows, a.when, a.aim]).toEqual([[], [], [], undefined, undefined]);
    expect(a.foot.map(r => r.id)).toEqual(['options', 'ball', 'title']);
  });
  it('is drawn beside play, the first of them large, with the mark that puts it away and no word "game" on that mark', () => {
    const html = drawn();
    expect(html).toMatch(/^<aside class="aside" data-region="aside" aria-label="The party">/);
    expect(html.match(/class="aside-lead"/g)).toHaveLength(1);
    expect(html.match(/class="aside-other"/g)).toHaveLength(1);
    for (const said of ['Ilse', 'Odo', 'Food', 'Your character', 'Yourself', 'Options', 'Save and quit']) {
      expect(words(html)).toContain(said);
    }
    expect(html).toMatch(/<button[^>]*class="game-mark"[^>]*aria-expanded="true"/);
    // The owner, for the third time: no "GAME" (its rows' own sentences may say the game is kept).
    expect(words(html)).not.toMatch(/GAME|\bGame\b/);
    expect(drawn({ aside: undefined })).toBe('');
    // An aside left open before play is not play's, nor play's the making's.
    expect(drawn({ aside: 'before' })).toBe('');
  });
  it('is unfolded and put away with nothing else changed: play is neither left nor paused', () => {
    expect(AsideStands.toggled(app({ aside: undefined }))).toEqual({ aside: 'play', help: false });
    expect(AsideStands.toggled(app({}))).toEqual({ aside: undefined, help: false });
    expect(AsideStands.toggled(app({ phase: 'company', frame: undefined, aside: undefined })).aside).toBe('before');
    expect([AsideStands.open(app({})), AsideStands.open(app({ phase: 'options' }))]).toEqual([true, false]);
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
  it('is printed by the terminal, its rows the commands they stand for', async () => {
    const said: string[] = [], log = console.log;
    console.log = (line: string) => { said.push(line); };
    const taking = (answer: string): Asking => ({ ask: () => Promise.resolve(answer), close: () => undefined });
    try {
      expect(await TerminalGame.asked(t.session, 'party', taking('1'), { current: frame })).toBe('character');
      expect(await TerminalGame.asked(t.session, 'party', taking('2'), { current: frame })).toBe('you');
    } finally { console.log = log; }
    const text = said.join('\n');
    expect(text).toMatch(/The party\n {2}.*\n {2}Ilse, .*: \d+, unhurt/);
    expect(text).toContain('1. Your character\n2. Yourself\n3. Options');
  });
});
