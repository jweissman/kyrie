import { beforeAll, describe, expect, it } from 'bun:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { PlayTool } from '../src/cli/play-tool';
import { Runner, type Offered, type Said } from '../src/cli/runner';
import { TerminalDoable } from '../src/cli/terminal-doable';
import { ModuleWriter } from 'kyr-lang';
import { RegionRiddles } from '../src/world/region-riddles';
import type { PlaySession } from '../src/session/play-session';
import { MenuModel } from '../src/frame/menu-model';
import { QuestionMenu } from '../src/frame/question-menu';
import { WayOut } from '../src/frame/way-out';
import { GlanceStage } from '../web/reader/stage/glance';
import type { ReaderApp } from '../web/reader/reader-app';
import { LensRows } from '../web/reader/stage/lens-rows';
import { LensFocus } from '../src/frame/lens-focus';
import { LensFocused } from '../web/reader/stage/lens-focused';
import type { Draw } from '../web/reader/stage/act';
import { Glanced } from './support/glanced';
import { MenuTree } from '../src/frame/menu-tree';
import { QuestionAsked } from '../src/frame/question-asked';
import { Terminal } from '../src/cli/terminal';
import { TerminalScene } from '../src/cli/terminal-scene';
import { ScreenModel } from '../src/ui/screen-model';
import type { Frame } from '../src/creation/protocol';
import { Played } from './support/played';

