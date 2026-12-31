import { afterAll, describe, expect, it } from 'bun:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import type { Frame } from '../../src/creation/protocol';
import type { Choice } from '../../src/presentation/choice-list';
import { FightHand } from '../../src/frame/fight-hand';
import { FightTold } from '../../src/frame/fight-told';
import { CompanyMirror } from '../../src/campaign/company-mirror';
import { CombatModel } from '../../src/ui/combat-model';
import { PlaySession } from '../../src/session/play-session';
import { EngineHost } from '../../web/engine/engine-host';
import { KeptGame } from '../../web/engine/kept-game';
import { ReaderApp, type AppState } from '../../web/reader/reader-app';
import { FightStage } from '../../web/reader/stage/fight-stage';
import { ZxGrids } from '../../web/reader/spectrum/zx-grid';
import { ZxSides } from '../../web/reader/spectrum/zx-sides';
import { Rehearsing } from '../support/rehearsing';
import { Tiny } from '../support/tiny';

// A rehearsal is the fight itself, and nothing is lost by losing it (the owner, 27 December: "identical to the combat
// experience, just without consequences for losing -- it shouldn't be a separate simulator environment"; DR-482,
// OR-12540): put to the host as the page puts it, beside the same foe fought in the world.
const yard = `
  Place yard "the yard" is room outdoors.
  Company party "You" of 2 at yard.
  Person hound "the grey hound" at yard { Species wolf. Level 2. }
  Person wyvern "the wyvern of the ford" at yard { Species wyvern. Level 9. }
  Initially Assert forewarned(party, hound). Initially Assert forewarned(party, wyvern).
  Thing pane "the standing glass" at yard is scenery { State clear "A handprint shines on it.". }
  Action glass "Face your doubles" at yard {
    Requires state(pane, clear) and not metReflection(actor). Resolve reflection(actor).
    On success { Assert metReflection(actor). } Result "Your faces are yours again.". }
  Action look "Look about the yard" at yard { Requires able(actor). Result "Nothing stirs.". }`;
const [hound, wyvern] = ['band:t__hound', 'band:t__wyvern'];
const started = async () => new Rehearsing((await Tiny.start(yard, { horizon: ['discovery', 'conflict'],
  party: [{ name: 'Wenna', raceId: 'human', classId: 'warrior', level: 1 },
    { name: 'Odo', raceId: 'human', classId: 'mage', level: 1 }] })).session);
const rows = (f: Frame, level = FightHand.threshold): Choice[] =>
  (f.question!.hand!.levels[level] ?? []).flatMap(p => p.rows);
const command = (f: Frame, label: string) => rows(f).find(c => c.label === label)!.command!;
const told = (f: Frame) => f.combat!.exchanges.map(x => x.text);
const onward = ['Rehearse it again', 'Choose another opponent', 'Back to the company'];

// The page's own part, its engine a stand-in: what a press asks, and what is shown once it is answered.
class Page {
  static app(frame: Frame, answer: Frame) {
    const app = Object.create(ReaderApp.prototype) as ReaderApp & { state: AppState }, asked: unknown[] = [];
    const page = app as unknown as { perform: (c: Choice, said: string) => Promise<void>; onward: () => void };
    app.state = { phase: 'play', view: 'here', open: [], options: {}, cursor: 0, member: '', error: '', frame } as unknown as AppState;
    Object.assign(app, { kept: () => [], failed: (error: unknown) => { throw error; },
      props: { query: new URLSearchParams() },
      choose: (c: Choice) => { void page.perform(c, c.label); },
      engine: { request: (request: unknown) => { asked.push(request); return Promise.resolve(answer); } },
      setState: (s: Partial<AppState>) => { app.state = { ...app.state, ...s }; } });
    return { app, asked, onward: () => { page.onward(); } };
  }
  static drawn(frame: Frame) {
    const { app } = this.app(frame, frame), was = ZxGrids.now;
    ZxGrids.now = () => ZxGrids.of(1280, 800, 1);
    try {
      return { painted: renderToStaticMarkup(createElement(FightStage.View, { app })),
        spectrum: renderToStaticMarkup(createElement(ZxSides.Fight, { app })) };
    } finally { ZxGrids.now = was; }
  }
}

