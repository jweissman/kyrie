import { Creation } from '../../web/engine/creation';
import { CreationFlow } from '../../src/creation/creation-flow';
import type { Setting } from '../../src/creation/protocol';

// The presses creation takes (the owner's playtest, 12 December, night, OR-8378: "measure the presses creation takes,
// taps, holds, long holds"), on the reference walk: a life made by taking at each step what it would set out with
// (drawn, else its first card), as setting out at once takes it, each step taken by its own press (a tap, or a hold
// where the choice is consequential: CreationReview.press), and the life made at the end by its long hold. Held by a
// ratchet that only falls (ratchets.json: creation.presses); a proposed character to begin from is its next fall.
export interface PressCount { taps: number; holds: number; long: number; steps: string[] }

export class CreationPresses {
  static readonly names = { human: { she: ['Wenna'], he: ['Odo'], they: ['Wren'] } };
  // A country that asks every step (none unasked), with a reason for coming.
  static readonly setting: Setting = { title: 'The reference walk', generated: true, pitch: { heading: '', text: '' },
    origins: [{ id: 'debt', title: 'A debt', choice: 'You owe money' }], names: CreationPresses.names,
    party: [Creation.protagonist('human', 'presses', CreationPresses.names)] };
  static count(): PressCount {
    const flow = new CreationFlow(CreationPresses.setting, Creation.catalog()), out: PressCount = { taps: 0, holds: 0,
      long: 0, steps: [] };
    for (let at = flow.current(); at !== 'go' && out.steps.length < 40; at = flow.current()) {
      const step = flow.steps().find(s => s.id === at);
      if (!step) { break; }
      out.steps.push(step.id);
      if (step.press?.kind === 'hold') { out.holds++; } else { out.taps++; }
      // A name taken from its list, which goes on (one written stays till it is gone on from).
      flow.choose(step.id === 'name' ? 'drawn' : step.id, step.drawn ?? step.cards[0]?.id ?? '');
    }
    out.long++;
    return out;
  }
  static total(c: PressCount = CreationPresses.count()): number { return c.taps + c.holds + c.long; }
}
