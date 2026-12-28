import { afterAll, describe, expect, it } from 'bun:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import type { Frame, Message } from '../../src/creation/protocol';
import { FightHand } from '../../src/frame/fight-hand';
import { TrialBook } from '../../src/ui/trial-book';
import { AsideStands } from '../../web/reader/aside-stands';
import { ReaderApp, type AppState } from '../../web/reader/reader-app';
import { FightPlay } from '../../web/reader/stage/fight-play';
import { FightStage } from '../../web/reader/stage/fight-stage';
import { ZxGrids } from '../../web/reader/spectrum/zx-grid';
import { ZxSides } from '../../web/reader/spectrum/zx-sides';
import { TrialReader } from '../../web/reader/trial-reader';
import { TrialWatched } from '../support/trial-watched';

// A trial of the books' is a playback on the fight's own page (the owner, 28 December: "playbacks in the full combat
// interface, not just a sim -- we should be able to pause, replay etc."; DR-507, OR-12920): the engine's side of it, by
// the requests the page makes (TrialReader); and the page's own part, its engine a stand-in with one answer.
class Page {
  static app(answer?: Frame) {
    const app = Object.create(TrialReader.prototype) as TrialReader & { state: AppState }, asked: unknown[] = [];
    app.state = { phase: 'loading', view: 'here', open: [], options: {}, cursor: 0, member: '' } as unknown as AppState;
    Object.assign(app, { apart: true, props: { query: new URLSearchParams('trial=species:owlbear') },
      engine: { request: (r: unknown) => { asked.push(r); return Promise.resolve(answer); } },
      setState: (to: Partial<AppState> | ((s: AppState) => Partial<AppState>)) => {
        app.state = { ...app.state, ...typeof to === 'function' ? to(app.state) : to };
      } });
    const heard = app as unknown as { listen: (m: Message) => void; taken: (row: unknown) => boolean };
    return { app, asked, takes: heard.taken.bind(app),
      hears: (frame: Frame) => { heard.listen({ kind: 'frame', frame }); } };
  }
  static drawn(frame: Frame): string[] {
    const { app, hears } = this.app(), was = ZxGrids.now;
    hears(frame);
    ZxGrids.now = () => ZxGrids.of(1280, 800, 1);
    try {
      return [FightStage.View, ZxSides.Fight].map(of =>
        renderToStaticMarkup(createElement(of, { app: app as ReaderApp })));
    } finally { ZxGrids.now = was; }
  }
}
const rows = (f: Frame) => f.combat!.outcome ? f.combat!.onward!.map(r => r.label)
  : f.question!.hand!.levels[FightHand.top]![0]!.rows.map(r => r.label);
const told = (f: Frame) => f.combat!.exchanges.map(x => x.text);
const [playing, paused] = [['Pause', 'Twice as fast', 'To the end', 'Back to the book'],
  ['Go on', 'The next blow', 'From the start', 'Back to the book']];

describe('a trial of the books', async () => {
  const w = await TrialWatched.of('species:owlbear', 4);
  afterAll(() => w.close());
  it('plays itself a blow at a time, and is paused, stepped, hurried and begun again', async () => {
    const first = await w.move('watch');
    expect([rows(first), first.opening, first.combat!.watched!.beat > 0])
      .toEqual([playing, ['Four heroes of level 4 face the owlbear.'], true]);
    expect([rows(await w.move('pace')), rows(await w.move('pace'))].map(r => r[1]))
      .toEqual(['Four times as fast', 'At its own pace']);
    while (w.frames.length < 2) { await Bun.sleep(20); }
    const held = await w.move('hold'), seen = w.frames.length;
    expect([rows(held), held.combat!.time?.running]).toEqual([paused, undefined]);
    await Bun.sleep(400);
    expect(w.frames.length).toBe(seen);
    const next = await w.move('next');
    expect([rows(next), told(next).length > told(held).length, told(next).slice(0, told(held).length)])
      .toEqual([paused, true, told(held)]);
    expect(rows(await w.move('go'))[0]).toBe('Pause');
    const again = await w.move('again');
    expect([again.combat!.round, told(again), again.combat!.watched!.showing]).toEqual([1, told(first), 2]);
  });
  it('is the same fight by the same dice, and another by others, each counted at its end', async () => {
    const end = async (move: string) => { await w.move(move); return w.move('end'); };
    const [one, same, other] = [await end('again'), await end('again'), await end('dice')];
    expect([one.combat!.watched!.skipped, told(same), rows(one)]).toEqual([true, told(one),
      ['Watch it again', 'With new dice', 'Fight it yourself', 'Back to the book']]);
    expect(told(other)).not.toEqual(told(one));
    // Nobody has the coin or the experience of it after, and none is told (Aldred's last blow had gained him both).
    expect([one, other].flatMap(told).filter(x => /gains? \d+ (gold|experience)/.test(x))).toEqual([]);
    expect([one, other].map(f => f.combat!.after!.some(l => l.startsWith('Of two trials')))).toEqual([false, true]);
  });
  it('is fought by the reader too, from its threshold, the four in their hands', async () => {
    const seen = w.frames.length;
    void w.move('foe:species:owlbear');
    while (w.frames.length === seen) { await Bun.sleep(5); }
    const opens = w.frames.at(-1)!, { allies, foes } = opens.combat!;
    expect([opens.question!.hand!.opens, opens.combat!.watched, foes.map(f => f.name)])
      .toEqual([FightHand.threshold, undefined, ['the owlbear']]);
    const faces = allies.map(f => f.face?.id);
    expect([faces.length, new Set(faces).size, faces.every(Boolean)]).toEqual([4, 4, true]);
  });
  it('keeps no game, and sends a page no more than its fight', () => {
    expect(w.heard.filter(m => m.kind !== 'frame' && m.kind !== 'progress')).toEqual([]);
    expect(Math.max(...w.frames.map(f => JSON.stringify(f).length))).toBeLessThan(200_000);
    expect(w.frames.every(f => !f.question?.books && !f.entries.length)).toBeTrue();
  });
  it('is drawn with its rows in both dresses, each blow played, on one page for the hand and the keys', async () => {
    const [first, next] = [await w.move('again'), await w.move('next')];
    for (const f of [first, await w.move('hold')]) {
      expect(Page.drawn(f).map(html => rows(f).filter(l => !html.includes(l)))).toEqual([[], []]);
    }
    const { app, asked, hears, takes } = Page.app(next);
    hears(first);
    expect([app.state.phase, app.state.fight?.first]).toEqual(['play', true]);
    const page = ReaderApp.shown(app.state.frame), before = first.combat!.exchanges.length;
    hears(next);
    // What came since the frame before is what is played, and the page is the one a press was begun on.
    expect([app.state.fight?.seen, ReaderApp.shown(app.state.frame) === page]).toEqual([before, true]);
    expect(FightPlay.page((await w.move('end')).combat)).toBeUndefined();
    expect([takes({ id: 'trial:hold', command: 'trial:hold' }), asked]).toEqual([true, [{ kind: 'rehearsal', move: 'hold' }]]);
  });
  it('is offered by the rows and addresses the books link to, and has no aside of a game', () => {
    expect(TrialBook.address('species:owlbear/fell', 4, true)).toBe('mono.html?trial=species%3Aowlbear%2Ffell&level=4&fight');
    expect(TrialBook.entry('species:owlbear/fell')).toBe('encyclopedia/index.html?id=species-owlbear');
    const app = { apart: true, state: { phase: 'play', frame: {} } } as unknown as ReaderApp;
    expect(AsideStands.of(app)).toBeUndefined();
  });
});
