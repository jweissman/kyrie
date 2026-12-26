import { describe, expect, it } from 'bun:test';
import { createElement, type ReactElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import type { Frame } from '../../src/creation/protocol';
import type { SheetPage } from '../../src/frame/sheet-menu';
import { SheetMenu } from '../../src/frame/sheet-menu';
import { CharacterSheet as SheetRowsOf } from '../../src/frame/character-sheet';
import type { CombatScreen, CombatantRow, MemberRow } from '../../src/presentation/screen-types';
import type { ReaderApp } from '../../web/reader/reader-app';
import { CharacterPage } from '../../web/reader/character-page';
import { SheetRows } from '../../web/reader/sheet-rows';
import { FightAtThreshold } from '../../web/reader/stage/fight-at-threshold';
import { FightStage } from '../../web/reader/stage/fight-stage';
import { ZxGrids } from '../../web/reader/spectrum/zx-grid';
import { ZxSides } from '../../web/reader/spectrum/zx-sides';
import { DressVerdicts } from '../support/dress-verdicts';

// What the engine tells, both dresses of the page tell, or say by name why not (OR-11914). That every field is decided
// on is the compiler's (DressVerdicts); that a field said to be told by both is told by both is held here, for a fight
// and a character's sheet, each field given words found nowhere else and looked for on the pages as each dress draws
// them.
type Words = Record<string, string | { painted: RegExp; spectrum: RegExp }>;
class Dresses {
  static readonly fighter = (id: string, over: Partial<CombatantRow>): CombatantRow => ({ id, name: id, line: id, hp: 9,
    maxHp: 9, mana: 0, maxMana: 0, statuses: [], acting: false, down: false, ...over });
  static readonly foe = Dresses.fighter('rat', { name: 'zfoe', told: 'ztold', line: 'zline', intent: 'zbite → Wenna',
    harm: '1 to 6', barrier: 4, statuses: [{ id: 'p', name: 'Zprone', glyph: 'ward', turns: 2, said: 'Zprone.' }] });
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
    Dresses.combat({ time: { beat: 7, full: 9, move: 'zmove' }, company: { direct: true, order: 'hold' } }),
    Dresses.combat({ outcome: 'fighters', after: ['zafter'], cost: ['zcost'] })];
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
    born: { sign: 'Zsign', gifts: ['zgift'] }, heart: { name: 'zheart', line: 'zmend' },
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
    const apps = Dresses.fights.map(combat => Dresses.app({ frame: Dresses.frame({ combat }), view: 'here' }));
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
  static has(want: Words[string] | undefined, side: 'painted' | 'spectrum', page: string): boolean {
    if (typeof want === 'string') { return page.toLowerCase().includes(want.toLowerCase()); }
    return !!want?.[side].test(page);
  }
  // The fields said to be told by both that one dress or the other does not tell.
  static untold(both: readonly string[], words: Words, at: { painted: string; spectrum: string }): string[] {
    return both.flatMap(f => (['painted', 'spectrum'] as const)
      .filter(side => !Dresses.has(words[f], side, at[side])).map(side => `${f}: ${side}`));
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
    const words: Words = { time: 'Beat 7', company: 'Company order', whose: 'Zwhose', head: 'Zhead', grind: 'zgrind',
      halted: 'zhalted', threshold: 'zagainst', coming: 'zcoming', foes: 'ztold', allies: 'Zally', moment: 'not reached you yet',
      reckoned: 'zreckoned', known: 'zknown', standing: 'zstanding', order: 'zsecond', laws: 'zrule', exchanges: 'zexchange',
      after: 'zafter', cost: 'zcost' };
    expect(Dresses.untold(DressVerdicts.combat.both, words, fought)).toEqual([]);
  });
  it('tells each fighter whole on both pages', () => {
    const words: Words = { name: 'Zally', told: 'ztold', line: 'zline', hp: { painted: /\b11 of 13\b/, spectrum: /11\/13/ },
      maxHp: { painted: /\b11 of 13\b/, spectrum: /11\/13/ }, barrier: 'guard',
      temporary: { painted: /13 and 5/, spectrum: /13\+5/ }, statuses: 'zprone', down: 'down', yielded: 'yields',
      intent: 'Wenna', harm: '1 to 6', acting: { painted: /fighter acting/, spectrum: /acting/ } };
    expect(Dresses.untold(DressVerdicts.combatant.both, words, fought)).toEqual([]);
  });
  it('tells a character whole on both sheets', () => {
    const words: Words = { name: 'Zname', line: 'zmage', background: 'Once a zsage', level: { painted: /level 4/i, spectrum: /LEVEL(<[^>]*>|\s|█|░)*4\b/ },
      hp: { painted: /<b>3<\/b> of 17/, spectrum: /3\/17/ }, maxHp: { painted: /of 17/, spectrum: /\/17/ },
      mana: { painted: /<b>2<\/b> of 19/, spectrum: /2\/19/ }, maxMana: { painted: /of 19/, spectrum: /\/19/ },
      progress: 'zprogress', conditions: 'zweary', boons: 'zlit', fallen: 'zfallen', sheet: 'zlore', development: 'zchange',
      made: 'zmade' };
    const likenesses = ['portrait', 'face'];
    expect(Dresses.untold(DressVerdicts.member.both.filter(f => !likenesses.includes(f)), words, sheet)).toEqual([]);
    const facts: Words = { qualities: 'zspry', fighting: 'zfighting', saves: 'zsave', skills: 'zlore', battle: 'zclothing',
      does: 'zburn', spellcasting: 'zslot', burden: 'zburden', specialty: 'zabout', born: 'zgift', heart: 'zmend', perks: 'zlets',
      persona: 'zpersona' };
    expect(Dresses.untold(DressVerdicts.sheet.both, facts, sheet)).toEqual([]);
  });
  it('tells an act\'s figures and a development\'s changes on both sheets', () => {
    const act: Words = { name: 'zburn', kind: 'spell', level: 'first level', yet: 'zsand', dice: 'zdice', average: '2.5', cost: 'zcost',
      left: '8 left today', needs: 'zneeds', dc: 'DC 15', text: 'zrule' };
    expect(Dresses.untold(DressVerdicts.act.both, act, sheet)).toEqual([]);
    const way: Words = { name: 'zdexterity', text: 'zfrom', changes: 'zchange', opens: 'opens zstair' };
    expect(Dresses.untold(DressVerdicts.development.both, way, sheet)).toEqual([]);
  });
});
