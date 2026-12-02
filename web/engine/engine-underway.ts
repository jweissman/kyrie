import type { Frame } from '../../src/creation/protocol';
import type { EngineAside } from './engine-aside';

// A command sent while another is under way (OR-6403: the owner's soft-lock, every press after the robbers' stand
// refused as "That can't be done just now", with no way on): not done, and not refused. It is answered by the
// question asked now: the fight's where a turn waits on the player; else, once the command under way is done or comes
// to a fight's turn, the frame last told (the fight's question, or what the command came to).
export class EngineUnderway {
  private waiting: (() => void)[] = [];
  // A fight's turn come to, its question told: whatever waited on the command under way is answered by it.
  turned(): void { for (const wake of this.waiting.splice(0)) { wake(); } }
  // asked: the fight's question, where a turn waits on the player now.
  async answer(working: Promise<unknown>, aside: EngineAside, asked?: Frame | false): Promise<Frame> {
    if (asked) { return asked; }
    await Promise.race([working, new Promise<void>(r => { this.waiting.push(r); })]);
    const frame = aside.last;
    if (!frame) { throw new Error('A command is already in progress'); }
    return frame;
  }
}
