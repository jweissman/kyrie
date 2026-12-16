import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';
import { EngineHost } from '../../web/engine/engine-host';
import { PlayerFrame } from '../../src/presentation/player-frame';
import { PlayerView } from '../../src/presentation/player-view';
import { ScreenModel } from '../../src/ui/screen-model';
import type { Commanded } from '../../src/session/command-coordinator';
import type { Frame } from '../../src/creation/protocol';
import type { PlaySession } from '../../src/session/play-session';

// The page's host holds the command's own result (OR-9503's first step; doc/architecture/mission-22/beta/
// commanded-lifecycle.md): its act done by PlaySession.enact keeps the Commanded the transaction made (the event, its
// receipt, its step, the projection after it), where perform had thrown it away, and the frame the page is sent is
// built from that one projection. Nothing else changes: the same path, the same receipts and steps.
const yard = `
  Place yard "the yard" is room at 0, 0 outdoors.
  Company party "You" of 1 at yard.
  Action drive(actor: group) "Drive the beasts on" { Requires at(actor, yard). Time 1.
    On success { Set quantity(actor, gold) to 1. } Result "The beasts go in at a run.". }
  Goal false.`;
const party = [{ name: 'Wenna', raceId: 'human', classId: 'warrior' }];
const host = async () => {
  const t = await Tiny.start(yard, { party, horizon: [] }), h = new EngineHost(() => undefined);
  (h as unknown as { session: PlaySession }).session = t.session;
  return { t, h, held: () => (h as unknown as { commanded?: Commanded }).commanded };
};
const drive = (s: PlaySession) => PlayerView.choices(s.campaign).find(x => /drive/.test(x.choice.id))!.choice.id;

describe('the page\'s host and the command\'s own result', () => {
  it('keeps the Commanded of its act: the session\'s receipt and step, and the projection its frame is built on', async () => {
    const { t, h, held } = await host(), s = t.session;
    const frame = await h.handle({ kind: 'perform', command: drive(s) }) as Frame;
    const done = held()!;
    expect(done.result.act).toMatchObject({ declaration: 'drive' });
    expect(done.receipt).toBe(s.receipts.at(-1));
    expect(done.receipt?.outcome).toBe('success');
    expect(done.step).toEqual(s.transcript.steps.at(-1));
    // One projection: the Commanded's is the frame the page's rows are drawn from, not a second working-out.
    expect(done.projection()).toBe(PlayerFrame.of(s.campaign));
    expect(ScreenModel.build(s.campaign).place.id).toBe(frame.screen.place.id);
  });
  it('returns a session\'s own command whole, with the receipt and the step it kept', async () => {
    const { t } = await host(), s = t.session;
    const done = await s.enact('follow:');
    expect(done.receipt).toBe(s.receipts.at(-1));
    expect(done.step).toEqual({ command: 'follow:', digest: expect.any(String) });
    expect(done.result.action).toBe('follow');
  });
});
