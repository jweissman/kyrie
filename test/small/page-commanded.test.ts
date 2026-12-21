import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';
import { EngineHost } from '../../web/engine/engine-host';
import { PlayerFrame } from '../../src/presentation/player-frame';
import { PlayerView } from '../../src/presentation/player-view';
import { ScreenModel } from '../../src/ui/screen-model';
import type { Commanded } from '../../src/session/command-coordinator';
import type { Entry, Frame } from '../../src/creation/protocol';
import type { PlaySession } from '../../src/session/play-session';

// The page's host acts through the session's one public lifecycle (OR-9503; doc/architecture/mission-22/beta/
// doc/architecture/mission-22/beta/commanded-lifecycle.md (archived: docs-archive-2026-12-28)): a row, a journey's leg,
// an aim followed and a command of the focus each go through
// PlaySession.command, and the host keeps the Commanded it returns. What it tells of the act is that command's own: its
// telling (what was perceived before and after, whether the company moved, the feedback) and its entry in the story,
// and the screen it sends is built from the command's projection (ScreenModel.of), never asked of the campaign again.
const yard = `
  Place yard "the yard" is room at 0, 0 outdoors.
  Company party "You" of 1 at yard.
  Action drive(actor: group) "Drive the beasts on" { Requires at(actor, yard). Time 1.
    On success { Set quantity(actor, gold) to 1. } Result "The beasts go in at a run.". }
  Goal false.`;
// Two stretches of fen drawn by hand, a path between them: the way across is a journey's alone (the map's).
const fen = `
  Place region "the Reedlands" is region.
  Place t0 "the near fen" is wilderness within region at 0, 0.
  Place t1 "the far fen" is wilderness within region at 1, 0.
  Place quay "the quay" is room within t0 outdoors.
  Place bank "the far bank" is room within t1 outdoors.
  Passage causeway "the causeway" is path between quay and bank.
  Company party "You" of 1 at quay.
  Goal false.`;
const chart = { width: 2, height: 1, cover: '..', rivers: [], roads: {}, parts: {}, places: { t0: 0, t1: 1 } };
const party = [{ name: 'Wenna', raceId: 'human', classId: 'warrior' }];
const host = async (kyr = yard, options: Parameters<typeof Tiny.start>[1] = {}) => {
  const t = await Tiny.start(kyr, { party, horizon: [], ...options }), h = new EngineHost(() => undefined);
  (h as unknown as { session: PlaySession }).session = t.session;
  const inside = h as unknown as { commanded?: Commanded; log: Entry[] };
  return { t, h, held: () => inside.commanded, story: () => inside.log };
};
const drive = (s: PlaySession) => PlayerView.choices(s.campaign).find(x => /drive/.test(x.choice.id))!.choice.id;
// How many times a reading is asked while the host answers.
const counted = async (on: object, name: string, run: () => Promise<unknown>) => {
  const o = on as Record<string, (...a: unknown[]) => unknown>, was = o[name]!;
  let n = 0;
  o[name] = (...a: unknown[]) => { n++; return was.apply(on, a); };
  try { await run(); } finally { o[name] = was; }
  return n;
};

describe('the page\'s host and the command\'s own result', () => {
  it('keeps the Commanded of its act, and tells it by the command\'s own telling and projection', async () => {
    const { t, h, held, story } = await host(), s = t.session;
    let frame: Frame | undefined;
    const built = await counted(ScreenModel, 'build', async () => {
      frame = await h.handle({ kind: 'perform', command: drive(s) }) as Frame;
    });
    const done = held()!;
    expect(done.result.act).toMatchObject({ declaration: 'drive' });
    expect(done.receipt).toBe(s.receipts.at(-1));
    expect(done.receipt?.outcome).toBe('success');
    expect(done.step).toEqual(s.transcript.steps.at(-1));
    // One projection: the Commanded's is the frame the page's screen is built from, not a second working-out.
    expect(built).toBe(0);
    expect(done.projection()).toBe(PlayerFrame.of(s.campaign));
    expect(ScreenModel.of(done.projection()).place.id).toBe(frame!.screen.place.id);
    // Its story's entry is the command's telling's, in the page's words for the row.
    const telling = done.telling();
    expect(story().at(-1)).toEqual(telling.entry({ id: 0, said: '', move: false, named: true }));
    expect(telling.feedback.result).toBe('The beasts go in at a run.');
  });
  it('sends an aim followed and a command of the focus through the same lifecycle', async () => {
    const { t, h, held } = await host(), s = t.session;
    await h.handle({ kind: 'perform', command: drive(s) });
    await h.handle({ kind: 'perform', command: 'follow:' });
    expect(held()!.receipt).toBe(s.receipts.at(-1));
    expect(held()!.step).toEqual({ command: 'follow:', digest: expect.any(String) });
    expect(held()!.result.action).toBe('follow');
    await h.handle({ kind: 'perform', command: 'focus:place' });
    expect(held()!.step).toEqual({ command: 'focus:place', digest: expect.any(String) });
    expect(held()!.receipt).toBe(s.receipts.at(-1));
  });
  it('takes a journey\'s legs as commands carried toward their ends, each told by its own receipt', async () => {
    const { t, h, held, story } = await host(fen, { chart }), s = t.session;
    const frame = await h.handle({ kind: 'travel', destination: 't__bank' }) as Frame;
    expect(t.where()).toBe('t__bank');
    expect(frame.travel?.arrived).toBe(true);
    const done = held()!;
    expect(done.receipt).toBe(s.receipts.at(-1));
    expect(done.telling().moved).toBe(true);
    expect(story().at(-1)).toMatchObject({ place: 't__bank', arrival: true });
  });
});
