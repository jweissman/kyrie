import { describe, expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import type { ReaderApp } from '../../web/reader/reader-app';
import type { Frame } from '../../src/creation/protocol';
import type { Choice } from '../../src/presentation/choice-list';
import { Grave } from '../../src/presentation/grave';
import { Presses } from '../../src/presentation/press';
import { Emphasis } from '../../src/presentation/emphasis';
import type { Ground } from '../../src/presentation/glance-types';
import { RowDepth, type Depth, type Why } from '../../src/frame/row-depth';
import { SceneTold } from '../../src/frame/scene-told';
import { ZxPlay } from '../../web/reader/spectrum/zx-play';
import { ZxSaid } from '../../web/reader/spectrum/zx-said';
import { ZxRows, type ZxRow } from '../../web/reader/spectrum/zx-rows';
import { ZxKeys } from '../../web/reader/spectrum/zx-keys';
import { ZxScreen, type ZxParts } from '../../web/reader/spectrum/zx-screen';

// What a press costs, risks or asks is never cut in the Spectrum (OR-11206, the wanderer's run of 24 December, at
// 1280 by 800: a dark card held to with "Price:…" unread; "they are more than the compan…"; and "Choose it again to do
// it." lost, so that Attack looked dead). Each row's cost and warning are said first and have their room under the rows
// whichever is lit; the rest is what gives way; and what a grave act chosen once asks is told whole with the scene.
class Said {
  static readonly css = readFileSync(join(import.meta.dir, '../../web/reader/spectrum.css'), 'utf8')
    .replace(/\/\*[\s\S]*?\*\//g, '');
  static readonly wolves: Choice = { id: 'attack', label: 'Attack the wolves of the hollow', tone: 'creature',
    command: 'attack(wolves)', note: '10 minutes', grave: 'they are more than the company can take' } as Choice;
  static why(aspect: Why['aspect'], said: string): Why { return { aspect, means: Emphasis.word(aspect), said } as Why; }
  static row(armed: boolean) {
    const c = Said.wolves, depth: Depth = { intent: c.label, title: c.label, why: [Said.why('undertaking', 'the wolves stand in its way'),
      Said.why('danger', 'more than the company can take')] };
    const app = { state: { frame: { screen: {}, leaf: {}, question: { focus: { kind: 'place' },
      ...armed ? { armed: { command: c.command, said: Grave.said(c)! } } : {} } } },
    props: { query: new URLSearchParams() } } as unknown as ReaderApp;
    return ZxPlay.row(app, c, { depths: { attack: depth } });
  }
  static html(parts: Partial<ZxParts>): string {
    return renderToStaticMarkup(createElement(ZxScreen.View, { parts: { kind: 'scene', id: 'p', lines: [], rows: [],
      lit: 0, ...parts } }));
  }
}
describe('what a press costs, risks or asks, in the Spectrum', () => {
  it('is said first, the price and the warning before why the act is the aim\'s', () => {
    const row = Said.row(false);
    expect(row.say).toBe('10 minutes · Danger: more than the company can take');
    expect(row.more).toBe('Your aim: the wolves stand in its way');
    expect(ZxRows.said(row)).toBe(`${row.say} · ${row.more}`);
  });
  it('is never the colour\'s own why said twice (seen for yourself: OR-11586)', () => {
    const said = 'you saw it yourself', asks = 'Ask whose boots stand there';
    const row = ZxRows.words('t', asks, { t: { intent: asks, title: asks, why: [Said.why('knowledge', said)] } }, said);
    expect(ZxRows.said(row)).toBe('To learn: you saw it yourself');
  });
  // "To learn: Beatrix told you" stood under "Talk to Beatrix" (the careful reader's run of 25 December, P106).
  it('is more to learn, where the why is how the company knows some of it already (OR-11652)', () => {
    const asks = 'Ask Beatrix about the sluices', said = (ground: Partial<Ground>, note = '') => {
      const g = { aspect: 'knowledge', signal: 'inferred', ...ground } as Ground;
      const why = RowDepth.why([{ witnesses: [{ aspects: ['knowledge'], grounds: [g] }] }] as never);
      return ZxRows.said(ZxRows.words('t', asks, { t: { intent: asks, title: asks, why } }, note));
    };
    expect(said({ source: 'testimony', fact: 'sluices', said: 'Beatrix told you some of it' }, 'Beatrix told you'))
      .toBe('To learn more: Beatrix told you some of it');
    expect(said({ source: 'perception', said: 'a closer look would tell you something' }))
      .toBe('To learn: a closer look would tell you something');
  });
  // Asked of a page as it stood, and left standing once an aim was taken up there (OR-12763).
  it('is what a key said only while the page it was said of stands', () => {
    const go = () => undefined, landing = { id: 'go', label: 'To the landing', go };
    const parts = (rows: ZxRow[], words: string[] = []) => ({ rows, diamond: { words } }) as unknown as ZxParts;
    const asked = parts([{ id: 'aim', label: 'Take up this aim', go }, landing], ['to learn']);
    const kept = ZxSaid.keeps(ZxKeys.why(asked, asked.rows[0]), asked);
    expect(ZxSaid.still(kept, parts([...asked.rows], ['to learn']))).toBe('Here: to learn.');
    expect(ZxSaid.still(kept, parts([{ ...landing, tone: 'undertaking' }], ['your aim']))).toBeUndefined();
  });
  it('has its room under the rows whichever row is lit, a held row\'s asking and all, and is never cut there', () => {
    const card = { id: 'card', label: 'The Wick', say: 'Gift: you never grow weary. Price: no candle lit is ever yours.',
      press: Presses.hold('Keep this card'), go: () => undefined };
    const rows = [card, { id: 'aside', label: 'Set the cards aside', say: 'You begin with no card.', go: () => undefined }];
    expect(ZxSaid.room(rows)).toEqual([card.say, ZxRows.again(card), 'You begin with no card.']);
    for (const lit of [0, 1]) {
      const html = Said.html({ kind: 'page', rows, lit });
      for (const s of ZxSaid.room(rows)) { expect(html).toContain(`data-said="${s}"`); }
      expect(html).toContain(`<span class="zx-said-now">${rows[lit]!.say}</span>`);
    }
    // No height of its own to cut it at: the room's, at the least two lines.
    const rule = /\.zx-said \{([^}]*)\}/.exec(Said.css)![1]!;
    expect(rule).toMatch(/min-height: 2\.5em/);
    expect(rule).not.toMatch(/[ ;]height:|line-clamp|overflow/);
  });
  // Six men's patience, a light about to go, a way with no coming back: each a sign on the painted page's row, which
  // the Spectrum draws no signs for and had said nowhere (OR-11905).
  // At 390 "an even chance · one try" had left "Say you are only passing through" four letters a line, and "passing"
  // broken over two (OR-12275); and "easily won" had broken "Attack the grave-robbers" (OR-13467).
  it('stands beside a row\'s words where their line holds both, and under them where it does not', () => {
    const drawn = (stake: string) => {
      const intent = 'Say you are only passing through', c = { ...Said.wolves, id: 't', label: intent, note: '' } as Choice;
      const app = { state: { frame: { question: { focus: { kind: 'talk' } } } },
        props: { query: new URLSearchParams() } } as unknown as ReaderApp;
      return Said.html({ rows: [ZxPlay.row(app, c, { depths: { t: { intent, title: intent, why: [], stake } } })] });
    };
    expect(drawn('an even chance · one try')).toContain('<span class="zx-price stake">an even chance · one try</span>');
    expect(drawn('easily won')).toContain('<span class="zx-price stake">easily won</span>');
    // The words whole before what is said beside them, which goes to a line of its own; a ware's price does not.
    expect(Said.css).toContain('.zx-row:has(.zx-price.stake) { display: flex; flex-wrap: wrap; padding-left: 2ch; }');
    expect(Said.css).toContain('.zx-row:has(.zx-price.stake) > .zx-words { flex: 1 1 auto; max-width: 100%; }');
    // On a phone, where a row runs to the glass, it ends where the page's words do (OR-13702: "turns it aside" had
    // touched the edge).
    expect(Said.css).toContain('.zx.phone .zx-price.stake { margin-right: 2ch; }');
    expect(['+30', '100', '1h'].map(p => ZxRows.stakes(p))).toEqual([false, false, true]);
  });
  // "Go down the stair between two of the fallen stones…": its two lines had run into each other (OR-12892).
  it('stands under a name with room between its lines, one of a line where it always stood', () => {
    const rule = /\.zx-title \{([^}]*)\}/.exec(Said.css)![1]!;
    const line = Number(/line-height: ([\d.]+);/.exec(rule)?.[1]);
    // Over and under it alike, and the box's own gap after it.
    const about = Number(/margin: (-?[\d.]+)em 0;/.exec(rule)![1]);
    const gap = Number(/\.zx-inner \{[^}]*gap: (\d+)em/.exec(Said.css)![1]);
    expect(line).toBeGreaterThanOrEqual(1.25);
    expect(line + 2 * about + gap).toBe(2);
  });
  // "Read Senn’s notice" had been drawn "Senn˜s": the 8×8 face has its curled quotes as accents (OR-12276).
  it('is said, as its row\'s own words are, in the quotes the machine\'s face has', () => {
    const c = { id: 't', label: 'Read Senn’s notice', command: 't', note: '' } as Choice;
    const app = { state: { frame: { question: { focus: { kind: 'place' } } } },
      props: { query: new URLSearchParams() } } as unknown as ReaderApp;
    const row = ZxPlay.row(app, c, { depths: { t: { intent: c.label, title: c.label, why: [], stake: 'Senn’s coin' } } });
    expect([row.label, row.price]).toEqual(["Read Senn's notice", "Senn's coin"]);
  });
  it('says every risk a row carries that its words and its why have not said', () => {
    const marks = [{ kind: 'warned' as const, said: 'An old boar badger will not wait for it' }];
    const app = { state: { frame: { screen: {}, leaf: {}, question: {} } },
      props: { query: new URLSearchParams() } } as unknown as ReaderApp;
    const seam: Choice = { id: 'seam', label: 'Hold your light to the seam', tone: 'thing', command: 'x', marks };
    const said = (c: Choice, why?: Why) => ZxPlay.row(app, c, { depths: { seam: { intent: c.label, title: c.label,
      ...why ? { why: [why] } : {} } } }).say;
    expect(said(seam)).toBe('An old boar badger will not wait for it');
    expect(said({ ...seam, note: '2 minutes' })).toBe('2 minutes · An old boar badger will not wait for it');
    // Never a fight's or a trap's beside the colour's own why of it, nor what a grave act asks when it is chosen.
    const fight = { ...seam, marks: [{ kind: 'fight' as const, said: 'a hard fight: you could fall.' }] };
    expect(said(fight, Said.why('danger', 'a hard fight'))).toBe('Danger: a hard fight');
    const grave = 'It cannot be undone';
    expect(said({ ...seam, grave, marks: [{ kind: 'grave', said: grave }] })).toBeUndefined();
  });
  it('says how a fight with a danger would go, where no row says that (OR-11906)', () => {
    const life = { kind: 'life' as const, text: 'It lifts its head.', danger: true as const, who: 'The conger',
      what: 'in the gate-well', fight: SceneTold.fight('a hard fight') };
    expect(ZxPlay.part(life).map(l => l.text)).toEqual(['It lifts its head.', 'A fight: a hard fight.']);
    expect(ZxPlay.part({ kind: 'life', text: 'A dog barks.' }).map(l => l.text)).toEqual(['A dog barks.']);
  });
  it('says over a line of a talk what it is, as the painted page does: known now, or an aim and how it stands (OR-11907)', () => {
    const screen = { path: [], aims: [{ id: 'a', text: 'Find her.' }] } as unknown as Frame['screen'];
    const said = ZxPlay.said([{ kind: 'you', text: 'Ask.' }, { kind: 'learned', text: 'She went north.' }, { kind: 'learned', text: 'At dawn.' },
      { kind: 'aim', text: 'Find her.', aim: 'a' }, { kind: 'aim', text: 'She owes you.', aim: 'b' }], ZxPlay.heard, screen);
    expect(said.map(l => l.text)).toEqual(['> Ask.', 'You know now: She went north.', 'At dawn.', 'A new aim: Find her.',
      'Of your aim: She owes you.']);
  });
  it('says who is spoken with, and the fight and the skills of one who would join (OR-11907)', () => {
    const recruit = { line: 'human ranger', level: 1, hire: 6, techniques: [{ name: 'Shoot' }], sheet: { skills: [{ name: 'Woodcraft' }],
      battle: { best: [], blow: 'Shortbow 1d6', armour: 7, worn: 'leather', hp: 8, maxHp: 8 } } };
    const subject = { id: 'carlin', name: 'Carlin', note: 'a ranger out of the fens', recruit };
    const talk = { talk: { subject }, lines: [], rows: [], marks: {}, page: { at: 0, of: 1 } };
    const app = { state: { frame: { screen: { path: [], elapsed: 0, place: { id: 'inn', name: 'the inn' }, purse: { coin: 3 } }, leaf: {},
      question: { talk } } }, props: { query: new URLSearchParams() } } as unknown as ReaderApp;
    const said = ZxPlay.talk(app).lines.map(l => l.text);
    expect(said[0]).toBe('A ranger out of the fens');
    expect(said.join(' ')).toContain('asking 6 coin, more than you have');
    expect(said.at(-1)).toStartWith('Shortbow 1d6 · armour class 7 (lower is better), leather · 8 hit points. '
      + 'Knows woodcraft.');
  });
  it('is asked whole with the scene, last of what is told, the row saying to choose it again and moving nothing', () => {
    const calm = Said.row(false), row = Said.row(true), asked = Grave.said(Said.wolves)!;
    expect([row.say, row.kept]).toEqual([`${Grave.again}.`, calm.say!]);
    expect(ZxSaid.room([row])).toEqual([`${Grave.again}.`, ...ZxSaid.room([calm])]);
    const frame = { question: { armed: { command: 'attack(wolves)', said: asked } } } as unknown as Frame;
    const html = Said.html({ rows: [row], ...ZxPlay.asked(frame),
      lines: [{ text: 'Two grey shapes stand up.', kind: 'event', now: true }] });
    expect(html).toContain(`<div class="zx-now"><p class="zx-line zx-k-asked">${asked}</p></div>`);
    expect(html.indexOf('Two grey shapes')).toBeLessThan(html.indexOf(asked));
  });
  // The painted page shows who is here by their likenesses, and the Spectrum has none: at the store its page named the
  // keeper nowhere ("a shop page with no row to buy or sell! … Is he out?": the impatient presser, P105; OR-11881).
  it('says who is here as the company comes in, and not again as it stays', () => {
    const setting = { kind: 'setting' as const, lines: ['A long low room under the eaves.'], presence: [], held: [],
      roll: 'Ziven, the storekeeper, is here.' };
    expect(ZxPlay.part(setting).map(l => l.text)).toEqual([setting.lines[0]!, setting.roll]);
    expect(ZxPlay.part({ ...setting, look: true })).toEqual([]);
  });
  // An event told as the company came had been the answer, and brought into view with what the place is and what to do
  // in it left above the box's head (the overturned cart, a man with an adze: returner-v3-1, P194; OR-12349).
  it('reads a first page and a place first come to from their own first line, and one come back to from what happened', () => {
    const told = [{ kind: 'setting', lines: ['A cart lies on its side.'], presence: [], held: [] },
      { kind: 'happened', lines: [{ text: 'The man with the adze comes up with you.', kind: 'event' }] }];
    const answer = (arrival: string) => ZxPlay.told({ state: {} } as ReaderApp,
      { leaf: { glance: { arrival } }, question: { told } } as unknown as Frame).filter(l => l.now).map(l => l.text);
    expect(answer('first')).toEqual(['A cart lies on its side.', 'The man with the adze comes up with you.']);
    expect(answer('opening')).toEqual(answer('first'));
    expect(answer('return')).toEqual(['The man with the adze comes up with you.']);
  });
  // The engine had said why at each press ("You are hurt: rest before you go on", "To the choir: your aim's way, at a
  // risk"), drawn on the painted page and in the terminal and never in the Spectrum: the same presser was led round
  // three times over with no reason (OR-11883).
  it('says why the gold stops or turns back, what pulls next, and what a perk is for', () => {
    const said = 'You are hurt: rest before you go on into what you have not seen.';
    const told = SceneTold.needing([said], [{ kind: 'next', text: 'The yoke' }, { kind: 'asked', text: 'Choose.' }]);
    expect(told.flatMap(p => ZxPlay.part(p)).map(l => l.text)).toEqual(['The yoke', 'Choose.', said]);
    // A grave act's own asking is the page's, last of all, and not said twice.
    const app = { state: { frame: { leaf: {}, question: { told, armed: { said: 'Choose.' } } } } } as unknown as ReaderApp;
    expect(ZxPlay.told(app, app.state.frame!).map(l => l.text)).toEqual(['The yoke', said]);
  });
});
