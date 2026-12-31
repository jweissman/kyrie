import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';
import { RowDepth } from '../../src/frame/row-depth';
import { RowDepths } from '../../src/frame/row-depths';
import { RowsApart } from '../../src/frame/rows-apart';
import { MenuTree } from '../../src/frame/menu-tree';
import { QuestionMenu } from '../../src/frame/question-menu';
import { TerminalDepths } from '../../src/cli/terminal-depths';
import type { Frame } from '../../src/creation/protocol';
import type { ReaderApp } from '../../web/reader/reader-app';
import { GlanceStage } from '../../web/reader/stage/glance';
import type { Listed, Offered } from '../../src/cli/terminal';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Act } from '../../web/reader/stage/act';
import { RowAside } from '../../web/reader/stage/row-aside';
import { TalkStage } from '../../web/reader/stage/talk-stage';
import { Presses } from '../../src/presentation/press';
import type { Leaf } from '../../src/presentation/fold';
import type { Choice } from '../../src/presentation/choice-list';
import type { TalkAsked } from '../../src/frame/talk-question';

// A row's three depths (the owner, 28 November, OR-2223;
// doc/design/direction-2026-11-28-spectrum.md (archived: docs-prune-2026-12-28)): every row the
// engine's question asks carries its intent (short enough for one of the four on a phone), its title (its full words,
// the four's the engine's words for them, as the page draws them) and, where it bears an Atlas colour, its why (the
// grounds' entitled words). The intent is worked out from the title's own words, never written by an author; a short
// title is its own intent. Every client reads them: the page draws the intent on a phone and says the rest on a second
// look; the terminal prints the intent of a long row and says the rest on asking ("about 2").
const world = `
  Place green "the green" is room outdoors.
  Place taproom "the taproom" is room.
  Passage bell "the Bell's door" is door between green and taproom.
  Company party "You" of 1 at green.
  Entity rumour: fact "Something old is under the beeches".
  Person eamon "Eamon" at green { Role "a woodwright". Ancestry human. Peaceable. Pronouns he. }
  Topic eamon_news with eamon "Ask Eamon for news of the beeches beyond the mill-race" when true once {
    Says "'Rain,' says Eamon.". On discuss { Assert knows(actor, rumour). }
  }
  Goal false.`;
const start = () => Tiny.start(world, { horizon: ['canon'], party: [{ name: 'Oswy', raceId: 'human',
  classId: 'warrior' }] });
const framed = (t: Tiny) => MenuTree.framed({ screen: t.screen, leaf: t.leaf } as unknown as Frame);

// A row's aside as RowAside.fit measures it: what is drawn of it by its marks, six pixels a character, and its room.
class Measured {
  readonly isConnected = true;
  private readonly marks = new Set<string>();
  private readonly parts: { said: string; marks: Set<string> }[];
  constructor(said: string[], private readonly room: number) {
    this.parts = said.map(s => ({ said: s, marks: new Set() }));
  }
  said(): string {
    const few = this.parts.slice(1).find(p => p.marks.has('data-said'));
    return this.marks.has('data-dropped') ? '' : this.marks.has('data-brief') ? few!.said : this.parts[0]!.said;
  }
  get clientWidth(): number { return Math.round(this.room); }
  get scrollWidth(): number { return Math.max(this.clientWidth, this.said().length * 6); }
  getBoundingClientRect(): { width: number } { return { width: this.room }; }
  // Its words, as wide as they are whatever their box shows of them.
  readonly ownerDocument = { createRange: () => ({ selectNodeContents: () => undefined,
    getBoundingClientRect: () => ({ width: this.said().length * 6 }) }) };
  setAttribute(mark: string): void { this.marks.add(mark); }
  removeAttribute(mark: string): void { this.marks.delete(mark); }
  private readonly few = () => this.parts.slice(1).map(({ marks }) => ({ setAttribute: (m: string) => { marks.add(m); },
    removeAttribute: (m: string) => { marks.delete(m); }, on: marks }));
  querySelectorAll(): unknown[] { return this.few(); }
  querySelector(): unknown { return this.few().find(p => p.on.has('data-said')); }
}

