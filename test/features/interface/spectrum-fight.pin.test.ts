import { describe, expect, it } from 'bun:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import type { ReaderApp } from '../../../web/reader/reader-app';
import type { CombatScreen, CombatantRow } from '../../../src/presentation/screen-types';
import type { ConditionMark } from '../../../src/presentation/condition-marks';
import { ChoiceList } from '../../../src/presentation/choice-list';
import { ZxFighters } from '../../../web/reader/spectrum/zx-fighter';
import { ZxField } from '../../../web/reader/spectrum/zx-field';
import { ZxSides } from '../../../web/reader/spectrum/zx-sides';
import { ZxGrids } from '../../../web/reader/spectrum/zx-grid';
import { ZxTree } from '../../../web/reader/spectrum/zx-tree';
import { ZxScreen } from '../../../web/reader/spectrum/zx-screen';
import { ZxColour } from '../../../web/reader/spectrum/zx-colour';
import { FightHand } from '../../../src/frame/fight-hand';
import type { HandPath } from '../../../src/frame/hand-walk';
import { RoundsTold } from '../../../src/ui/rounds-told';

// Feature pins: see test/features/choice/consequence.pin.test.ts. Interface › The fight in the Spectrum, broken apart
// (the owner, 29 November: "Certainly combat is the least interesting page in it so far. The combat window needs to be
// completely broken apart (enemies at top left, actions at top right, history at wide log along the bottom)";
// OR-2720): three regions on whole cells, each placed and sized by the grid alone, never by its words; the foes, the
// actions and the log each drawn from the engine's rows (the fight's CombatScreen and the menu it projects,
// ChoiceList.combat); the foe a lit row is aimed at lit, as the engine's row names it. Their boxes held still in a real
// fight as rows are lit and the log grows: test/spectrum-hour-browser, at 1280 and 390.
class Fight {
  static fighter(id: string, name: string, hp: number, extra: Partial<CombatantRow> = {}): CombatantRow {
    return { id, name, line: name, hp, maxHp: 7, mana: 0, maxMana: 0, statuses: [], acting: false, down: false,
      ...extra };
  }
  // What one is under, as the engine's row has it: its name, and how many of their turns it has left where it counts.
  static under(name: string, turns?: number): ConditionMark {
    return { id: name.toLowerCase(), name, glyph: 'ward', ...turns ? { turns } : {}, said: `${name}.` };
  }
  static screen(exchanges = 2): CombatScreen {
    const foes = [Fight.fighter('rat1', 'the first rat', 7), Fight.fighter('rat2', 'the second rat', 3,
      { statuses: [Fight.under('Prone', 1), Fight.under('Guarded')] }), Fight.fighter('rat3', 'the third rat', 0, { down: true })];
    return { turn: 4, actor: 'wenna', actorName: 'Wenna', whose: 'Your turn', ours: true, outcome: null, round: 2, foes,
      allies: [Fight.fighter('wenna', 'Wenna Holt', 12, { maxHp: 14 })], order: ['wenna'], log: [],
      coming: ['The first rat means to bite Wenna.'],
      abilities: [{ id: 'melee', name: 'Strike', text: 'A blow.', cost: 0, price: '', cooldown: 0, scope: 'enemy',
        targets: [{ id: 'rat1', name: 'the first rat', odds: 0.6 }, { id: 'rat2', name: 'the second rat', odds: 0.7 }] },
      { id: 'defend', name: 'Defend', text: 'Guard.', cost: 0, price: '', cooldown: 0, scope: 'self', targets: [] }],
      exchanges: Array.from({ length: exchanges }, (_, i) => ({ n: i + 1, text: `Exchange ${i + 1}: Wenna strikes.`,
        detail: '', round: 1, actor: 'wenna' })) };
  }
  static app(combat: CombatScreen): ReaderApp {
    const frame = { combat, opening: ['Rats come at you from the dark.'], leaf: {},
      screen: { path: [], place: { id: 'stair', name: 'The stair under the fallen stones' }, party: [] } };
    return { state: { phase: 'play', frame }, menu: { sections: ChoiceList.combat(combat) },
      props: { query: new URLSearchParams() }, back: () => undefined, choose: () => undefined } as unknown as ReaderApp;
  }
  static html(combat = Fight.screen(), size: [number, number, number] = [1280, 800, 1]): string {
    const was = ZxGrids.now;
    ZxGrids.now = () => ZxGrids.of(...size);
    try { return renderToStaticMarkup(createElement(ZxSides.Fight, { app: Fight.app(combat) })); }
    finally { ZxGrids.now = was; }
  }
  // Each of the company as drawn: acting or not, the figure, the name, and how they stand (a bar's own word, else what
  // is said).
  static ours(html: string): string[][] {
    const one = new RegExp('<li class="zx-foe([^"]*)" data-ours=.*?data-sprite="([^"]+)".*?name">([^<]+)</span>'
      + '(?:<span class="zx-gauge-value">([^<]+)</span>)?</span>(?:<span class="zx-foe-bar" role="img" aria-label="([^"]+)")?', 'g');
    return [...html.matchAll(one)].map(m => [...m.slice(1, 4), m[4] ?? m[5] ?? '']);
  }
  // Each region's box as drawn: its name and its left, top, width and height.
  static regions(html: string): string[] {
    return [...html.matchAll(/data-region="(foes|actions|log|company)" style="([^"]+?);--zx-h/g)].map(m => `${m[1]} ${m[2]}`);
  }
}

