import { describe, expect, it } from 'bun:test';
import { TwoExpeditions } from './support/two-expeditions';
import { EngineHost } from '../web/engine/engine-host';
import { PlaySession, type SessionCheckpoint } from '../src/session/play-session';
import { KeptRecord } from '../src/session/kept-record';
import { Traces } from '../src/cli/traces';
import { Digest } from '../src/session/digest';
import { PlayerView } from '../src/presentation/player-view';
import { Undertakings } from '../src/presentation/undertakings';
import type { Frame } from '../src/creation/protocol';

// Save, restore and replay across the reference loop (BRIEF §5C, "save/restore consistency and deterministic replay";
// the critical path's sixth gate). The reference life on s0 (TwoExpeditions: a warrior who buys light, takes the first
// job off the tally-board, goes up through the woods and down under the stones, fights what the job names, comes out
// and is met at the board) is saved before its first act, after it, in the deep, come out, and back at the board. Each
// save is opened again as the page opens a save file (EngineHost's resume) and played on by the steps the life went on
// to take; it is then the life never put down, by everything a save could lose: the world (its digest, step by step),
// the modules installed, the company's identity, the semantic process phases (each module's status, the outcomes, the
// developments, the aims held), the command history (each step, with its moves in a fight), the narration as it was
// told (the history's words, and the chronicle), the keyed draws (the seed every draw is keyed by, and what came of
// each), the player's question (its rows, their order, their marks) at the save and at the end, and the next act
// offered. And the game's record (the crystal ball's: the transcript) replays from nothing to the same digests.
// A seeded headless walk, no browser.
type Saved = { name: string; at: number; text: string; question: string; place: string };
const question = (session: PlaySession): string => {
  const frame = new EngineHost(() => undefined).adopt(session.copy());
  return JSON.stringify(frame.question);
};
// Everything a save could lose, by name.
const kept = (s: PlaySession) => {
  const c = s.campaign, state = c.state;
  return {
    digest: Digest.of(c), installed: c.installed, company: c.fighters.map(f => [f.id, f.name]),
    drawn: JSON.stringify(s.transcript.drawn), seed: state.seed,
    phases: JSON.stringify([state.modules, state.outcomes, state.developments]),
    aims: Undertakings.held(c).map(o => o.id),
    history: s.transcript.steps.map(x => [x.command, x.combat?.length ?? 0, x.digest]),
    told: JSON.stringify(c.history.map(e => [e.action, e.result, e.response, e.voiced, e.perceptions])),
    chronicle: JSON.stringify(PlayerView.chronicle(c)),
    offered: PlayerView.choices(c).map(x => x.choice.id),
  };
};

describe('the reference loop saved and opened again', () => {
  it('is, from every save, the life never put down; and its record replays to the same digests', async () => {
    const w = await TwoExpeditions.start(), s = w.r.session, saves: Saved[] = [];
    const save = (name: string) => {
      saves.push({ name, at: s.transcript.steps.length, text: JSON.stringify({ checkpoint: s.checkpoint() }),
        question: question(s), place: new EngineHost(() => undefined).adopt(s.copy()).screen.place.id });
    };
    // Saved as the life goes: before its first act, after it, the first time it stands in the deep.
    const command = s.command.bind(s), deep = TwoExpeditions.P('ud');
    s.command = async (...a: Parameters<PlaySession['command']>) => {
      const done = await command(...a);
      if (saves.length === 1) { save('after the first act'); }
      if (saves.length === 2 && w.at()?.startsWith(deep)) { save('in the deep'); }
      return done;
    };
    save('before the first act');
    await w.first();
    save('come out');
    await w.back('main');
    save('back at the board');
    expect(saves.map(x => x.name)).toEqual(['before the first act', 'after the first act', 'in the deep', 'come out',
      'back at the board']);
    const steps = s.transcript.steps, end = kept(s), last = question(s);
    // Each save further on than the last, and a fight fought on the way (its moves among the steps).
    expect(saves.map(x => x.at).every((n, i) => i === 0 || n > saves[i - 1]!.at)).toBe(true);
    expect(steps.some(x => x.combat?.length)).toBe(true);
    for (const at of saves) {
      const host = new EngineHost(() => undefined);
      const opened = await host.handle({ kind: 'resume', saved: at.text }) as Frame;
      const restored = (host as unknown as { session: PlaySession }).session;
      // Opened, the page is where the life stood; asked as a game taken up anew, the question it was asked then.
      expect(opened.screen.place.id, at.name).toBe(at.place);
      expect(question(restored), at.name).toBe(at.question);
      // Played on by the steps the life went on to take: the same, digest by digest (PlaySession.replay holds each).
      await restored.replay(steps.slice(at.at));
      expect(kept(restored), at.name).toEqual(end);
      expect(question(restored), at.name).toBe(last);
      expect(restored.canonical(), at.name).toBe(s.canonical());
    }
    // The record, as the crystal ball saves it, replayed from nothing.
    const record = KeptRecord.read(JSON.stringify(s.transcript)), again = await Traces.begun(record);
    await again.replay(record.steps);
    expect(kept(again)).toEqual(end);
    // Saved and opened as a checkpoint whole (not through the page), the same.
    const whole = PlaySession.resume(JSON.parse(JSON.stringify(s.checkpoint())) as SessionCheckpoint);
    expect(kept(whole)).toEqual(end);
  }, 600000);
});