describe('a row\'s intent', () => {
  it('is its title where that is short enough for one of the four', () => {
    for (const t of ['Go down', 'Pay the toll', 'Wenna: light a torch', 'Talk to a drover\'s boy']) {
      expect(RowDepth.intent(t)).toBe(t);
    }
  });
  it('is worked out from a long title\'s own words, to what it is', () => {
    const cases: [string, string][] = [
      ['Pole Ianto\'s fuel boat down the cut to Porthalen · likely · one try', 'Pole Ianto\'s fuel boat'],
      ['Accuse the customs clerk before the reeve, and show her the count', 'Accuse the customs clerk'],
      ['Tell Hywel why Eluned scraped the hill, and ask for the cord', 'Tell why Eluned scraped the hill'],
      ['Look out over the country, as far as the weather lets you', 'Look out over the country'],
      ['Talk to Dai Probert — tell Dai you will get him out', 'Tell Dai you will get him out'],
      ['Feel along the wall in the dark — Wenna goes first', 'Feel along the wall in the dark'],
      ['Gek: the coin on the cord round her neck', 'Ask about the coin on the cord'],
      ['Ask the reeve about the sea-gate at Gatesend', 'Ask about the sea-gate at Gatesend'],
      // Whom, kept by name where what is asked about goes shorter and is still known by it (OR-11881).
      ['Ask Ziven about the clerk with the chain', 'Ask Ziven about the clerk'],
      ['Ask Finnan about the way to the old halls', 'Ask about the way to the old halls'],
      ['Collect an old miner\'s pinch-bar for Wenna', 'Collect an old miner\'s pinch-bar'],
      ['Take the fiddle down from over the settle', 'Take the fiddle']];
    for (const [title, intent] of cases) { expect([title, RowDepth.intent(title)]).toEqual([title, intent]); }
    for (const [, intent] of cases) { expect(RowDepth.wide(intent)).toBe(false); }
  });
  // "Leave an offering — 4 coin", twice, on a church's page (the impatient presser's cold play of the live village, 28
  // December: v3-11, P116): whom each asks the god's favour for was said only of the row lit.
  it('says what it is for that another of its page is not, where the two would read alike (OR-13392)', () => {
    const told = (...titles: string[]) => {
      const depths = Object.fromEntries(titles.map(t => [t, RowDepth.of(t)]));
      const apart = RowsApart.told(depths, titles.map(id => ({ id })));
      return titles.map(t => apart[t]!.intent);
    };
    const gift = (who: string) => `Leave an offering, and ask the god's favour for ${who}`;
    expect(told(gift('you'), gift('Hilary Ellery'), 'Wait or rest')).toEqual(['Leave an offering for you',
      'Leave an offering for Hilary', 'Wait or rest']);
    // The one asked for whoever asks it says no more, as its own words do not.
    expect(told("The altar of Nodens: leave an offering, and ask the god's favour · 4 coin", `${gift('Hilary Ellery')} · 4 coin`,
      `${gift('Averne Fennick')} · 4 coin`)).toEqual(['Leave an offering', 'Leave an offering for Hilary', 'Leave an offering for Averne']);
    // Alone it stands as it was; and two of one first name are not told apart by it.
    expect(told(gift('Hilary Ellery'))).toEqual(['Leave an offering']);
    expect(told(gift('Hild Ellery'), gift('Hild Brook'))).toEqual(['Leave an offering for Hild Ellery', 'Leave an offering for Hild Brook']);
    // Nothing is made up where no word leads to what differs.
    const plain = ['Take the fiddle down from over the settle', 'Take the fiddle carefully from over the settle'];
    expect(told(...plain)).toEqual(plain.map(t => RowDepth.intent(t)));
  });
  it('keeps whom a thing is told to where the row is as long without them (OR-12865)', () => {
    const told = 'Tell Posy what the hill is waiting for, and that it is hers to decide';
    expect(RowDepth.intent(told)).toBe(told);
  });
  it('names whoever is asked where the question says he, she or they (OR-12165)', () => {
    const cases: [string, string][] = [
      ['Sibyl Bywater: why she was left behind', 'Sibyl: why she was left behind'],
      ['Ask Sibyl Bywater why she was left behind', 'Ask Sibyl why she was left behind'],
      // The careful reader's P48 (OR-12957): "Ask whether she would come along", of a pilgrim nobody had named.
      ['Ask Tolman whether she would come along', 'Ask Tolman to come along'],
      // Not where that is too long for the line, nor where nobody is meant by it.
      ['Gek: the coin on the cord round her neck', 'Ask about the coin on the cord'],
      ['Sibyl Bywater: what has happened in the town', 'Ask what has happened in the town']];
    for (const [title, intent] of cases) { expect([title, RowDepth.intent(title)]).toEqual([title, intent]); }
  });
  it('never leaves a word hanging at its end, nor cuts "to" before an act: a title no step brings in stays whole', () => {
    // "Tell Holgar the fuel boat is" would hang; "Ask Dai Probert" would lose what is asked.
    for (const t of ['Tell Holgar nobody hangs a man for four head of cattle at the quay',
      'Ask Dai Probert to join the company of the free men of the marsh']) {
      expect(RowDepth.intent(t)).not.toMatch(/ (is|to|the|of|at)$/);
    }
    const whole = 'Persuade the stubborn old ferryman Ianto Gwyn';
    expect(RowDepth.intent(whole)).toBe(whole);
  });
  it('is never cut past meaning: a saying keeps every word, and what is left ends on what the act is done to (the '
    + 'owner, 30 November, night: "\'Say you have come\' — well, okay?")', () => {
    const cases: [string, string][] = [
      ['Say you have come for what grows there', 'Say you have come for what grows there'],
      ['Tell Owain nobody hangs a man for four head of cattle', 'Tell Owain nobody hangs a man for four head of cattle'],
      ['Ask why nobody will take her through the cut', 'Ask why nobody will take her through the cut'],
      ['Kynes: what is out in the country round', 'Ask what is out in the country round'],
      ['Sit down across from Morwen Ashlock to play', 'Sit down across from Morwen Ashlock to play'],
      ['Find the jar of day the embalmers kept', 'Find the jar of day the embalmers kept'],
      // OR-8694: never shed the verb of a clause ("… why the survey outpost" over "On Tethys IV went silent").
      ['Resolve to find out why the survey outpost on Tethys IV went silent',
        'Resolve to find out why the survey outpost on Tethys IV went silent']];
    for (const [title, intent] of cases) { expect([title, RowDepth.intent(title)]).toEqual([title, intent]); }
  });
  it('keeps the words after an object pronoun when they complete the act', () => {
    expect(RowDepth.intent('Ask the grave-robbers to let you by · an even chance · one try'))
      .toBe('Ask the grave-robbers to let you by');
    expect(RowDepth.intent('Ask the gatekeeper to let us through · one try'))
      .toBe('Ask the gatekeeper to let us through');
  });
  it('says a part of several things by its owner, with no second s', () => {
    expect(RowDepth.intent('Back to the foot of the crypt steps')).toBe('Back to the crypt steps\' foot');
    expect(RowDepth.intent('Back to the foot of the sounding-shaft')).toBe('Back to the sounding-shaft\'s foot');
  });
  // The golden walk had met no band that talks until the footpads stood on its road (OR-12097).
  it('calls a pretence a lie on one line, and says beyond it which', () => {
    const { intent, says } = RowDepth.of('Pretend to two footpads you are after the same thing · one try');
    expect([intent, says]).toEqual(['Lie to two footpads', 'You are after the same thing · one try']);
  });
  it('says under its intent what its title says beyond it, never its words again', () => {
    const cases: [string, string | undefined][] = [
      ['Pole Ianto\'s fuel boat down the cut to Porthalen · likely · one try', 'Down the cut to Porthalen · likely · one try'],
      ['Feel along the wall in the dark — Wenna goes first', 'Wenna goes first'],
      ['Collect an old miner\'s pinch-bar for Wenna', 'For Wenna'],
      ['Talk to Dai Probert — tell Dai you will get him out', undefined],
      ['Ask Dai Probert to join the company', undefined],
      // What is had by the measure has no article, and stands at a row's end (the golden walk, 31 December).
      ['Resolve to get charcoal from Ianto\'s fuel boat', 'From Ianto\'s fuel boat'],
      // Never from the middle of a phrase: "Of Arawn after the work …" had stood under both (OR-13439).
      ['Ask at the church of Arawn after the work in Grovewatch that others will not do',
        'After the work in Grovewatch that others will not do'],
      ['Resolve to ask at the church of Arawn after the work in Grovewatch that others will not do',
        'The church of Arawn after the work in Grovewatch that others will not do']];
    for (const [title, says] of cases) {
      const d = RowDepth.of(title);
      expect([title, d.says]).toEqual([title, says]);
      expect(RowDepth.look(d, d.intent).some(l => RowDepth.repeats(d.intent, l))).toBe(false);
    }
  });
  it('counts words under a row as said again where they begin with its words or mostly repeat them', () => {
    expect(RowDepth.repeats('Say you have come', 'Say you have come for what grows there')).toBe(true);
    expect(RowDepth.repeats('Collect the dead man\'s box', 'To gain: the dead man\'s box')).toBe(true);
    expect(RowDepth.repeats('Pole Ianto\'s fuel boat', 'Down the cut to Porthalen · likely · one try')).toBe(false);
    expect(RowDepth.repeats('Risk the glowing rune', 'Danger: a rune laid in the floor; about 7 harm to whoever goes '
      + 'first')).toBe(false);
  });
  it('calls one asked or told by the first of their names, tells of what is told how it stands, and ends a question on its '
    + 'verb (OR-2271: the golden walk\'s three wide intents)', () => {
    const cases: [string, string][] = [
      ['Ask Dai Probert to join the company', 'Ask Dai to join the company'],
      // OR-13388: "To join the company", of nobody.
      ['Averne Fennick: to join the company', 'Ask Averne to join the company'],
      ['Brother Thurstan: to join the company', 'Ask Thurstan to join the company'],
      ['Holgar: how things are in Porthalen', 'Ask how things are in Porthalen'],
      ['Sukey Bell: how things are in Cotter\'s Cross', 'Ask how things are'],
      ['Tell Holgar the fuel boat is at the quay', 'Tell Holgar of the fuel boat']];
    for (const [title, intent] of cases) { expect([title, RowDepth.intent(title)]).toEqual([title, intent]); }
    for (const [, intent] of cases) { expect(RowDepth.wide(intent)).toBe(false); }
  });
});

