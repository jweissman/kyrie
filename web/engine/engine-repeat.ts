import type { Frame, Request } from '../../src/creation/protocol';
import type { PlaySession } from '../../src/session/play-session';
import { RepeatGuard } from '../../src/session/repeat-guard';
import { Presses } from '../../src/presentation/press';
import type { Choice } from '../../src/presentation/choice-list';

// The engine's side of a repeat (OR-2226; RepeatGuard): a hand's press of the act just answered, again back to back,
// is not taken, and the frame is told again saying so; and every frame says of the act just done, where its menu
// offers it again (its question's resting scene), that it is held to be done again (Frame.repeat), which every
// client reads.
export class EngineRepeat {
  constructor(private readonly session: () => PlaySession | undefined, private readonly settled: () => Frame) {}
  // The frame told again in place of a refused press; nothing where the command is to be done.
  pressed(r: Extract<Request, { kind: 'perform' }>): Promise<Frame> | undefined {
    if (!r.hand || !this.session()?.repeats.refuses(r.command, r.again)) { return undefined; }
    const frame = this.settled();
    return Promise.resolve(frame.repeat ? { ...frame, repeat: { ...frame.repeat, refused: true } } : frame);
  }
  // The frame as it is now, in place of an offer the game has moved on from since the frame it was chosen in
  // (PlaySession.stale, OR-10374): nothing is done, though the act be still a legal one; nothing, where it is now's.
  stale(r: { at?: number }): Promise<Frame> | undefined {
    return this.session()?.stale(r.at) ? Promise.resolve(this.settled()) : undefined;
  }
  // What a frame says of the act just done: held to be done again, where it is offered again.
  hint(frame: Frame) {
    const command = this.session()?.repeats.again(c => EngineRepeat.offers(frame.question?.resting?.choices ?? [], c));
    if (command) { frame.repeat = { command, press: Presses.hold(RepeatGuard.hint) }; } else { delete frame.repeat; }
  }
  private static offers(choices: Choice[], command: string): boolean {
    return choices.some(c => c.command === command || EngineRepeat.offers(c.children ?? [], command));
  }
}
