import { afterEach, describe, expect, it } from 'bun:test';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { NodeBundleSource } from '../../src/campaign/node-bundle-source';
import { PlaySession } from '../../src/session/play-session';
import { PlayerFrame } from '../../src/presentation/player-frame';
import { PlayerView } from '../../src/presentation/player-view';
import { CommandCoordinator } from '../../src/session/command-coordinator';
import { EngineHost } from '../../web/engine/engine-host';

// OR-8696 with OR-8695 (maturity-order-2026-12-19.md, step 2): a client may send the grounded act its row carries
// (row.action.id), the row's id kept as the command's key; the coordinator takes it against the legal actions
// (Campaign.offered) and builds no frame to find it, where a row's id (an older client's, a kept transcript's) is found
// through the frame as before (PlayerView.resolve).
const home = `Module home "Home" {
  Place field "a field" is wilderness.
  Place barley "the barley" is room within field at 0, 0.
  Company party "You" of 1 at barley.
  Action wait(actor: group) "Wait by the barley" {
    Requires able(actor). Time 1.
  }
}`;
let dir: string | undefined;
async function begun(): Promise<PlaySession> {
  dir = mkdtempSync(join(tmpdir(), 'kyrie-command-as-act-'));
  writeFileSync(join(dir, 'home.kyr'), home);
  writeFileSync(join(dir, 'home.json'), JSON.stringify({ version: 1, source: ['home.kyr'], rules: ['core'],
    globals: ['party'], exports: { party: 'party' } }));
  writeFileSync(join(dir, 'probe.campaign.json'), JSON.stringify({ version: 1, name: 'Probe: command as act',
    modules: [{ id: 'home', bundle: 'home.json' }], party: [{ name: 'Ama', raceId: 'human', classId: 'warrior' }] }));
  return PlaySession.start(join(dir, 'probe.campaign.json'), 'command-as-act', new NodeBundleSource());
}
// How many frames are asked for while it runs.
async function framed<T>(run: () => T | Promise<T>): Promise<{ value: T; frames: number }> {
  const of = PlayerFrame.of.bind(PlayerFrame);
  let frames = 0;
  PlayerFrame.of = c => { frames++; return of(c); };
  try { return { value: await run(), frames }; } finally { PlayerFrame.of = of; }
}
afterEach(() => { if (dir) { rmSync(dir, { recursive: true, force: true }); dir = undefined; } });

describe('a command given as its act (OR-8696)', () => {
  it('is resolved against the legal actions with no frame built, and done as its row would be', async () => {
    const s = await begun(), act = s.campaign.offered().find(a => a.schema === 'wait')!.id;
    const given = await framed(() => CommandCoordinator.act(s.campaign, 'wait', act));
    expect(given).toEqual({ value: act, frames: 0 });
    expect(await framed(() => CommandCoordinator.act(s.campaign, act))).toEqual({ value: act, frames: 0 });
    // As it was found before: through the frame, whose row's id is an abbreviation of its act (its actor dropped).
    expect(await framed(() => PlayerView.resolve(s.campaign, act))).toEqual({ value: act, frames: 1 });
    expect(PlayerFrame.of(s.campaign).row('wait')!.action.id).toBe(act);
    expect(act).not.toBe('wait');
    // Nor anywhere in the command: its frame is asked only as a client reads the projection after it. A client that
    // tells the act reads what was perceived before it (Given.quiet, OR-9503), the frame it chose its row from.
    const done = await framed(() => s.command({ key: 'wait', act, quiet: true }));
    expect(done.frames).toBe(0);
    expect(done.value.result.action).toBe(act);
    expect(done.value.receipt).toMatchObject({ id: 'wait', outcome: 'success' });
    // Kept by the row's id, as a transcript keeps it: replayed by that id, as an old transcript is.
    expect(s.transcript.steps.map(t => t.command)).toEqual(['wait']);
    expect(done.value.projection().rows.some(r => r.choice.id === 'wait')).toBe(true);
  });
  it('still resolves a row id through the frame, and a stale act by its key', async () => {
    const s = await begun(), act = PlayerFrame.of(s.campaign).row('wait')!.action.id;
    expect(CommandCoordinator.act(s.campaign, 'wait')).toBe(act);
    expect(CommandCoordinator.act(s.campaign, 'wait', 'wait(nobody)')).toBe(act);
    expect(() => CommandCoordinator.act(s.campaign, 'ring')).toThrow();
  });
  it('is sent by the page\'s host as its row\'s act, never found again through the frame', async () => {
    const s = await begun(), act = PlayerFrame.of(s.campaign).row('wait')!.action.id, host = new EngineHost(() => undefined);
    (host as unknown as { session: PlaySession }).session = s;
    const resolve = PlayerView.resolve.bind(PlayerView);
    let found = 0;
    PlayerView.resolve = (c, command) => { found++; return resolve(c, command); };
    try { await host.handle({ kind: 'perform', command: 'wait' }); } finally { PlayerView.resolve = resolve; }
    expect(found).toBe(0);
    expect(s.campaign.history.at(-1)!.action).toBe(act);
    expect(s.transcript.steps.map(t => t.command)).toEqual(['wait']);
  });
});