describe('a row\'s second look (OR-2270)', () => {
  const knowing = [{ witnesses: [{ aspects: ['knowledge'], grounds: [{ aspect: 'knowledge', said: 'Eamon may tell you',
    source: 'heard', signal: 'speech' }] }] }] as unknown as Leaf[];
  it('is said to be had only where there is more than the row\'s words: what its title says beyond its intent, or a '
    + 'why', () => {
    expect(RowDepth.beyond("Collect the founder's blue mantle",
      "Collect the founder's blue mantle, with not a moth-hole in it for Giles Marsh"))
      .toBe('For Giles Marsh, with not a moth-hole in it');
    expect(RowDepth.of('Go down').more).toBeUndefined();
    expect(RowDepth.of('Pay the toll', []).more).toBeUndefined();
    expect(RowDepth.of('Ask Eamon for news of the beeches beyond the mill-race').more).toBe('beside');
    expect(RowDepth.of('Talk to Eamon', knowing).more).toBe('beside');
  });
  // "To gain: the woodcutter may have something for you" told nothing (25 December).
  // "Theobald Reeve: to join the company · 5 coin · would join you, 5 coin" (the green, 29 December; OR-12099).
  it('says a price once, and on a row that asks someone along, not that they would come', () => {
    const asks = 'Ask Theobald to join the company';
    expect(RowDepth.unstaked('would join you, 5 coin', '5 coin', asks)).toBeUndefined();
    expect(RowDepth.unstaked('would join you, 5 coin', undefined, 'Talk to Theobald')).toBe('would join you, 5 coin');
    expect(RowDepth.unstaked('the way in: a rope, 5 coin', '5 coin', 'Talk to Levan')).toBe('the way in: a rope');
    expect(RowDepth.unstaked('5 coin · a bed, 15 coin', '5 coin', 'Talk to Finnan')).toBe('a bed, 15 coin');
  });
  it('says what is to be gained only where it is known', () => {
    const gains = (...grounds: object[]) => [{ witnesses: [{ aspects: ['payoff'], grounds }] }] as unknown as Leaf[];
    const may = { aspect: 'payoff', said: 'Wat may have something for you', source: 'inference', signal: 'uncertain',
      courtesy: true };
    const owed = { aspect: 'payoff', said: 'Wat would buy what you carry', source: 'inference', signal: 'inferred' };
    expect(RowDepth.of('Talk to Wat', gains(may)).more).toBeUndefined();
    expect(RowDepth.look(RowDepth.of('Talk to Wat', gains(may, owed)))).toEqual(['To gain: Wat would buy what you carry']);
  });
  it('is reached by the row\'s own press where the engine holds the row, beside it where a press takes it', () => {
    expect(RowDepth.of('Talk to Eamon', knowing, Presses.hold('Talk to him')).more).toBe('press');
    expect(RowDepth.of('Talk to Eamon', knowing, Presses.tap).more).toBe('beside');
    expect(RowDepth.of('Go down', [], Presses.hold('Go down')).more).toBeUndefined();
  });
  it('is said of every row of the engine\'s questions that has more, and of none that has not', async () => {
    const t = await start(), frame = framed(t);
    const place = MenuTree.question(frame, { kind: 'place' }).place!;
    const talked = await t.play('Talk to Eamon');
    const talk = MenuTree.question(framed(talked), { kind: 'talk', with: 't__eamon', page: 0, trading: false }).talk!;
    const all = [...Object.values(place.depths ?? {}), ...Object.values(talk.depths ?? {})];
    expect(all.some(d => d.more) && all.some(d => !d.more)).toBe(true);
    for (const d of all) { expect([d.title, !!d.more]).toEqual([d.title, !!d.says || !!d.why?.length]); }
  });
  it('is drawn a way to on the page only for a row that has more, and printed by the terminal only for one', async () => {
    const t = await (await start()).play('Talk to Eamon'), frame = framed(t);
    const question = MenuTree.question(frame, { kind: 'talk', with: 't__eamon', page: 0, trading: false });
    const talk = question.talk!;
    const app = { state: { frame, open: [], keyed: false, cursor: 0 }, menu: QuestionMenu.drawn(frame, 'here', []),
      props: { query: new URLSearchParams() }, choose: () => undefined } as unknown as ReaderApp;
    for (const row of talk.rows) {
      const depth = talk.depths![row.id]!;
      const html = renderToStaticMarkup(createElement(TalkStage.Reply, { choice: row, draw: Act.draw(app),
        leaves: talk.marks[row.id], depth }));
      expect([row.label, html.includes('class="row-more"')]).toEqual([row.label, !!depth.more]);
    }
    // Never on one chosen once that asks again: a finger in the middle of it had pressed the way to its look, however
    // often, and the way past what could end the company was never taken (OR-11787, by the phone's timing walk).
    const row = talk.rows.find(r => r.command && talk.depths![r.id]!.more)!;
    frame.question = { ...question, armed: { command: row.command!, said: 'Choose it again to do it.' } };
    const asked = renderToStaticMarkup(createElement(TalkStage.Reply, { choice: row, draw: Act.draw(app),
      leaves: talk.marks[row.id], depth: talk.depths![row.id]! }));
    expect([asked.includes('grave-said'), asked.includes('class="row-more"')]).toEqual([true, false]);
    const listed: Listed[] = talk.rows.flatMap(r => r.command ? [{ id: r.command, name: r.label, time: 0 }] : []);
    const offered = TerminalDepths.deepened({ all: listed, first: listed } as Offered, question);
    for (const c of offered.first) {
      expect([c.name, !!c.look]).toEqual([c.name, !!RowDepths.of(question).get(c.id)?.more]);
    }
  });
});

