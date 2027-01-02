import type { CreationFlow, CreationStep } from './creation-flow';

// The steps of a making while a page of it is only read (EngineCreation.state): the step asked, the next, the one
// behind, the review and the portrait each ask for them, and they had been drawn a dozen times over for one press
// (20 ms of it, where a press now takes 4). Held for the reading alone: nothing is chosen inside one.
export class CreationReading {
  private static now?: { flow: CreationFlow; steps: CreationStep[] } | undefined;
  static of(flow: CreationFlow): CreationStep[] | undefined {
    return this.now?.flow === flow ? this.now.steps : undefined;
  }
  static reading<T>(flow: CreationFlow, read: () => T): T {
    if (this.of(flow)) { return read(); }
    const was = this.now;
    this.now = { flow, steps: flow.steps() };
    try { return read(); } finally { this.now = was; }
  }
}
