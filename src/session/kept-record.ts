import { KeptShape } from '../kept/kept-shape';
import type { CombatController, PlaySession, SessionCheckpoint, Transcript } from './play-session';

// A game's record (its transcript: what the crystal ball saves, what the replay tools read) and a session's checkpoint
// (a save: the record with the campaign as it stood) of another shape or version refused whole, before any of it is
// played or restored (KeptShape; doc/features/VI-platform/state-refused.feature). A record of version 2 had replayed
// as if it were 1, and a checkpoint whose steps were not a list had opened.
export class KeptRecord {
  static play(session: PlaySession, step: Transcript['steps'][number], controller: CombatController, told = false) {
    // A kept journey's leg crosses the same boundary when replayed.
    return session.command({ key: step.command, movement: 'kept', ...told ? {} : { quiet: true }, unsealed: true },
      controller);
  }
  static matched(step: Transcript['steps'][number], recorded: Transcript['steps'][number], i: number) {
    if ((recorded.combat?.length ?? 0) !== (step.combat?.length ?? 0)) {
      throw new Error(`Transcript combat for ${step.command} did not match the encounter`);
    }
    if (step.digest && recorded.digest !== step.digest) {
      throw new Error(`The replay came out otherwise than the game it replays, at step ${i + 1} (${step.command})`);
    }
  }
  static readonly versions = { record: 1, checkpoint: [1, 2] } as const;
  // A record read from its text, as a file holds it.
  static read(text: string, what = 'game record'): Transcript {
    let value: unknown;
    try { value = JSON.parse(text); } catch { throw KeptShape.refused(what, 'it is not JSON'); }
    KeptRecord.record(value, what);
    return value;
  }
  static record(value: unknown, what = 'game record'): asserts value is Transcript {
    const t = KeptShape.object(value, what, 'it is not a record at all');
    KeptShape.version(t, what, this.versions.record);
    KeptShape.kind(t.scenario, 'string', what, 'its world');
    KeptShape.kind(t.seed, 'string', what, 'its seed');
    const steps = KeptShape.list(t.steps, what, 'its steps');
    steps.forEach((s, i) => {
      const step = KeptShape.object(s, what, `its step ${i + 1} is not a step`);
      KeptShape.kind(step.command, 'string', what, `its step ${i + 1}'s command`);
      if (step.combat !== undefined) { KeptShape.list(step.combat, what, `its step ${i + 1}'s moves in a fight`); }
      if (step.digest !== undefined) { KeptShape.kind(step.digest, 'string', what, `its step ${i + 1}'s digest`); }
    });
    if (t.party !== undefined) { KeptShape.list(t.party, what, 'its company\'s members'); }
    if (t.drawn !== undefined) { KeptShape.object(t.drawn, what, 'what its world was drawn for is not said'); }
  }
  // A session's checkpoint: its own version, its record and its campaign's save, each of this build's shape.
  static checkpoint(value: unknown, what = 'saved game'): asserts value is SessionCheckpoint {
    const c = KeptShape.object(value, what, 'it is not a saved game at all');
    KeptShape.version(c, what, ...this.versions.checkpoint);
    KeptRecord.record(c.transcript, `${what}'s record`);
    KeptShape.save(c.save, `${what}'s campaign`);
    if (c.focus !== undefined) { KeptShape.object(c.focus, what, 'what the company attends to is not said'); }
    if (c.said !== undefined) { KeptShape.list(c.said, what, 'what was told of its commands'); }
  }
}