describe('the engine\'s question', () => {
  // "Make much of", with nobody named, and "Up to the old quarry pit — look at the padlock on the adit gate — Listen at
  // it" were drawn past the four, whose words are whole (OR-12911).
  it('gives a row past the four the words it stands alone in', async () => {
    const t = await start(), frame = framed(t), place = MenuTree.question(frame, { kind: 'place' }).place!;
    const row = { ...place.rows.at(-1)!, id: 'dog', label: 'Make much of', alone: 'Make much of the grey dog' };
    const { depths } = RowDepths.placed(frame, { ...place, rows: [...place.rows, row] },
      QuestionMenu.drawn(frame, 'here', []));
    expect(depths!.dog!.title).toBe('Make much of the grey dog');
  });
  it('gives every row of the place its depths, the four\'s titles the words the page draws them in', async () => {
    const t = await start(), frame = framed(t);
    const place = MenuTree.question(frame, { kind: 'place' }).place!;
    expect(place.rows.every(r => place.depths?.[r.id])).toBe(true);
    const menu = QuestionMenu.drawn(frame, 'here', []);
    const app = { state: { frame: { ...frame, question: { focus: { kind: 'place' }, place } }, open: [] }, menu,
      props: { query: new URLSearchParams() } } as unknown as ReaderApp;
    for (const a of GlanceStage.offered(app) ?? []) {
      const c = GlanceStage.taken(app, a)!;
      expect(place.depths?.[a.choice]?.title).toBe(GlanceStage.label(app, a, c));
    }
  });
  // The careful reader looked for it before the first fight of her life, and found it on no row (v3-16, P78, P79).
  it('says on an attack\'s row how the fight would go, once, whether or not the row is lit (OR-13461)', async () => {
    const t = await Tiny.start(`Place cellar "the cellar" is room. Company party "You" of 1 at cellar.
      Person foe "a rat" at cellar { Role "what is in the cellar". Species rat. }`, { horizon: ['inhabitants', 'canon'],
    party: [{ name: 'Wat', raceId: 'human', classId: 'warrior', level: 10 }] });
    const depth = RowDepths.of(MenuTree.question(framed(t), { kind: 'place' })).get('attack(t__foe)')!;
    expect(depth.stake).toBe('easily won');
    expect(RowDepth.look(depth, depth.intent)).toEqual(['Danger: It is no match for you.']);
  });
  // "To Halcyon's docking ring · By Halcyon's docking ring", under the row of Tethys's concourse that sets out for it.
  it('says once where a row that sets out goes', () => {
    const depth = RowDepth.of('Set out to get Malvane\'s clamp off your shuttle\'s hatch, by Halcyon\'s docking ring');
    expect(depth.says).toBe('To Halcyon\'s docking ring');
    expect(RowDepth.weighed(depth, depth.intent, { note: 'To Halcyon\'s docking ring' }))
      .toEqual({ costs: ['To Halcyon\'s docking ring'], rest: [] });
  });
  // At 390 "Steal through the hall of six" would have said that it was likely, and not what failing brings.
  it('says a fight that failing brings before the odds alone (OR-14109)', () => {
    const fails = 'fail, and you fight: beyond you', title = 'Steal through the hall of six · likely · one try';
    const depth = RowDepth.of(title, [], undefined, { looks: 'likely', final: true, fails });
    expect(RowDepth.staked(depth.stake, title)).toBe(fails);
    expect(RowDepth.few(depth, depth.intent)).toEqual([`likely · ${fails}`, 'likely, or a fight', 'or a fight']);
    expect(RowDepth.staked(depth.stake, 'Tell Morrow so · likely · fail, and you fight')).toBe('one try · beyond you');
  });
  // At 390 the hours had been kept and the odds let go on a place's row, and in a talk and a lens neither was said.
  it('keeps a check\'s odds on a row with no room for all it stakes, in one word at the least (OR-12463)', () => {
    const label = 'Work out the missing wheel\'s teeth, by the ones on either side of it';
    const depth = RowDepth.of(`${label} — 2h · an even chance · one try`, [], undefined, { spends: 120,
      looks: 'an even chance', final: true });
    expect([depth.intent, depth.stake]).toEqual(['Work out the missing wheel\'s teeth', '2h · an even chance · one try']);
    const few = ['2h · an even chance', 'an even chance', 'even'];
    expect(RowDepth.few(depth, depth.intent)).toEqual(few);
    expect(RowDepth.few(RowDepth.of('Ask Carlin to come', [], undefined, { costs: 6, spends: 60 }), '')).toEqual(['6 coin']);
    const app = { state: { frame: { screen: { party: [] } }, open: [] }, menu: { sections: [], choices: [] },
      props: { query: new URLSearchParams() }, choose: () => undefined } as unknown as ReaderApp;
    const html = renderToStaticMarkup(createElement(TalkStage.Reply, { choice: { id: 'wheel', label, tone: 'person',
      command: 'wheel()' }, draw: Act.draw(app), depth }));
    expect(few.filter(f => html.includes(`<span class="brief-said">${f}</span>`))).toEqual(few);
    // Drawn, the first of them its room holds, and none where it holds none.
    const drawn = (room: number) => {
      const row = new Measured(['2h · an even chance · one try', ...few], room);
      RowAside.fit(row as unknown as HTMLElement);
      return row.said();
    };
    expect([200, 130, 100, 30, 10].map(drawn)).toEqual(['2h · an even chance · one try', ...few, '']);
  });
  it('keeps a ware\'s price on its row whatever more is said of it, and the odds of a haggle over it (OR-12466)', () => {
    const lamp: Choice = { id: 'lamp', label: 'A lantern', tone: 'person', command: 'buy_item(lamp,p1)',
      priced: { coin: 7, left: 2, use: 'a light; it burns lamp oil' }, follows: 'you have no oil' };
    const haggle: Choice = { id: 'haggle', label: 'Haggle with Myriil · Pernel tries it · an even chance · one try',
      tone: 'person', command: 'haggle(m)' };
    const depths = { haggle: RowDepth.of(haggle.label, [], undefined, { looks: 'an even chance', final: true }) };
    const app = { state: { frame: { screen: { party: [], purse: { coin: 7 } } }, open: [] },
      menu: { sections: [], choices: [] }, props: { query: new URLSearchParams() },
      choose: () => undefined } as unknown as ReaderApp;
    const q = { rows: [haggle, lamp], buys: [], marks: {}, depths } as unknown as TalkAsked;
    const html = renderToStaticMarkup(createElement(TalkStage.Trading, { app, q, draw: Act.draw(app) }));
    expect([...html.matchAll(/class="brief-said">([^<]*)</g)].map(m => m[1])).toEqual(['an even chance', 'even',
      '7 coin · 2 left', '7 coin']);
    expect(html).toContain('<span class="said">Haggle with Myriil</span>');
  });
  // The torch at 390: 220 pixels of words in 219, and the pixel was forgiven.
  it('says a ware\'s use whole or not at all, were it a part of a pixel too wide (OR-12467)', () => {
    const said = '1 coin · 6 left · a light, burned in the using', wide = said.length * 6;
    const drawn = (room: number) => {
      const row = new Measured([said, '1 coin · 6 left', '1 coin'], room);
      RowAside.fit(row as unknown as HTMLElement);
      return row.said();
    };
    expect([wide, wide - .3, wide - 1].map(drawn)).toEqual([said, '1 coin · 6 left', '1 coin · 6 left']);
  });
  it('gives a coloured row its why, in the grounds\' words, and a talk\'s rows their intents', async () => {
    const t = await (await start()).play('Talk to Eamon'), frame = framed(t);
    const talk = MenuTree.question(frame, { kind: 'talk', with: 't__eamon', page: 0, trading: false }).talk!;
    const news = talk.rows.find(r => r.command?.includes('eamon_news'))!, depth = talk.depths![news.id]!;
    expect(depth.title).toBe(news.label);
    expect(RowDepth.wide(depth.title)).toBe(true);
    expect(RowDepth.wide(depth.intent)).toBe(false);
    const said = t.glance.grounds?.[news.command!]?.find(g => g.aspect === 'knowledge')?.said;
    expect(said).toBeTruthy();
    expect(depth.why).toContainEqual(expect.objectContaining({ aspect: 'knowledge', means: 'to learn', said }));
    expect(RowDepth.look(depth, depth.intent)).toEqual([depth.says!, `To learn: ${said}`]);
    expect(RowDepth.look(depth, depth.title)).toEqual([`To learn: ${said}`]);
    // Every client finds it by the command it does too (the terminal lists acts so).
    expect(RowDepths.of({ focus: { kind: 'talk', with: 't__eamon', page: 0, trading: false }, talk })
      .get(news.command!)).toBe(depth);
  });
  it('is printed by the terminal at its intent where its name is long, its title and why on asking', async () => {
    const t = await (await start()).play('Talk to Eamon'), frame = framed(t);
    const question = MenuTree.question(frame, { kind: 'talk', with: 't__eamon', page: 0, trading: false });
    const news = question.talk!.rows.find(r => r.command?.includes('eamon_news'))!;
    const listed: Listed = { id: news.command!, name: news.label, time: 0 };
    const offered = TerminalDepths.deepened({ all: [listed], first: [listed] } as Offered, question);
    expect(offered.first[0]!.intent).toBe(question.talk!.depths![news.id]!.intent);
    expect(offered.first[0]!.look?.[0]).toBe(news.label);
    const out: string[] = [], log = console.log;
    console.log = (s: string) => { out.push(s); };
    try { expect(TerminalDepths.about('about 1', offered.first)).toBe(true); } finally { console.log = log; }
    expect(out[0]).toContain(news.label);
    expect(out.some(l => l.includes('To learn: '))).toBe(true);
  });
  it('is drawn by the page with its title and why on a second look', async () => {
    const t = await (await start()).play('Talk to Eamon'), frame = framed(t);
    const talk = MenuTree.question(frame, { kind: 'talk', with: 't__eamon', page: 0, trading: false }).talk!;
    const news = talk.rows.find(r => r.command?.includes('eamon_news'))!, depth = talk.depths![news.id]!;
    const app = { state: { frame, open: [], keyed: false, cursor: 0 }, menu: QuestionMenu.drawn(frame, 'here', []),
      props: { query: new URLSearchParams() }, choose: () => undefined } as unknown as ReaderApp;
    const html = renderToStaticMarkup(createElement(TalkStage.Reply, { choice: news, draw: Act.draw(app),
      leaves: talk.marks[news.id], depth }));
    // Said for a reader that reads aloud, never as a browser's hover text (OR-8375).
    expect(html).toContain(`aria-description="${RowDepth.look(depth, depth.title).join('\n')}"`);
    expect(html).not.toContain('title="');
    expect(html).toContain('To learn: ');
  });
});