describe('a rehearsal', () => {
  afterAll(() => { EngineHost.keeps = false; });
  it('opens on the threshold of a fight in the world, with its rows, its hand and its forecasts, under its own name', async () => {
    const r = await started(), w = await started();
    const mine = await r.rehearse(hound), theirs = await w.perform('attack(t__hound)');
    const said = (f: Frame) => rows(f).map(c => [c.label, c.note, c.command]);
    expect(said(mine)).toEqual(said(theirs));
    expect(rows(mine).map(c => c.label)).toEqual(['Engage', 'Flee', 'Fight by rounds']);
    // Everything a fight in the world is told by is told of it, but its own at the moment: what whoever acts first
    // cannot do yet, why a fight that goes on by itself stopped, and how it stands, which comes once it is reckoned.
    const own = new Set(['unavailable', 'halted', 'danger', 'standing']);
    const keys = (f: Frame) => Object.keys(f.combat!).filter(k => !own.has(k)).sort();
    expect(keys(mine)).toEqual(keys(theirs));
    expect(Object.keys(mine.question!).sort()).toEqual(Object.keys(theirs.question!).sort());
    expect(mine.combat!.threshold).toMatchObject({ against: 'The grey hound stands against you.',
      weight: { said: expect.stringMatching(/^It has \d+ health and hits for \d/) } });
    expect(mine.combat!.foes[0]!.intent).toBeTruthy();
    expect(mine.screen.place.name).toBe('A rehearsal');
    expect(mine.opening).toEqual(['You piece the grey hound together from the telling.']);
    for (let i = 0; i < 200 && !r.frames.at(-1)!.combat!.standing; i++) { await Rehearsing.moment(); }
    expect(r.frames.at(-1)!.combat!.standing?.text).toBeTruthy();
  }, 20000);
  it('is fought by the orders a fight takes, on its clock or by rounds', async () => {
    const r = await started();
    const timed = await r.answer({ choice: command(await r.rehearse(wyvern), 'Engage') });
    expect(timed.combat!.outcome || timed.combat!.time).toBeTruthy();
    await r.through();
    const blow = rows(await r.rehearse(wyvern), FightHand.top).find(c => c.command?.startsWith('melee>'))!;
    const next = await r.answer({ choice: blow.command });
    expect(told(next).length).toBeGreaterThan(0);
    expect(next.combat!.time).toBeUndefined();
    expect(told(await r.answer({})).length).toBeGreaterThan(told(next).length);
  }, 20000);
  // The same transcript, world, creatures, draws, hour, aims and memory after as before; only a first bout with a foe,
  // won or lost, leaves its lesson, and one the company ran from leaves none.
  it('leaves the campaign as it was, byte for byte, fled, won and lost, but for the lesson of a first bout', async () => {
    const r = await started(), look = r.session.campaign.offered().find(o => o.name.startsWith('Look'))!.id;
    await r.perform(look);
    const place = r.session.campaign.world, bouts: [string, string, boolean][] = [];
    const bout = async (foe: string, fight: (f: Frame) => Promise<Frame>) => {
      const was = r.checkpoint, begun = await r.rehearse(foe);
      expect(r.checkpoint).toBe(was);
      const end = await fight(begun);
      expect([end.ending, end.screen.running]).toEqual([undefined, true]);
      expect(rows(end, FightHand.top).map(c => c.label)).toEqual(onward);
      bouts.push([end.combat!.outcome!, end.combat!.after!.at(-1)!.split('.')[0]!, r.checkpoint === was]);
      return told(end).join('\n');
    };
    const flee = async (f: Frame) => {
      while (!f.combat!.outcome) { f = await r.answer({ choice: 'flee>' }); }
      return f;
    };
    await bout(hound, flee);
    for (const foe of [hound, hound]) { await bout(foe, () => r.through()); }
    const lost: string[] = [];
    for (const foe of [wyvern, wyvern, wyvern]) { lost.push(await bout(foe, () => r.through())); }
    expect(bouts).toEqual([['escaped', 'The company withdrew before the lesson was complete', true],
      ['fighters', 'Earned 1 dream XP', false], ['fighters', 'Lesson already learned', true],
      ['goblins', 'Earned 1 dream XP', false], ['goblins', 'Lesson already learned', true],
      ['goblins', 'Lesson already learned', true]]);
    // Each try is drawn anew, by its number.
    expect(new Set(lost).size).toBeGreaterThan(1);
    // The two lessons and nothing else: two steps of the transcript, one measure of the world and the list of them.
    const after = r.session.checkpoint(), c = r.session.campaign;
    expect(after.transcript.steps.map(x => x.command)).toEqual([look, `dream:${hound}`, `dream:${wyvern}`]);
    expect(c.world.delta(place).changes.map(x => [x.name, x.value])).toEqual([['dreamExperience', 2]]);
    expect([c.dreamLessons, c.history.length]).toEqual([[hound, wyvern], 1]);
  }, 30000);
  // The company's doubles in a glass of the world (returner-v3-3, P165 to P176; OR-12265): the one row of its evening
  // that began a fight with no red on it, four on four with no Engage or Flee, and nothing said to be won by it.
  it('is what a glass of the world shows: red on its row, asked at its threshold, by its own faces, and worth something', async () => {
    const r = await started(), c = r.session.campaign;
    const act = c.offered().find(o => o.name.startsWith('Face'))!.id;
    // The glass a thing with one act in it, which is a risk: led for the marvel it is, and for the danger too.
    const row = r.first.leaf.glance!.offer!.primary.find(p => p.choice.includes('pane'));
    expect(row!.aspects).toEqual(['danger']);
    expect(row!.marks[0]).toMatchObject({ kind: 'fight', brief: 'could be lost', ask: true });
    expect(row!.marks[0]!.said).toContain('nobody is hurt by it');
    const faces = new Map(c.partyIds.map(id => [id, { id, src: `${id}.webp`, medium: `${id}.webp` }]));
    const shown = CombatModel.build(c.within(() => CompanyMirror.rehearsed(c, undefined, 'glass')), undefined, faces);
    expect(shown.foes.map(f => f.face)).toEqual(c.partyIds.map(id => ({ ...faces.get(id)!, mirrored: true })));
    const asked = await r.perform(act), was = c.partyIds.map(id => c.creatureStore.peek(id).state.experience);
    expect(rows(asked).map(x => x.label)).toEqual(['Engage', 'Flee', 'Fight by rounds']);
    expect(asked.combat!.foes.map(f => f.name)).toEqual(['Wenna’s double', 'Odo’s double']);
    let end = await r.through();
    for (let i = 0; i < 9 && end.combat!.outcome !== 'fighters'; i++) { await r.perform(act); end = await r.through(); }
    const gained = c.partyIds.map((id, i) => c.creatureStore.peek(id).state.experience - was[i]!);
    expect([new Set(gained).size, gained[0]! > 0]).toEqual([1, true]);
    expect(end.combat!.after!.join(' ')).toContain(`each gain ${gained[0]} experience`);
    expect(FightTold.end(end.combat!, end.screen)[0]!.label).toBe('What it would have cost');
  }, 20000);
  it('is no part of the game saved, kept or left in the middle of it', async () => {
    EngineHost.keeps = true;
    const r = await started(), file = () => r.host.handle({ kind: 'checkpoint' });
    const before = r.checkpoint, was = await file(), begun = await r.rehearse(wyvern);
    await r.answer({ choice: rows(begun, FightHand.top).find(c => c.command?.startsWith('melee>'))!.command });
    // A move chosen once, to be asked again (a grave one), is held by the rehearsal and never by the session.
    const armed = await r.host.handle({ kind: 'perform', command: 'focus:arm:flee>' }) as Frame;
    expect([armed.question!.focus.armed, r.session.focus.armed]).toEqual(['flee>', undefined]);
    // Saved at once, the fight not waited for, and kept in this browser as it was before it.
    expect(await file()).toBe(was);
    for (let i = 0; i < 2000 && !r.posts.some(m => m.kind === 'saved'); i++) { await Rehearsing.moment(); }
    const kept = r.posts.find(m => m.kind === 'saved')!, read = await KeptGame.opened(kept.save, kept.world?.text);
    const opened = PlaySession.resume(KeptGame.join(read.parsed, read.part).checkpoint);
    expect(opened.checkpoint(true)).toEqual(JSON.parse(before));
    // Anything else pressed meanwhile is answered with the fight as it stands.
    expect((await r.page('memories')).screen.place.name).toBe('A rehearsal');
    // Left for another game, it is over, and neither game has anything of it.
    const next = await started(), theirs = next.checkpoint, end = r.end.then(() => 'told', (e: Error) => e.message);
    r.host.adopt(next.session);
    expect(await end).toBe('That game is no longer under way.');
    expect([r.checkpoint, next.checkpoint]).toEqual([before, theirs]);
  }, 30000);
  // The page, both dresses of it, has the frames as any fight's; the ways on are the engine's rows, whole even where
  // the foes felled everyone before the company was asked anything, and the key that goes on takes the last of them.
  it('is drawn in both dresses as a fight, says once that it is a rehearsal, and leads back to the company', async () => {
    const r = await started(), begun = await r.rehearse(wyvern), end = await r.through();
    for (const [frame, labels] of [[begun, ['Engage', 'Flee']], [end, onward]] as const) {
      const { painted, spectrum } = Page.drawn(frame);
      for (const page of [painted, spectrum]) {
        expect(page.match(/A rehearsal/gi)).toHaveLength(1);
        expect(labels.filter(l => !page.includes(l))).toEqual([]);
      }
    }
    const { app, asked, onward: on } = Page.app(end, await r.page('company'));
    on();
    await Rehearsing.moment();
    expect(asked).toEqual([{ kind: 'rehearsal', move: 'company' }]);
    expect([app.state.view, app.state.sheet, app.state.frame!.combat]).toEqual(['company', 'rehearsal', undefined]);
    // The rehearsal's own page, behind however many the company's doors are folded into (OR-13756 gave them one more).
    const { id, ask, back } = app.menu.page!;
    expect([id.split('>').at(-1), ask, id.startsWith(back ?? '')]).toEqual(['rehearsal', 'The company together', true]);
  }, 20000);
});