describe('Interface › The fight in the Spectrum, broken apart', () => {
  it('draws the foes at the top left, the actions at the top right, the company under them and the log beside it', () => {
    // A desk's 1280 by 800, thirty-nine cells by twenty-four: the foes and the actions side by side, a cell of the
    // painting over them; under them the log, and at its right the company, as high as their ranks; a phone's 390 by
    // 844, seventeen by thirty-eight: the four stacked. The telling has the rest (DR-631).
    const foes = { left: 1, top: 1, width: 16, height: 9 }, actions = { left: 18, top: 1, width: 20, height: 10 };
    expect(ZxGrids.field(ZxGrids.of(1280, 800, 1), 4)).toEqual({ foes, actions,
      log: { left: 1, top: 12, width: 17, height: 10 }, company: { left: 18, top: 12, width: 20, height: 6 } });
    expect(ZxGrids.field(ZxGrids.of(1280, 800, 1), 1)).toEqual({ foes, actions,
      log: { left: 1, top: 12, width: 26, height: 10 }, company: { left: 27, top: 12, width: 11, height: 4 } });
    expect(ZxGrids.field(ZxGrids.of(390, 844, 3), 4)).toEqual({ foes: { left: 0, top: 0, width: 17, height: 9 },
      company: { left: 0, top: 10, width: 17, height: 6 }, actions: { left: 0, top: 16, width: 17, height: 11 },
      log: { left: 0, top: 28, width: 17, height: 9 } });
    // At one pixel to one the same phone has fewer cells and larger, and its actions no fewer than nine of them: eight
    // had cut what the lit row costs by a pixel at the region's foot.
    expect(ZxGrids.field(ZxGrids.of(390, 844, 1), 4).actions.height).toBe(10);
    // A laptop's short windows, 1366 by 650 and 1536 by 730 (nineteen and twenty-one rows): the keys' two lines are the
    // company's, the actions hold the rest (OR-8748), and the log is a cell nearer them and still a cell above the
    // console's line.
    for (const [w, h] of [[1366, 650], [1536, 730]] as const) {
      const g = ZxGrids.of(w, h, 1), at = ZxGrids.field(g, 4);
      expect(at.actions.height).toBe(ZxGrids.unkeyed);
      expect(at.log.top).toBe(at.foes.top + at.foes.height + 1);
      expect(at.log.top + at.log.height).toBe(g.rows - 2);
      expect(Fight.html(Fight.screen(), [w, h, 1])).not.toContain('class="zx-foot"');
    }
    const html = Fight.html();
    expect(html).toContain('class="zx-foot"');
    expect(Fight.regions(html)).toEqual(['foes left:32px;top:32px;width:512px;height:288px',
      'actions left:576px;top:32px;width:640px;height:320px', 'log left:32px;top:384px;width:832px;height:320px',
      'company left:864px;top:384px;width:352px;height:128px']);
    // No box of words besides them, and no bar over them (DR-630): whose turn it is and the round head the actions.
    expect(html).not.toContain('data-region="box"');
    expect(html).toContain('<h1 class="zx-title" data-slot="header">Your turn<span class="zx-rest"> · Round two</span></h1>');
    expect(html).not.toContain('<header');
  });
  it('heads the fight with whose turn it is and the round, in the engine\'s words, or the place at its threshold, and no red (OR-7457)', () => {
    // The engine's head as the painted page draws it (CombatScreen.head, RoundsTold.head): its words, never the
    // client's own "ROUND 1"; the screen's ink the place's, never the danger's red.
    const head = RoundsTold.head(1), html = Fight.html({ ...Fight.screen(), round: 1, head });
    expect(head).toEqual({ emblem: 'fight', title: 'Round one' });
    expect(html).toContain(`<span class="zx-rest"> · ${head.title}</span></h1>`);
    const at = Fight.html({ ...Fight.screen(), round: 1, head, whose: undefined } as never);
    expect(at).toContain('<h1 class="zx-title" data-slot="header">stair under the fallen stones</h1>');
    expect(html).not.toMatch(/ROUND \d/);
    expect(html).not.toMatch(/#FF0000|#D70000|tone-red|--zx-tone-red/i);
    for (const mode of ZxColour.modes) {
      expect(ZxColour.ink(mode, { depth: 2 }, 'fight')).toEqual(ZxColour.ink(mode, { depth: 2 }, 'scene'));
    }
  });
  it('fixes each region by the grid, never by its words: more foes, a longer log and a lit row move no box', () => {
    for (const size of [[1280, 800, 1], [390, 844, 3]] as [number, number, number][]) {
      const few = Fight.regions(Fight.html(Fight.screen(1), size));
      const many = Fight.screen(30);
      many.foes = [...many.foes, ...Array.from({ length: 9 }, (_, i) => Fight.fighter(`r${i}`, `a rat ${i}`, 7))];
      many.grind = 'Your blows barely bite. It may be time to go.';
      expect(Fight.regions(Fight.html(many, size))).toEqual(few);
      expect(few).toHaveLength(4);
    }
  });
  // On a phone the end of how a fight ended had lain under the telling's fold, below nine cells of which the one row,
  // "Go on", took two (OR-14282).
  it('gives the telling of a fight that has ended the room that its rows no longer need, on a phone', () => {
    const phone = ZxGrids.of(390, 844, 3), during = ZxGrids.field(phone, 2), after = ZxGrids.field(phone, 2, 1);
    expect([after.foes, after.company]).toEqual([during.foes, during.company]);
    expect(after.log.height).toBe(during.log.height + 7);
    expect(after.actions.top + after.actions.height).toBeLessThan(after.log.top);
    const ended = { ...Fight.screen(), outcome: 'fighters' as const };
    const [now, then] = [Fight.screen(), ended].map(c => Fight.regions(Fight.html(c, [390, 844, 3])));
    expect(then).not.toEqual(now!);
    const desk = ZxGrids.of(1280, 800, 1);
    expect(ZxGrids.field(desk, 2, 1)).toEqual(ZxGrids.field(desk, 2));
  });
  it('draws the foes, the actions and the log each from the engine\'s rows', () => {
    const combat = Fight.screen(), html = Fight.html(combat), app = Fight.app(combat);
    // The foes: the fight's own, in its order, each a name, a bar of how hurt it is, and its conditions.
    expect([...html.matchAll(/data-foe="([^"]+)"/g)].map(m => m[1])).toEqual(combat.foes.map(f => f.id));
    expect(ZxSides.field(app.state.frame!).foes.map(f => [f.name, f.value, f.marks]))
      .toEqual([['The first rat', '', []], ['The second rat', '', ['prone 1', 'guarded']], ['The third rat', 'down', []]]);
    expect(html).toMatch(new RegExp('data-foe="rat2".*?<span class="zx-foe-marks"><span>prone 1, guarded<.*?'
      + 'aria-label="badly hurt"><i class="zx-left" style="width:50%"></i></span></li>'));
    // The actions: the fight's hand as the engine asks it, walked a level at a time, under whose turn it is.
    const hand = FightHand.asked(app.state.frame, app.menu.sections);
    const rows = ZxTree.hand(app, hand, { path: [], go: () => undefined });
    expect([...html.matchAll(/data-row="([^"]+)"/g)].map(m => m[1])).toEqual(rows.map(r => r.id));
    expect(html).toMatch(new RegExp('<div class="zx-region-inner"><h1 [^>]*>Your turn<span.*?</h1>'
      + '<div class="zx-text"></div><ol class="zx-rows"'));
    // The log: how the fight began, then each exchange in order, the newest last, each round said where it begins and
    // what came since the company last acted the newest (RoundsTold), then how the fight stands.
    combat.grind = 'Your blows barely bite them.';
    expect(ZxSides.field(app.state.frame!).log.map(l => [l.text, l.kind])).toEqual([['Rats come at you from the dark.',
      'began'], ['Round one', 'round'], ['Exchange 1: Wenna strikes.', 'blow'], ['Exchange 2: Wenna strikes.', 'latest'],
    ['The first rat means to bite Wenna.', 'coming'], ['Your blows barely bite them.', 'stands']]);
    // And what the company is under, a line after it (OR-11335): the same names and turns as the painted page's cards.
    combat.allies = [Fight.fighter('wenna', 'Wenna Holt', 12, { statuses: [Fight.under('Bleeding', 3), Fight.under('Blessed', 9)] })];
    expect(ZxSides.field(app.state.frame!).log.at(-1)).toEqual({ text: 'Wenna Holt bleeding\u00a03, blessed\u00a09.', kind: 'worn' });
    expect(html).toMatch(/data-region="log"[^>]*><div class="zx-region-inner"><div class="zx-log" data-slot="narr/);
  });
  it('says what stands before anyone\'s hit points, a foe\'s guard by name too', () => {
    const combat = Fight.screen();
    combat.foes = [Fight.fighter('rat1', 'the first rat', 7, { barrier: 5, temporary: 2, statuses: [Fight.under('Haste', 3)] })];
    combat.allies = [Fight.fighter('wenna', 'Wenna Holt', 12, { maxHp: 14, temporary: 4 })];
    expect(ZxSides.field(Fight.app(combat).state.frame!).foes.map(f => [f.value, f.marks])).toEqual([['+7', ['guard 5', 'haste 3']]]);
    expect(Fight.html(combat)).toMatch(new RegExp('Wenna Holt</span><span class="zx-gauge-value">\\+4</span></span>'
      + '<span class="zx-foe-bar"[^>]*><i[^>]*></i></span></li>'));
  });
  it('counts no foe it cannot see: in the dark, only whether each stands (OR-11916)', () => {
    const frame = Fight.app(Fight.screen()).state.frame!, dark = { ...frame, screen: { ...frame.screen, dark: true } };
    expect(ZxSides.field(dark).foes.map(f => [f.value, f.bar])).toEqual([['standing', undefined], ['standing', undefined], ['down', undefined]]);
    expect(ZxField.bar(undefined)).toBe('\u00a0'.repeat(8));
  });
  it('tells what the engine tells of a fight: who stands there, how it is reckoned, who acts next, what it cost (OR-11900)', () => {
    const combat = { ...Fight.screen(0), threshold: { against: 'Three rats stand against you.' },
      standing: { danger: 'hard', text: 'You could beat them, but it could go against you, and Wenna could fall.' },
      known: ["Wenna's woodcraft: rats are the worse for fire."], laws: [{ name: 'Smoke', text: 'No one sees far.' }],
      order: ['You', 'the first rat'] } as CombatScreen;
    const log = (c: CombatScreen) => ZxSides.field(Fight.app(c).state.frame!).log.map(l => l.text);
    // How it is reckoned before how it came to this, as whether to engage turns on it.
    expect(log(combat)).toEqual(['Three rats stand against you.',
      'You could beat them, but it could go against you, and Wenna could fall.', 'Rats come at you from the dark.',
      "Wenna's woodcraft: rats are the worse for fire.", 'Smoke: No one sees far.']);
    // Who acts next, and what they mean to do, once it is engaged.
    expect(log({ ...combat, threshold: undefined }).slice(-1)).toEqual(['This round: you, the first rat']);
    // Met before it closes: how near it is, after how it is reckoned from there.
    expect(log({ ...combat, standing: undefined, moment: 'seen', reckoned: 'It is more than you can take.' }))
      .toContain('It is more than you can take. They have not reached you yet.');
    const over = { ...combat, outcome: 'fighters', threshold: undefined, after: ['The rats run.'], cost: ['Wenna 2 lost'] };
    expect(log(over).slice(-2)).toEqual(['The rats run.', 'What it cost: Wenna 2 lost']);
    expect(log(over).join(' ')).not.toContain('This round');
  });
  it('says what a foe is, whom it goes for and what that costs, and one who yields as out of the fight (OR-11901)', () => {
    const combat = Fight.screen();
    combat.foes = [Fight.fighter('m', 'Morrow', 7, { line: 'human thief', intent: 'Stab → you', harm: '1 to 6' }),
      Fight.fighter('n', 'Nab', 1, { line: 'Nab', yielded: true, intent: 'Stab → you' })];
    expect(ZxSides.field(Fight.app(combat).state.frame!).foes.map(f => [f.name, f.value, f.line, f.at, f.harm]))
      .toEqual([['Morrow', '', 'human thief', 'you', '1 to 6'], ['Nab', 'yields', undefined, undefined, undefined]]);
    expect(Fight.html(combat)).toMatch(/zx-foe-line">human thief<.*zx-foe-at">→\u00a0you<.*zx-foe-harm">1 to 6</);
    // Said once of those alike, the first of them still in the fight.
    const alike = (id: string, over = {}) => Fight.fighter(id, id, 7, { line: 'human thief', intent: 'Stab → you', ...over });
    combat.foes = [alike('a', { down: true, hp: 0 }), alike('b'), alike('c')];
    expect(ZxSides.field(Fight.app(combat).state.frame!).foes.map(f => [f.line, f.at]))
      .toEqual([[undefined, undefined], ['human thief', 'you'], [undefined, 'you']]);
  });
  // It had been said three times: in the telling, by "next" on a foe, and by a line filling under every name (DR-631).
  it('says of a fight in active time who comes next once, in the telling, and never the clock (OR-11903, OR-12542)', () => {
    const combat = { ...Fight.screen(0), time: { beat: 3, full: 10, move: 'Strike', mark: 'the first rat', threat: 'rat1' },
      company: { direct: false, order: 'strike' }, order: ['Wenna', 'the first rat'] } as CombatScreen;
    combat.foes[0]!.intent = 'Bite → Wenna'; combat.foes[0]!.harm = '1 to 4';
    combat.foes[0]!.readiness = { points: 7, full: 10, role: 'beast' };
    const field = (c: CombatScreen) => ZxSides.field(Fight.app(c).state.frame!);
    expect(field(combat).log.at(-1)!.text).toBe('Coming up: Wenna, the first rat');
    expect(field(combat).log.map(l => l.text).join(' ')).not.toMatch(/Beat|held|In motion|beast/);
    // On a foe is whom it goes for, and no word nor line of how soon.
    expect(field(combat).foes.map(f => [f.at, f.harm])).toEqual([['Wenna', '1 to 4'], [undefined, undefined], [undefined, undefined]]);
    expect(Fight.html(combat).slice(0, Fight.html(combat).indexOf('data-region="log"'))).not.toMatch(/\bnext\b|zx-ready/);
  });
  // What was reckoned and known at the threshold had been told again in the log of every round, five lines of it, over
  // which the last blows were pushed out of view.
  it('tells the threshold once: engaged, the log is the fight\'s own (OR-12542)', () => {
    const combat = { ...Fight.screen(0), standing: { danger: 'hard', text: 'It could go against you.' },
      known: ["Wenna's woodcraft: rats are the worse for fire."], threshold: { against: 'Three rats stand against you.' } } as CombatScreen;
    const log = (read: boolean) => ZxSides.field(Fight.app(combat).state.frame!, { read }).log.map(l => l.text);
    expect(log(false)).toContain('It could go against you.');
    expect(log(true)).toEqual(['Rats come at you from the dark.', ...log(true).slice(1)]);
    expect(log(true).join(' ')).not.toMatch(/against you|woodcraft/);
  });
  it('lights the foe the lit row is aimed at, as the engine\'s row names it', () => {
    const combat = Fight.screen(), app = Fight.app(combat);
    // Strike opened: whom, each target row naming the foe it is aimed at (Choice.targets, the engine's).
    const hand = FightHand.asked(app.state.frame, app.menu.sections);
    const top = ZxTree.hand(app, hand, { path: [], go: () => undefined });
    expect(top.map(r => r.label)).toContain('Strike…');
    const walk = { path: [{ aim: top.find(r => r.label === 'Strike…')!.id, page: 0 }], go: () => undefined };
    const whom = ZxTree.hand(app, hand, walk);
    expect(whom.map(r => [r.label, r.aims])).toEqual([['the first rat', 'rat1'], ['the second rat', 'rat2']]);
    // Left by the console line's cross, and no row (OR-13469).
    expect(ZxTree.away(hand, walk).rail?.map(m => [m.label, m.glyph])).toEqual([['Not now', 'away']]);
    // The first row lit as the screen comes: aimed at the first rat, which is lit; the others not.
    const parts = { kind: 'fight', id: 'f', lines: [], rows: whom, lit: 0, field: ZxSides.field(app.state.frame!) };
    const html = renderToStaticMarkup(createElement(ZxScreen.View, { parts }));
    expect(html).toContain('<li class="zx-foe lit" data-foe="rat1" aria-current="true">');
    expect(html).toContain('<li class="zx-foe" data-foe="rat2">');
  });
});

describe('Interface › The company in the Spectrum\'s fight', () => {
  // The sitters had stood here as they are painted, on a desk several times the size of the foes (DR-631).
  it('draws the company as the foes are, each their calling\'s figure, by name and, hurt, a bar of what is left (OR-13517)', () => {
    const thief = { trade: { sheet: 'callings', at: 1, of: 7 } }, sheet = 'paintings/figures/callings.png';
    const four = ['Dunstan', 'Naivara', 'Bartholomew', 'Osric'].map((n, i) => Fight.fighter(n, n, 9 - i, { maxHp: 12, acting: i === 1,
      face: { id: n, src: '', medium: `paintings/${n}.jpg`, ...i === 2 ? { figure: `paintings/figure/${n}.webp` } : {} }, ...i < 2 ? thief : {} }));
    const of = (allies: CombatantRow[], size: [number, number, number]) => {
      const html = Fight.html({ ...Fight.screen(), allies }, size), at = html.slice(html.indexOf('data-region="company"'));
      return Fight.ours(at);
    };
    const standing = (long: string) => [['', sheet, 'Dunstan', 'hurt'],
      [' acting', sheet, 'Naivara', 'hurt'],
      ['', 'paintings/figure/Bartholomew.webp', long, 'badly hurt'], ['', 'paintings/Osric.jpg', 'Osric', 'badly hurt']];
    // A name longer than its place is cut to it, never run into the next.
    expect(of(four, [1280, 800, 1])).toEqual(standing('Bartholomew'));
    expect(of(four, [390, 844, 1])).toEqual(standing('Bartholom'));
    // One figure for both sides, and nothing larger on the page; the word for how hurt anyone is a reader's alone.
    const html = Fight.html({ ...Fight.screen(), allies: four });
    expect(new Set(html.match(/<canvas class="zx-sprite" width="\d+" height="\d+"/g))).toEqual(new Set(['<canvas class="zx-sprite" width="32" height="36"']));
    expect(html.replace(/<[^>]*>/g, ' ')).not.toMatch(/hurt|near death/);
    expect(of(four.map(f => ({ ...f, hp: 0, down: true })), [390, 844, 3]).map(o => o[3])).toEqual(Array(4).fill('down'));
  });
});
describe('Interface › What a fight asks in the Spectrum', () => {
  // The site's own page had listed the raw kinds of move: no Engage or Flee as a fight began, and none of the fighter's
  // own moves by name, only "Abilities…" (impatient-presser-v3-7, P48 to P53; OR-11889).
  it('asks a fight as every dress does: Engage or Flee first, then the blow and what would do most, by name', () => {
    const move = (id: string, name: string, rank: number) => ({ id, name, text: `${name}.`, cost: 0, price: '', cooldown: 0,
      scope: 'self', rank, targets: [] });
    const combat = { ...Fight.screen(0), threshold: { against: 'Three rats stand against you.' } };
    combat.abilities = [...combat.abilities, move('cleave', 'Cleave', 9), move('taunt', 'Taunt', 2), move('flee', 'Flee', 0),
      move('engage_time', 'Engage in active time', 0)] as typeof combat.abilities;
    const app = Fight.app(combat), hand = FightHand.asked(app.state.frame, app.menu.sections);
    let path: HandPath = [];
    const walk = () => ({ path, go: (p: HandPath) => { path = p; } }), rows = () => ZxTree.hand(app, hand, walk());
    const cross = () => ZxTree.away(hand, walk()).rail?.[0];
    const press = (label: string) => { rows().find(r => r.label === label)!.go!(); };
    expect(rows().map(r => r.label)).toEqual(['Engage', 'Flee', 'Fight by rounds…']);
    expect(rows()[0]!.say).toBe('turns come by speed; time waits for your order');
    press('Fight by rounds…');
    expect(rows().map(r => r.label).slice(0, 2)).toEqual(['Strike…', 'Cleave']);
    press('Strike…');
    expect(rows().map(r => r.label)).toEqual(['the first rat', 'the second rat']);
    // Each page turned to left by the console line's cross and Escape, and no row of it; the hand's first rows by none:
    // the way out of a fight is a row (OR-13469).
    cross()!.go();
    expect(cross()).toBeUndefined();
    press('More…');
    expect(rows().map(r => r.label)).not.toContain('Back');
    ZxTree.away(hand, walk()).back!();
    expect(rows().map(r => r.label)[0]).toBe('Strike…');
    // And what the pace and an order come to is said on their rows.
    const timed = { ...combat, threshold: undefined, time: { beat: 0, full: 100, move: 'Strike' }, abilities: [...combat.abilities,
      move('company_strike', 'Company, strike', 0), move('company_hold', 'Company, hold', 0)] } as unknown as CombatScreen;
    const said = ChoiceList.combat(timed).flatMap(x => x.choices)
      .filter(c => /Company|Engage/.test(c.label)).map(c => c.note);
    expect(said).toEqual(['turns come by speed; time waits for your order',
      expect.stringContaining('you too, this turn: each strikes'),
      expect.stringContaining('you too, this turn: no one strikes; each covers')]);
  });
});
describe('Interface › The fight in the Spectrum: a figure danced', () => {
  it('stands under the dancer\'s own name, in view at any size, and is no line of the log (OR-13702)', () => {
    const steps = ['a flourish', 'a guard'], combat = Fight.screen(), under = [{ ...Fight.under('The dance'), steps }];
    combat.allies = [Fight.fighter('sibyl', 'Sibyl', 7, { statuses: under })];
    expect(ZxSides.field(Fight.app(combat).state.frame!).log.filter(l => l.kind === 'worn')).toEqual([]);
    expect(Fight.html(combat, [390, 844, 3]))
      .toMatch(/data-ours="sibyl".*?name">Sibyl<.*?a flourish, a guard<\/span><\/span><\/li>/);
    // In a place of few letters without its articles, or its last step alone.
    expect(ZxFighters.figure(steps, 16)).toBe('flourish, guard');
    expect(ZxFighters.beside({ value: '+5', steps }, 12)).toBe('+5 · guard');
  });
});
