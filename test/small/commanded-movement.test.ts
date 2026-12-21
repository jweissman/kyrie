import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';
import { PlayerFrame } from '../../src/presentation/player-frame';
import { PlayerView } from '../../src/presentation/player-view';
import { ActionFeedbackView } from '../../src/presentation/action-feedback';
import { CrossingRefused } from '../../src/campaign/crossing-refused';

// A command as a client gives it says how it is carried (Given.movement, OR-9503's first step;
// doc/architecture/mission-22/beta/commanded-lifecycle.md (archived: docs-archive-2026-12-28)): a local act of the
// scene goes into no other hex, and a leg
// of a journey set out on from the map goes toward its leg's end, the one way across (Crossing). And it comes back with
// its telling: what was perceived before it and after, whether the company moved, and its feedback, worked out once
// as every client tells it, so that none reads them from the campaign again.
// Two stretches of fen drawn by hand, a path between them: the way across is no act of the scene, only of a journey.
const fen = `
  Place region "the Reedlands" is region.
  Place t0 "the near fen" is wilderness within region at 0, 0.
  Place t1 "the far fen" is wilderness within region at 1, 0.
  Place quay "the quay" is room within t0 outdoors.
  Place shed "the boat-shed" is room within t0 indoors.
  Place bank "the far bank" is room within t1 outdoors.
  Passage quay_shed "the shed door" is door between quay and shed.
  Passage causeway "the causeway" is path between quay and bank.
  Company party "You" of 1 at quay.
  Goal false.`;
const chart = { width: 2, height: 1, cover: '..', rivers: [], roads: {}, parts: {}, places: { t0: 0, t1: 1 } };
const start = () => Tiny.start(fen, { horizon: [], chart });
// The way's row as a journey's leg finds it (PlayerFrame.only: the ways, not the scene's offer).
const way = (t: Tiny, by: string) => PlayerFrame.only(t.campaign, new Set(['go'])).find(r => r.choice.id.includes(by))!;

describe('a command carried as it is given', () => {
  it('as a local act, never into another hex; as a journey\'s leg, toward its end', async () => {
    const t = await start(), s = t.session, across = way(t, 'causeway'), steps = s.transcript.steps.length;
    const given = { key: across.choice.id, act: across.action.id };
    await expect(s.command({ ...given, movement: 'local' })).rejects.toBeInstanceOf(CrossingRefused);
    await expect(s.command(given)).rejects.toBeInstanceOf(CrossingRefused);
    expect([t.where(), s.transcript.steps.length]).toEqual(['t__quay', steps]);
    const done = await s.command({ ...given, movement: { leg: 't__bank' } });
    expect(t.where()).toBe('t__bank');
    expect(done.step).toEqual(s.transcript.steps.at(-1));
    expect(done.receipt).toBe(s.receipts.at(-1));
  });
  it('within its own hex is done as a local act, and told as every client tells it', async () => {
    const t = await start(), s = t.session, shed = way(t, 'quay_shed');
    const before = PlayerView.observe(t.campaign);
    const done = await s.command({ key: shed.choice.id, act: shed.action.id });
    expect(t.where()).toBe('t__shed');
    const told = done.telling();
    expect(told).toBe(done.telling());
    expect(told.before).toEqual(before);
    expect(told.after).toBe(PlayerView.observe(t.campaign));
    expect(told.moved).toBe(true);
    expect(told.feedback).toEqual(ActionFeedbackView.read(t.campaign, done.result, before));
    expect(told.told('Go in')).toEqual({ event: done.result, feedback: told.feedback, said: 'Go in', moved: true });
  });
  it('quiet, is told nothing; unsealed, its frame is read only before the next command', async () => {
    const t = await start(), s = t.session, shed = way(t, 'quay_shed');
    const done = await s.command({ key: shed.choice.id, act: shed.action.id, quiet: true, unsealed: true });
    expect(() => done.telling()).toThrow(/quiet command has no telling/);
    const back = PlayerView.choices(t.campaign).find(r => r.choice.id.includes('quay_shed'))!;
    const unread = await s.command({ key: back.choice.id, act: back.action.id, unsealed: true });
    await s.command({ key: 'wait', quiet: true });
    expect(() => unread.projection()).toThrow(/was not kept/);
    expect(() => unread.telling()).toThrow(/was not kept/);
  });
});
