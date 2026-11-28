// The stages of a long act, as the engine says them for every client to draw apart from the act's own choices (the
// owner's play, 28 November, evening: "show a rail of stages/phases for complex actions like character creation (and
// maybe combat targeting) … phases need to be distinct from actions you're taking within those phases"): each by its
// id and its name, whether it is done, the one the act stands at, or yet to come, and whether it may be gone back to.
// Creation's are the first (CreationStages); a fight's targeting may say its own the same way.
export type StageState = 'done' | 'here' | 'ahead';
export interface Stage { id: string; label: string; state: StageState; reach?: true }
export class Stages {
  static all(this: void): boolean { return true; }
  // Stages in order, the act standing at one of them: those before it done (and reached back to where `reach` allows),
  // the rest ahead.
  static of(order: { id: string; label: string }[], at: string, reach: (id: string) => boolean = Stages.all): Stage[] {
    const here = Math.max(0, order.findIndex(s => s.id === at));
    return order.map((s, i) => {
      const state: StageState = i < here ? 'done' : i === here ? 'here' : 'ahead';
      return { ...s, state, ...state === 'done' && reach(s.id) ? { reach: true as const } : {} };
    });
  }
  // The rail moved on to the stage a client shows ahead of the engine's answer (a press shown at once: the page goes on
  // before the engine says it has): each stage as Stages.of says it, a stage reached back to only where the engine's
  // rail allowed one (none is allowed the last).
  static moved(stages: Stage[], at: string): Stage[] {
    const last = stages.at(-1)?.id;
    return Stages.of(stages.map(({ id, label }) => ({ id, label })), at, id => id !== last);
  }
}
