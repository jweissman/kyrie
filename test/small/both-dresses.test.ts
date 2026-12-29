import { describe, expect, it } from 'bun:test';
import { createElement, type ReactElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import type { Entry, Frame } from '../../src/creation/protocol';
import type { SheetPage } from '../../src/frame/sheet-menu';
import { SheetMenu } from '../../src/frame/sheet-menu';
import { Notebook } from '../../src/frame/notebook';
import { CharacterSheet as SheetRowsOf } from '../../src/frame/character-sheet';
import type { CombatScreen, CombatantRow, MemberRow, Screen } from '../../src/presentation/screen-types';
import type { Choice } from '../../src/presentation/choice-list';
import { StoryTold } from '../../src/frame/story-told';
import type { TalkAsked } from '../../src/frame/talk-question';
import { TradeQuestion } from '../../src/frame/trade-question';
import type { Ware } from '../../src/frame/wares';
import type { ReaderApp } from '../../web/reader/reader-app';
import { CharacterPage } from '../../web/reader/character-page';
import { Sheet } from '../../web/reader/sheet';
import { SheetRows } from '../../web/reader/sheet-rows';
import { Act } from '../../web/reader/stage/act';
import { FightAtThreshold } from '../../web/reader/stage/fight-at-threshold';
import { FightStage } from '../../web/reader/stage/fight-stage';
import { TalkStage } from '../../web/reader/stage/talk-stage';
import { ZxGrids } from '../../web/reader/spectrum/zx-grid';
import { ZxScreen } from '../../web/reader/spectrum/zx-screen';
import { ZxSides } from '../../web/reader/spectrum/zx-sides';
import { ZxTrade } from '../../web/reader/spectrum/zx-trade';
import { Averil } from '../support/averil';
import { DressVerdicts } from '../support/dress-verdicts';
import { SheetFacts } from '../../src/frame/sheet-facts';
import { WhereTold } from '../../src/frame/where-told';
import { Told } from '../../web/reader/stage/told';
import { ZxPlay } from '../../web/reader/spectrum/zx-play';

// What the engine tells, both dresses of the page tell, or say by name why not (OR-11914). That every field is decided
// on is the compiler's (DressVerdicts); that a field said to be told by both is told by both is held here, for a fight
// and a character's sheet, each field given words found nowhere else and looked for on the pages as each dress draws
// them.
type Words = Record<string, string | { painted: RegExp; spectrum: RegExp }>;
class Dresses {
  static readonly fighter = (id: string, over: Partial<CombatantRow>): CombatantRow => ({ id, name: id, line: id, hp: 9,
    maxHp: 9, mana: 0, maxMana: 0, statuses: [], acting: false, down: false, ...over });
  static readonly foe = Dresses.fighter('rat', { name: 'zfoe', told: 'ztold', line: 'zline', intent: 'zbite → Wenna',
    harm: '1 to 6', barrier: 4, statuses: [{ id: 'p', name: 'Zprone', glyph: 'ward', turns: 2, said: 'Zprone.' }],
    face: { id: 'z', src: 'z.webp', medium: 'z.webp', figure: 'zcut.webp', mirrored: true } });
  static readonly ally = Dresses.fighter('wenna', { name: 'Zally', line: 'zkind', hp: 11, maxHp: 13, temporary: 5, acting: true });
  static combat(over: Partial<CombatScreen>): CombatScreen {
    return { turn: 1, actor: 'wenna', actorName: 'Zally', whose: 'Zwhose turn', ours: true, outcome: null, round: 1,
      head: { emblem: 'fight', title: 'Zhead' }, foes: [Dresses.foe, Dresses.fighter('dead', { down: true, hp: 0 }),
        Dresses.fighter('beaten', { yielded: true, hp: 1 })], allies: [Dresses.ally], abilities: [], order: [], log: [],
      exchanges: [], ...over };
  }
  // A fight at its threshold, under way, in active time, and over.
  static readonly fights: readonly CombatScreen[] = [
    Dresses.combat({ threshold: { against: 'zagainst' }, standing: { text: 'zstanding', danger: 'fair' }, moment: 'seen',
      reckoned: 'zreckoned', known: ['zknown'], laws: [{ name: 'Zlaw', text: 'zrule' }] } as Partial<CombatScreen>),
    Dresses.combat({ foes: [{ ...Dresses.foe, acting: true }], exchanges: [{ n: 1, text: 'zexchange', detail: '', round: 1, actor: 'wenna' }], coming: ['zcoming'],
      grind: 'zgrind', halted: 'zhalted', order: ['zfirst', 'zsecond'] }),
    Dresses.combat({ foes: [{ ...Dresses.foe, readiness: { points: 3, full: 9, role: 'zrole' } }],
      time: { beat: 7, full: 9, move: 'zmove' }, company: { direct: true, order: 'hold' } }),
    Dresses.combat({ outcome: 'fighters', after: ['zafter'], cost: ['zcost'],
      onward: [{ id: 'trial:company', label: 'Zonward', command: 'trial:company', tone: 'company' }] })];
  static readonly member = { id: 'averil', name: 'Zname', line: 'zmage', level: 4, hp: 3, maxHp: 17, mana: 2, maxMana: 19,
    conditions: ['zweary'], boons: ['zlit'], fallen: 'zfallen', background: 'Zsage', experience: 40, acts: [],
    progress: 'zprogress', toward: { level: 5, have: 40, need: 100, ready: false }, next: ['zprogress'], made: 'zmade.', gold: 0, attributes: {}, abilities: [],
    development: { left: 1, options: [{ kind: 'quality', id: 'dexterity', name: 'Zdexterity', text: 'zfrom', changes: ['zchange'],
      opens: ['zstair'], command: 'raise_quality(averil, dexterity)' }] },
    sheet: { qualities: [{ id: 'dexterity', name: 'Zquality', short: 'ZQU', mod: 3, said: 'zspry', score: 16, base: 16, word: '',
      fight: 0, check: 0, rests: 'zrests' }], skills: [{ id: 'l', name: 'zlore', text: '', from: '', check: 5 }],
    saves: [{ label: 'x', value: '', line: 'zsave', against: 'zpoison' }], fighting: [{ label: 'Zevade', value: 'zfighting' }],
    battle: { armour: 7, worn: 'zclothing' }, worn: [], burden: { said: 'zburden' },
    does: [{ id: 'burn', name: 'zburn', kind: 'spell', level: 1, dice: 'zdice', average: 2.5, cost: 'zcost', left: 8, needs: 'zneeds',
      dc: 15, from: 'book', text: 'zrule' }, { id: 'sand', name: 'zsand', kind: 'spell', level: 3, yet: true, from: 'book', text: '' }],
    spellcasting: { dc: 14, levels: [{ level: 1, ready: 1, spent: 1, slots: [{ id: 'a', name: 'zslot', ready: true }] }] },
    perks: [{ name: 'Zperk', lets: 'zlets' }], specialty: { name: 'Zspecialty', about: 'zabout', of: 'zof', prayers: false },
    born: { sign: 'Zsign', gifts: ['zgift'] }, apart: { name: 'Zapart', line: 'zknack' },
    heart: { name: 'zheart', line: 'zmend' },
    persona: { told: 'zpersona', like: '', words: [] } } } as unknown as MemberRow;
  static app(state: object, page?: SheetPage): ReaderApp {
    return { state: { phase: 'play', view: 'company', member: 'averil', options: {}, open: [], ...state },
      attention: { kind: 'place' }, menu: { choices: [], sections: [], ...page ? { page } : {} },
      props: { query: new URLSearchParams() } } as unknown as ReaderApp;
  }
  static frame(over: object): Frame {
    return { title: 'the land', opening: ['zbegan'], leaf: {}, entries: [], screen: { elapsed: 0, dark: true, running: true, path: [],
      place: { id: 'p', name: 'the stair' }, party: [Dresses.member], items: [], unplaced: [], camp: [], people: [], things: [],
      exits: [], purse: { coin: 0, rations: 0, other: [] }, aims: [], bonds: [] }, ...over } as unknown as Frame;
  }
  static drawn(...pages: ReactElement[]): string {
    const was = ZxGrids.now;
    ZxGrids.now = () => ZxGrids.of(1280, 800, 1);
    try { return pages.map(p => renderToStaticMarkup(p)).join('\n').replace(/[‘’]/g, '\''); } finally { ZxGrids.now = was; }
  }
  static fought(): { painted: string; spectrum: string } {
    const apps = Dresses.fights.map(combat => {
      const app = Dresses.app({ frame: Dresses.frame({ combat }), view: 'here' }), choices = combat.onward;
      // The rows of its end, as the engine asks them (FightHand).
      return choices ? Object.assign(app, { menu: { choices, sections: [{ id: 'onward', title: '', tone: 'way', choices }] } }) : app;
    });
    const threshold = createElement(FightAtThreshold.View, { app: apps[0]!, engage: () => undefined });
    return { painted: Dresses.drawn(threshold, ...apps.map(app => createElement(FightStage.View, { app }))),
      spectrum: Dresses.drawn(...apps.map(app => createElement(ZxSides.Fight, { app }))) };
  }
  // The first page of the sheet, the page of each thing read of them, what they carry, and a development to spend.
  static sheet(): { painted: string; spectrum: string } {
    const frame = Dresses.frame({}), sections = SheetRowsOf.character(frame.screen, 'averil');
    const apps = ['', 'read', 'act:burn', 'quality:dexterity', 'carries', 'spend'].map(page => Dresses.app({ frame, sheet: page },
      SheetMenu.character(frame.screen, sections, { member: 'averil', page })!));
    const painted = apps.flatMap(app => [createElement(CharacterPage.View, { app }),
      createElement(SheetRows.View, { app })]);
    return { painted: Dresses.drawn(...painted),
      spectrum: Dresses.drawn(...apps.map(app => createElement(ZxSides.Book, { app }))) };
  }
  // The log: two entries asked for, and one come since, with an answer told twice.
  static log(): { painted: string; spectrum: string } {
    const entry = (id: number, over: object) => ({ id, at: '', elapsed: 0, place: 'stair', placeName: 'zstair', tone: 'act',
      title: '', notes: [], lines: [], ...over }) as unknown as Entry;
    const long = `Zlong ${'and on '.repeat(12)}`, first = entry(1, { said: 'Press the zdoor', lines: ['It gives.', long] });
    const story = [first, entry(2, { said: 'Press it again', lines: [long], notes: ['zcoin spent'] })];
    const app = Dresses.app({ view: 'story', story, frame: Dresses.frame({ entries: [story[1],
      entry(3, { place: 'yard', placeName: 'zyard', lines: ['Zsince.'] })] }) });
    return { painted: Dresses.drawn(createElement(Sheet.View, { app })),
      spectrum: Dresses.drawn(createElement(ZxSides.Book, { app })) };
  }
  // A counter: a lamp, armour beyond the purse, and a spear better than what is carried.
  static trade(): { painted: string; spectrum: string } {
    const buy = (id: string, command?: string, versus?: string) => ({ id, label: `Z${id}`, tone: 'person',
      ...command ? { command } : { disabled: 'It costs 100 coin.' }, ...versus ? { versus } : {} }) as Choice;
    const wares: Ware[] = [{ name: 'lamp', kind: 'lamp', price: 7, stock: 2, use: 'zburns oil', buy: buy('lamp', 'buy(lamp)') },
      { name: 'plate', kind: 'plate', price: 100, stock: 1, use: 'zarmour', buy: buy('plate') },
      { name: 'spear', kind: 'spear', price: 3, stock: 1, use: 'zweapon', buy: buy('spear', 'buy(spear)', 'zbetter') }];
    const asked = TradeQuestion.rows({ sales: [], services: [], wares, short: [] }, { page: 0, who: 'Zkeeper', purse: 12 });
    const talk = { talk: { subject: { id: 'k', name: 'Zkeeper' } }, trading: true, dismiss: TradeQuestion.back, ...asked,
      marks: {}, lines: [], buys: [] };
    const app = Dresses.app({ frame: Dresses.frame({ question: { talk } }) });
    const q = talk as unknown as TalkAsked, parts = ZxTrade.parts(app), said = parts.rows.map(r => r.say).join('\n');
    return { painted: Dresses.drawn(createElement(TalkStage.Trading, { app, q, draw: Act.draw(app) })),
      spectrum: `${said}\n${Dresses.drawn(createElement(ZxScreen.View, { parts }))}` };
  }
  static has(want: Words[string] | undefined, side: 'painted' | 'spectrum', page: string): boolean {
    if (typeof want === 'string') { return page.toLowerCase().includes(want.toLowerCase()); }
    return !!want?.[side].test(page);
  }
  // The fields said to be told by both that one dress or the other does not tell.
  static untold(both: readonly string[], words: Words, at: { painted: string; spectrum: string }): string[] {
    return both.flatMap(f => (['painted', 'spectrum'] as const)
      .filter(side => !Dresses.has(words[f], side, at[side])).map(side => `${f}: ${side}`));
  }
  // Where the company is, headed the same in both dresses (OR-11913): the Spectrum's head had named the room alone, and
  // said nothing of the country or the chapter a place opens.
  static at(name: string, path: [string, string][], leaf: Partial<Frame['leaf']> = {}): Frame {
    return { title: 'the Reedlands', leaf, screen: { elapsed: 0, place: { id: 'p', name },
      path: path.map(([kind, n]) => ({ id: n, kind, name: n })), purse: { coin: 0, rations: 0 },
      aims: [] } } as unknown as Frame;
  }
  static head(frame: Frame): string[] | undefined {
    return ZxPlay.head({ state: { frame, options: {} } } as unknown as ReaderApp, frame).head;
  }
}

describe('what the engine tells, in both dresses', () => {
  const fought = Dresses.fought(), sheet = Dresses.sheet(), all = Object.entries(DressVerdicts.every);
  const reasoned = /^(engine|neither|painted only|spectrum only): .{12,}/;
  it('gives every field one verdict, and a reason wherever a dress leaves it out', () => {
    for (const [type, verdicts] of all) {
      const listed = Object.values(verdicts).flat();
      expect([type, listed.filter((f, i) => listed.indexOf(f) !== i)]).toEqual([type, []]);
      for (const why of Object.keys(verdicts).filter(k => k !== 'both')) {
        expect([type, why]).toEqual([type, expect.stringMatching(reasoned)]);
      }
    }
  });
  it('tells a fight whole on both pages', () => {
    const words: Words = { whose: 'Zwhose', head: 'Zhead', grind: 'zgrind',
      // Over the rows, where the eye is as the fight stops, and never in the log alone (OR-12266).
      halted: { painted: /class="turn"(?:(?!class="moves").)*Stopped: zhalted/s,
        spectrum: /zx-actions-region(?:(?!zx-rows).)*Stopped: zhalted/s }, threshold: 'zagainst', coming: 'zcoming', foes: 'ztold', allies: 'Zally', moment: 'not reached you yet',
      reckoned: 'zreckoned', known: 'zknown', standing: 'zstanding', order: 'zsecond', laws: 'zrule', exchanges: 'zexchange',
      after: 'zafter', cost: 'zcost', onward: 'zonward' };
    expect(Dresses.untold(DressVerdicts.combat.both, words, fought)).toEqual([]);
  });
  it('tells each fighter whole on both pages', () => {
    const words: Words = { name: 'Zally', told: 'ztold', line: 'zline', 
      // How hurt, and never the count of it (OR-13517): a meter, and in a word to a reader.
      hp: { painted: /<i style="width:84\./, spectrum: /aria-label="hurt"><i class="zx-left"/ },
      maxHp: { painted: /class="hurt hurt"/, spectrum: /aria-label="hurt"/ }, barrier: 'guard',
      temporary: { painted: /5 temporary hit points/, spectrum: /\+5/ }, statuses: 'zprone', down: 'down', yielded: 'yields',
      intent: 'Wenna', harm: '1 to 6', acting: { painted: /fighter acting/, spectrum: /acting/ },
      readiness: { painted: /class="readiness"/, spectrum: /class="zx-ready"/ } };
    expect(Dresses.untold(DressVerdicts.combatant.both, words, fought)).toEqual([]);
    // A double of someone's, turned about (OR-12265).
    expect(fought.painted).toMatch(/class="face mirrored"/);
    expect(fought.spectrum).toMatch(/class="zx-foe[^"]* mirrored"/);
  });
  it('tells a character whole on both sheets', () => {
    const words: Words = { name: 'Zname', line: 'zmage', background: 'Once a zsage', level: { painted: /level 4/i, spectrum: /LEVEL(<[^>]*>|\s|█|░)*4\b/ },
      hp: { painted: /class="hp"[^>]*><i style="width:17\.6/, spectrum: /HEALTH<\/span><span[^>]*>█░+/ },
      maxHp: { painted: /<b>17<\/b>/, spectrum: /░<\/span><span class="zx-gauge-value">17</ },
      mana: { painted: /<b>2<\/b> of 19/, spectrum: /2\/19/ }, maxMana: { painted: /of 19/, spectrum: /\/19/ },
      progress: 'zprogress', conditions: 'zweary', boons: 'zlit', fallen: 'zfallen', sheet: 'zlore', development: 'zchange',
      made: 'zmade' };
    const likenesses = ['portrait', 'face'];
    expect(Dresses.untold(DressVerdicts.member.both.filter(f => !likenesses.includes(f)), words, sheet)).toEqual([]);
    const facts: Words = { qualities: 'zspry', fighting: 'zfighting', saves: 'zsave', skills: 'zlore', battle: 'zclothing',
      does: 'zburn', spellcasting: 'zslot', burden: 'zburden', specialty: 'zabout', born: 'zgift',
      apart: 'zknack', heart: 'zmend', perks: 'zlets',
      persona: 'zpersona' };
    expect(Dresses.untold(DressVerdicts.sheet.both, facts, sheet)).toEqual([]);
  });
  it('tells the log whole on both pages: where, what was done, what was told once, and what was spent', () => {
    const log = Dresses.log(), words: Words = { placeName: 'zyard', said: 'Press the zdoor', lines: 'Zsince.', notes: 'zcoin spent' };
    expect(Dresses.untold(DressVerdicts.entry.both, words, log)).toEqual([]);
    for (const page of [log.painted, log.spectrum]) {
      expect([page.split('Zlong').length - 1, page.split('Zstair').length - 1]).toEqual([1, 1]);
      expect(page).toContain(StoryTold.again);
    }
  });
  it('tells what a ware costs, what it is for and how it compares on both counters', () => {
    const trade = Dresses.trade(), words: Words = { coin: '7', left: '2 left', use: 'zburns oil', versus: 'zbetter',
      dear: { painted: /choice-row shut[^>]*data-choice="plate"/, spectrum: /dear/ } };
    expect(Dresses.untold(DressVerdicts.priced.both, words, trade)).toEqual([]);
    for (const page of [trade.painted, trade.spectrum]) { expect(page).not.toContain('zweapon'); }
  });
  // And over the aims already met, which had stood between it and what is still to do (OR-12475).
  it('tells what the company asked after on both sheets, under a heading of its own, before the aims met', () => {
    const { screen } = Dresses.frame({});
    const frame = Dresses.frame({ screen: { ...screen, objectives: [], deadlines: [], knowledge: [], done: [],
      surfaces: [], askedAfter: [{ id: 'dog', text: 'Go to the zdale.', told: 'Znan told you: Zdog.' }],
      ended: [{ id: 'cat', how: 'met', text: 'Zcat.' }] } });
    const app = Dresses.app({ frame }, SheetMenu.character(frame.screen, [], { member: 'averil', page: SheetMenu.aims },
      Notebook.of(frame.screen))!);
    for (const page of [createElement(SheetRows.View, { app }), createElement(ZxSides.Book, { app })]) {
      expect(Dresses.drawn(page)).toMatch(/What you asked after[^]*Znan told you: Zdog\.[^]*Met: Zcat\./i);
    }
  });
  it('tells an act\'s figures and a development\'s changes on both sheets', () => {
    const act: Words = { name: 'zburn', kind: 'spell', level: 'first level', yet: 'zsand', dice: 'zdice', average: '2.5', cost: 'zcost',
      left: '8 left today', needs: 'zneeds', dc: 'DC 15', text: 'zrule' };
    expect(Dresses.untold(DressVerdicts.act.both, act, sheet)).toEqual([]);
    const way: Words = { name: 'zdexterity', text: 'zfrom', changes: 'zchange', opens: 'opens zstair' };
    expect(Dresses.untold(DressVerdicts.development.both, way, sheet)).toEqual([]);
  });
});

describe('A character\'s sheet, in both dresses', () => {
  const m = Averil.member, said = SheetFacts.read(m).map(f => SheetFacts.line(f));
  it('says all of them once, in sentences', () => {
    expect(said).toEqual(['Armour class 7, clothing. Lower is harder to hit.',
      'Knows lore (never fails).', 'Holds a lit torch.', 'Saves: CON save +2, against poison.',
      'To evade: 18 or more avoids a hit.', 'Spells resisted at DC 13.',
      'First level: 1 of 2 ready: Burning Hands; Sleep, spent.', 'Not yet: sandstorm (third level).',
      'Fence. Sells what others will not buy.', 'Evoker. You call fire. Averil\'s first spells are of evocation.',
      'Born under the Fox. Sly: hard to follow.', 'An inventor at heart. Can mend a lock.',
      'Once a sage.', 'Averil keeps a dagger close.']);
    expect(ZxSides.known(m, 'read').map(l => l.text)).toEqual(said);
    expect(ZxSides.known(m, 'quality:dexterity')).toEqual([]);
  });
  it('says how they stand, what holds them and what helps them, and what follows for the fallen', () => {
    expect(ZxSides.who(m)[0]!.text).toBe('elf mage, badly hurt, weary, lit by a torch');
    expect(SheetFacts.stands({ ...m, conditions: [], boons: [], fallen: 'dead by dawn' })).toBe('elf mage, dead by dawn');
  });
  it('gives an act its figures on the page of its rule, its own difficulty only where the spells\' is another', () => {
    expect(ZxSides.known(m, 'act:burning_hands').map(l => l.text))
      .toEqual(['1d4 fire, 2.5 on average, DC 15, a first-level slot, 2 left today.']);
    expect(SheetFacts.act(Averil.spell, 15)).not.toContain('DC');
  });
  it('says on the row that spends a development what it would change and open', () => {
    const rows = SheetRowsOf.character({ party: [m], items: [], unplaced: [] } as unknown as Screen)
      .find(s => s.id === 'development')!.choices;
    expect(rows.map(r => r.about)).toEqual(['15 → 16. Armour class 6 → 5. Opens the narrow stair.']);
    const painted = renderToStaticMarkup(createElement(CharacterPage.Development, { member: m }));
    for (const s of ['15 → 16', 'Armour class 6 → 5', 'Opens the narrow stair']) { expect(painted).toContain(s); }
  });
  it('sets its first words apart on the painted page, from the same telling', () => {
    expect(renderToStaticMarkup(createElement(CharacterPage.Build, { member: m })))
      .toContain('<b>Born under the Fox.</b> Sly: hard to follow.');
  });
});

describe('where the company is, in both dresses', () => {
  it('names the town, the site or the level a room is in, and never what the name says already', () => {
    expect(Dresses.head(Dresses.at('the guard room', [['settlement', 'Hythe'], ['room', 'the guard room']])))
      .toEqual(['The guard room', 'Hythe']);
    expect(Dresses.head(Dresses.at('the market of Hythe', [['settlement', 'Hythe']])))
      .toEqual(['The market of Hythe', 'the Reedlands']);
    expect(WhereTold.nearest(Dresses.at('the long stair', [['site', 'the old dead'], ['level', 'the long halls']])))
      .toEqual(['the long halls', 'the old dead']);
  });
  it('says the country and the chapter a place opens', () => {
    const into = Dresses.at('the green', [], { heading: { kind: 'country', title: 'the Marches' } });
    expect(ZxPlay.told({ state: {} } as unknown as ReaderApp, into)[0]).toEqual({ text: 'Into the Marches', kind: 'heading' });
    expect(renderToStaticMarkup(createElement(Told.Heading, { frame: into }))).toContain('>Into the Marches</p>');
    expect(WhereTold.heading({ heading: { kind: 'chapter', title: 'the long night' } })).toBe('The long night');
  });
});
