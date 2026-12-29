import { describe, expect, it } from 'bun:test';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { EngineHost } from '../web/engine/engine-host';
import type { Frame } from '../src/creation/protocol';
import { Traces } from '../src/cli/traces';
import { PlaySession, type SessionCheckpoint } from '../src/session/play-session';
import { PlayerView } from '../src/presentation/player-view';

// A game played in a generated world, replayed in the terminal from its transcript. Found by an architecture
// review: the terminal's replay could not start a generated world at all, since the world is drawn, not read from a
// file, and the transcript did not keep what it was drawn for. It keeps it now (Transcript.drawn), and the world is
// drawn again from it (DrawnWorld), by the same options the browser draws it by.
interface Drawing { randomSeed(act: unknown, domain: string): string }
class Played {
  static async game() {
    const host = new EngineHost(() => undefined);
    await host.handle({ kind: 'begin', campaign: 'world', seed: 'a1', origin: 'wanderer',
      party: [{ name: 'Wenna', raceId: 'human', classId: 'warrior' }] });
    const session = (host as unknown as { session: PlaySession }).session;
    for (const pick of [/^Wait/, /^Take /, /^Wait/]) {
      const c = PlayerView.choices(session.campaign).find(x => pick.test(x.choice.name))!;
      await host.handle({ kind: 'perform', command: c.choice.id }) as Frame;
    }
    return session;
  }
  // A life begun as the page begins one, and what an act's dice are keyed by in it.
  static async begun(host: EngineHost) {
    await host.handle({ kind: 'begin', campaign: 'world', seed: 'pufopude', origin: 'map',
      party: [{ name: 'Leofric', raceId: 'human', classId: 'warrior' }] });
    return { host, session: (host as unknown as { session: PlaySession }).session };
  }
  static dice(session: PlaySession): string {
    return (session.campaign as unknown as Drawing).randomSeed({ id: 'an_act' }, 'combat');
  }
}

describe('a game in a generated world', () => {
  it('is replayed in the terminal from its transcript, to the same game', async () => {
    const session = await Played.game(), transcript = session.transcript;
    // Its far placements held back, as every client begins a life (OR-1822), and those near through the first frame,
    // as the page begins one (OR-7850): the replay draws it so again.
    expect(transcript.drawn).toEqual({ party: [{ name: 'Wenna', raceId: 'human', classId: 'warrior' }],
      origin: 'wanderer', lazy: 'frame' });
    // Its three commands, the aim the way into the town takes up as it is gone by (OR-13284), and what the world held
    // through the first frame taken up by a step of its own before them.
    const [waited, took, ...on] = transcript.steps.map(x => x.command).filter(x => !PlaySession.taking(x));
    expect([waited, took, on.length]).toEqual(['wait', 'follow:origin__work', 2]);
    expect(session.canonical()).not.toContain(process.cwd());
    const dir = mkdtempSync(join(tmpdir(), 'kyrie-replay-')), file = join(dir, 'a1.transcript.json');
    try {
      writeFileSync(file, JSON.stringify(transcript));
      const replayed = spawnSync(resolve(import.meta.dir, '../bin/kyrie'), ['replay', file],
        { encoding: 'utf8', maxBuffer: 1 << 28 });
      expect([replayed.status, replayed.stderr]).toEqual([0, '']);
      // The same game, drawn where the terminal stands: only the world's path is the terminal's own.
      const game = JSON.parse(replayed.stdout) as { transcript: { scenario: string }; save: unknown };
      expect(JSON.stringify(game.save)).not.toContain(process.cwd());
      expect(game.transcript.scenario).toBe(resolve(transcript.scenario));
      game.transcript.scenario = transcript.scenario;
      expect(JSON.stringify(game)).toBe(session.canonical());
    } finally { rmSync(dir, { recursive: true, force: true }); }
  }, 180000);

  // OR-12673: a journey takes up nothing on its way, and is kept as its legs; each leg, played again, had taken up what
  // the journey passed (a circus come to the country), and the game played again parted from the one kept.
  it('is replayed past a journey that passed what the world held back, taking up only what the record says', async () => {
    const { host, session } = await Played.begun(new EngineHost(() => undefined));
    await host.handle({ kind: 'travel', destination: 'region__s1_wood_stones' });
    const kept = session.transcript, again = await Traces.begun(kept);
    await again.replay(kept.steps);
    expect(again.transcript.steps).toEqual(kept.steps);
  }, 180000);

  // OR-12674: whoever fell and began again in the same world missed the same beast with the same ten blows.
  it('has dice of its own in each life after the first, and is replayed with them', async () => {
    const first = await Played.begun(new EngineHost(() => undefined)), second = await Played.begun(first.host);
    expect(first.session.transcript.drawn!.luck).toBeUndefined();
    expect(second.session.transcript.drawn!.luck).toBe('pufopude:1');
    expect(Played.dice(second.session)).not.toBe(Played.dice(first.session));
    expect(second.session.scenario).toBe(first.session.scenario);
    expect(Played.dice(await Traces.begun(second.session.transcript))).toBe(Played.dice(second.session));
    // Kept by the page's own way, which waits for what the page is reading ahead.
    const kept = JSON.parse(await second.host.handle({ kind: 'checkpoint' }) as string) as { checkpoint: SessionCheckpoint };
    expect(Played.dice(PlaySession.resume(kept.checkpoint))).toBe(Played.dice(second.session));
  }, 180000);
});
