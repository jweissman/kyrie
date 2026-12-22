import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';
import { StaleOffer } from '../../src/session/stale-offer';
import { PlaySession } from '../../src/session/play-session';
import { QuestionAsked } from '../../src/frame/question-asked';
import { MenuModel } from '../../src/frame/menu-model';
import { EngineHost } from '../../web/engine/engine-host';
import type { Frame } from '../../src/creation/protocol';

// An offer is of the frame it was made in (OR-10374): sent back with that frame's revision, one the game has moved on
// from is refused, though its act be still a legal one, and nothing is done; an older client, or a driver that says no
// revision, is taken at now's.
const yard = `Place yard "the yard" is room at 0, 0 outdoors. Company party "You" of 1 at yard.
  Action pat(actor: group) "Pat the dog" { Requires at(actor, yard). Result "He leans on you.". }
  Action whistle(actor: group) "Whistle for the dog" { Requires at(actor, yard). Result "He looks up.". }`;
const start = () => Tiny.start(yard, { horizon: [] });
const id = (t: Tiny, of: string) => t.campaign.offered().find(o => o.id.includes(of))!.id;

describe('an offer the game has moved on from', () => {
  it('is refused, though its act is still legal, and nothing is done or kept', async () => {
    const t = await start(), s = t.session, at = s.revision, pat = id(t, 'pat'), whistle = id(t, 'whistle');
    await s.command({ key: pat, at });
    expect(s.revision).toBe(at + 1);
    const steps = s.transcript.steps.length, receipts = s.receipts.length, was = s.canonical();
    expect(t.campaign.offered().some(o => o.id === whistle)).toBe(true);
    expect(await s.command({ key: whistle, at }).catch((e: unknown) => e)).toBeInstanceOf(StaleOffer);
    expect([s.transcript.steps.length, s.receipts.length, s.canonical()]).toEqual([steps, receipts, was]);
    // Offered now, or by a client that says no revision, it is done.
    await s.command({ key: whistle, at: s.revision });
    await s.command({ key: whistle });
    expect(s.revision).toBe(at + 3);
  });
  it('is one of a frame since asked another question, and every client\'s frame says its revision', async () => {
    const t = await start(), s = t.session, told = { screen: t.screen, leaf: t.leaf };
    const first = QuestionAsked.drawn(s, told);
    expect(first.revision).toBe(s.revision);
    await s.command({ key: 'focus:place', quiet: true });
    expect(s.stale(first.revision)).toBe(true);
    expect(QuestionAsked.drawn(s, told).revision).toBe(s.revision);
  });
  // The world held back, taken up between frames, is no one's act: what was offered is offered still.
  it('is not one of a frame read while the world was taken up, nor of a game taken up again', async () => {
    const t = await start(), s = t.session;
    await s.command({ key: id(t, 'pat') });
    const at = s.revision, kept = s.checkpoint();
    kept.transcript.steps.push({ command: 'take-up:nothing' });
    delete kept.transcript.steps.at(-1)!.digest;
    expect(PlaySession.resume(kept).revision).toBe(at);
    expect(PlaySession.resume(s.checkpoint()).stale(at)).toBe(false);
  });
  it('is answered by the page\'s engine with the frame as it is now', async () => {
    const t = await start(), host = new EngineHost(() => { /* nothing is posted that this reads */ });
    const first = host.adopt(t.session), pat = id(t, 'pat'), whistle = id(t, 'whistle');
    const next = await host.handle(MenuModel.request(pat, undefined, first.revision)) as Frame;
    expect(next.revision).toBe(first.revision! + 1);
    const steps = t.session.transcript.steps.length;
    const again = await host.handle(MenuModel.request(whistle, { again: false }, first.revision)) as Frame;
    expect(t.session.transcript.steps.length).toBe(steps);
    expect([again.revision, again.screen.place.id]).toEqual([next.revision, next.screen.place.id]);
    const done = await host.handle(MenuModel.request(whistle, { again: false }, again.revision)) as Frame;
    expect(done.revision).toBe(next.revision! + 1);
  });
});