// The speaking door, focused (the owner, 18 November, P0, CL-34): "I don't see the questions; I only see two answers
// and 'Look at the speaking door' … it won't let me select it, it seems to be warning me (the text is cut off)". The
// gold "Look at the speaking door" had been done by its first try (push), two of its four words stood loose in the
// four, the riddle was the barred way's reason, cut to a line, and nowhere else. Now the look is a focus the engine
// gives (Choice.focus, Doable's Row.says): opened, it reads out the riddle whole, and every word is a row of it, on
// the page, the runner and the terminal alike; asked in place of the four, its words the rows (OR-1301). a1 with the
// order's errand, walked by its gold to Mistlake.
const door = 'exit:region__w2_stair/0:Look at the speaking door';
let session: PlaySession, runner: Runner, arrived: Said, question: string, answer: string;
const words = (os: Offered[]) => os.filter(o => /^Press the word/.test(o.label));
const said = (x: Said | { error: string }): Said => { if ('error' in x) { throw new Error(x.error); } return x; };
beforeAll(async () => {
  session = (await PlayTool.start(PlayTool.parse(['--earned', '--world', 'a1', '--origin', 'order', '--as', 'human/warrior/Wenna'])))
    .journey.session;
  runner = new Runner(session);
  let s = runner.said();
  if (!s.aims?.some(a => a.followed)) { s = said(await runner.ask(JSON.stringify({ follow: s.aims![0]!.id }))); }
  for (let t = 0; t < 6 && s.at !== 'region__w2'; t++) {
    const gold = s.offer.primary.find(o => o.aspects.includes('undertaking'))!;
    s = said(await runner.ask(JSON.stringify({ act: gold.id })));
  }
  arrived = s;
  const exit = Glanced.of(session).screen.exits.find(e => e.id === 'exit:region__w2_stair')!;
  const riddle = Object.values(RegionRiddles.riddles).flat().find(r => exit.blocked!.includes(r.question))!;
  [question, answer] = [riddle.question, riddle.answer];
}, 120000);
describe('the speaking door, focused', () => {
  it('is gold as a focus to open, never a try, and its words are not loose in the four', () => {
    expect(arrived.at).toBe('region__w2');
    const gold = arrived.offer.primary.filter(o => o.aspects.includes('undertaking'));
    expect(gold.map(o => o.id)).toEqual([door]);
    expect(gold[0]!.says).toContain(question);
    expect(words(arrived.offer.primary)).toEqual([]);
    expect(arrived.going).toEqual({ kind: 'step', act: door });
  });
  // Asked in place of the four (OR-1301): no row unfolds beneath its row outside a fight. The gold row asks the
  // riddle (focus:ask, the session's own, no time); the riddle is said above its words, which are the rows; Back puts
  // it aside, and the four come back.
  it('on the page: the gold row asks the riddle in place of the four, its words the rows, Back to the four', () => {
    const g = Glanced.of(session), frame = g.frame();
    const app = { state: { frame }, menu: QuestionMenu.drawn(frame, 'here', []), props: {} } as unknown as ReaderApp;
    const a = g.glance.acts.find(x => x.choice === door)!;
    expect(a.continues).toBe(true);
    expect(a.command).toBeUndefined();
    const c = MenuModel.lead(app.menu, door)!;
    expect(GlanceStage.acted(app, a, c)).toBe(c);
    expect([c.command, c.children]).toEqual([`focus:ask:${door}`, undefined]);
    expect(MenuModel.lead(app.menu, 'exit:region__w2_stair')?.disabled).toBe('The speaking door bars the way.');
    const asked = MenuTree.question(frame, { kind: 'place', asking: door }).place!;
    expect([asked.says?.includes(question), asked.promoted, asked.page.at]).toEqual([true, 0, 1]);
    // Four items a page, everything counted (OR-9020; doc/design/menu-items.md rules 2 and 3): three of its words and
    // More… to the next page a row among them. The way back to the four is the × in the corner, no row of it (DR-540);
    // until 29 December two words, More… and Back.
    expect(asked.rows.map(r => /^Press the word/.test(r.label))).toEqual([true, true, true, false]);
    expect(asked.rows[3]).toMatchObject({ label: 'More…', command: 'focus:page:1' });
    expect(asked.controls).toEqual([]);
    expect(asked.back?.command).toBe('focus:place');
    expect(WayOut.of({ place: asked })).toMatchObject({ label: 'Back', command: 'focus:place' });
    // The next page: its last word and the tries on the door, four at most, no More… and no Back.
    const next = MenuTree.question(frame, { kind: 'place', asking: door, page: 1 }).place!;
    expect(next.rows.length).toBeLessThanOrEqual(4);
    expect(WayOut.of({ place: next })).toMatchObject({ label: 'Back', command: 'focus:page:0' });
    expect([...asked.rows, ...next.rows].filter(r => /^Press the word/.test(r.label))).toHaveLength(4);
    expect(next.controls).toEqual([]);
    // Drawn: the riddle above its words, in the one menu.
    const shown = { ...frame, question: { ...frame.question, place: asked } };
    const at = { ...app, state: { frame: shown } } as unknown as ReaderApp;
    const draw = { app: at, index: new Map(), open: new Set<string>() } as unknown as Draw;
    const html = renderToStaticMarkup(createElement(GlanceStage.Paged, { app: at, draw, rows: asked.rows,
      controls: asked.controls }));
    expect(html.indexOf(question.replace(/'/g, '’'))).toBeGreaterThan(-1);
    expect(html.indexOf(question.replace(/'/g, '’'))).toBeLessThan(html.indexOf('Press the word'));
    // Put aside, the four again.
    expect(MenuTree.question(frame, { kind: 'place' }).place!.promoted).toBeGreaterThan(0);
  });
  // The page's Look lens, focused on the door (LensFocus: the door one row, then its words one row, then the words):
  // at each focus the riddle is drawn above the rows, the engine's own focus, and every word is reachable.
  it('in the Look lens: focused on the door, the riddle above its rows, and every word reachable', () => {
    const g = Glanced.of(session), frame = g.frame(), lensed = g.glance.lenses.things;
    const at = (focused: string[]) => ({ state: { frame, exploring: 'look', focused }, setState: () => undefined,
      menu: QuestionMenu.drawn(frame, 'here', []), props: {} }) as unknown as ReaderApp;
    const { all } = LensRows.of(at([]), 'things', lensed, GlanceStage.choice);
    const thing = 'thing:region__w2_riddle', named = (s: string) => GlanceStage.named(at([]), s);
    expect(LensFocus.of(all, [], named).rows.some(r => LensFocus.unit(r) && r.key === thing)).toBe(true);
    // The words said are the engine's focus on the door's opener, not a page's own reading of the door.
    expect(LensFocused.focus(at([]), all.filter(a => a.subject === 'region__w2_riddle').map(a => a.choice)))
      .toContain(question);
    for (const focused of [[thing], [thing, `${thing}|Press the word`]]) {
      const app = at(focused), draw = { app, index: new Map(), open: new Set<string>() } as unknown as Draw;
      const html = renderToStaticMarkup(createElement(LensFocused.View, { app, draw, lens: 'things', lensed, acts: all }));
      const riddle = html.indexOf(question.replace(/'/g, '’')), list = html.indexOf('lens-rest');
      expect(riddle).toBeGreaterThan(-1);
      expect(riddle).toBeLessThan(list);
    }
    const words = LensFocus.of(all, [thing, `${thing}|Press the word`], named).rows;
    expect(words.map(r => LensFocus.unit(r) ? r.name : r.label).join(' ')).toContain(`“${answer}”`);
    expect(words).toHaveLength(4);
  });
  it('in the terminal: the opener reads the riddle out over every word, asked in place of the four', async () => {
    const g = Glanced.of(session);
    const o = TerminalDoable.openers(g.glance, g.screen).find(x => x.id === door)!;
    expect(TerminalDoable.heading({ opened: o.name, says: o.says }).join('\n')).toContain(question);
    expect(o.opens.filter(id => /_word\d\(/.test(id))).toHaveLength(4);
    // Taken, the engine's question: the riddle said, its four words the rows (OR-1301).
    await Played.leg(session, `focus:ask:${door}`);
    const screen = ScreenModel.build(session.campaign), leaf = new TerminalScene().leaf(session.campaign, screen);
    const asked = QuestionAsked.settle(session, MenuTree.framed({ screen, leaf } as unknown as Frame));
    const f = Terminal.foreground(session, leaf.glance, screen, { question: asked });
    expect(TerminalDoable.heading(f).join('\n')).toContain(question);
    expect(f.first.filter(l => /_word\d\(/.test(l.id))).toHaveLength(3);
    expect(f.back?.command).toBe('focus:place');
    await Played.leg(session, 'focus:place');
    expect(session.focus).toEqual({ kind: 'place' });
  });
  it('in the runner: opened, the riddle is on the screen, every word a row, and the right one opens the door', async () => {
    const focused = said(await runner.ask(JSON.stringify({ act: door })));
    expect(focused.scene.lines.join(' ')).toContain(question);
    // Three words and More… on the first page (OR-9020), the way back beside them, no row of it (DR-540); the last word
    // on the next, turned to by More… as a player turns it.
    const first = words(focused.offer.primary);
    expect(first).toHaveLength(3);
    expect(focused.offer.page?.back).toBe('focus:place');
    const more = focused.offer.primary.find(o => o.label === 'More…')!;
    const turned = said(await runner.ask(JSON.stringify({ act: more.id })));
    const answers = [...first, ...words(turned.offer.primary)];
    expect(answers).toHaveLength(4);
    expect(answers.map(o => o.label).join(' ')).toContain(`“${answer}”`);
    const right = answers.find(o => o.label.includes(`“${answer}”`))!;
    if (!words(turned.offer.primary).includes(right)) {
      said(await runner.ask(JSON.stringify({ act: turned.offer.page!.back! })));
    }
    const open = () => session.campaign.world.test(ModuleWriter.call('state', 'region__w2_riddle', 'region__open'));
    expect(open()).toBe(false);
    // A wrong word leaves the company at the door: the riddle's other words still the rows, and nothing of the place
    // told again (the gold walk of a1 had been told all of Redkeep three times over, once a word).
    const wrong = words(said(runner.said()).offer.primary).find(o => o.id !== right.id)!;
    const after = said(await runner.ask(JSON.stringify({ act: wrong.id })));
    expect(session.focus).toEqual({ kind: 'place', asking: door });
    expect(words(after.offer.primary).length).toBeGreaterThan(0);
    expect(after.offer.primary.map(o => o.id)).not.toContain(wrong.id);
    said(await runner.ask(JSON.stringify({ act: right.id })));
    expect(open()).toBe(true);
    // Answered, the four come back: the place asked as ever, no riddle.
    expect(session.focus.kind === 'place' && session.focus.asking).toBeFalsy();
  });
});
