import type { Figure } from '../creation/protocol';

// The stages of a long act, as the engine says them for every client to draw apart from the act's own choices (the
// owner's play, 28 November, evening: "show a rail of stages/phases for complex actions like character creation (and
// maybe combat targeting) … phases need to be distinct from actions you're taking within those phases"): each by its
// id and its name, whether it is done, the one the act stands at, or yet to come, and whether it may be gone back to.
// Creation's are the first (CreationStages); a fight's targeting may say its own the same way.
// A stage may be a phase of a few steps (the owner, 29 November: "let's make sure we do work out phases so we can show
// steps of creation"): steps, each a stage of its own, the phase done once all are, here while one is; to: the step a
// press on it goes back to (its first). figure: a small figure standing for what was taken there (a calling's).
export type StageState = 'done' | 'here' | 'ahead';
export interface Stage {
  id: string; label: string; state: StageState; reach?: true; to?: string; steps?: Stage[]; figure?: Figure;
}
export interface Phase { id: string; label: string; steps: { id: string; label: string }[]; figure?: Figure }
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
  // Phases of steps in order, the act standing at one step: each step as Stages.of says it, and each phase done where
  // all its steps are, here where one is, else ahead; a phase whose first step is done is gone back to at that step.
  static phased(phases: Phase[], at: string, reach: (id: string) => boolean = Stages.all): Stage[] {
    const steps = Stages.of(phases.flatMap(p => p.steps), at, reach);
    let from = 0;
    return phases.map(({ id, label, steps: own, figure }) => {
      const mine = steps.slice(from, from += own.length), first = mine[0];
      const state: StageState = mine.every(s => s.state === 'done') ? 'done'
        : mine.some(s => s.state === 'here') ? 'here' : 'ahead';
      return { id, label, state, steps: mine, ...first?.reach ? { reach: true as const, to: first.id } : {},
        ...figure ? { figure } : {} };
    });
  }
  // The step the act stands at: a phase's step, or the stage itself where it has none.
  static here(stages: Stage[]): string | undefined {
    return stages.flatMap(s => s.steps ?? [s]).find(s => s.state === 'here')?.id;
  }
  // The rail moved on to the stage a client shows ahead of the engine's answer (a press shown at once: the page goes on
  // before the engine says it has): each stage as Stages.of (or Stages.phased) says it, a stage reached back to only
  // where the engine's rail allowed one (none is allowed the last).
  static moved(stages: Stage[], at: string): Stage[] {
    const reach = Stages.notLast.bind(undefined, stages.flatMap(s => s.steps ?? [s]).at(-1)?.id);
    if (!stages.some(s => s.steps)) { return Stages.of(stages.map(({ id, label }) => ({ id, label })), at, reach); }
    return Stages.phased(stages.map(({ id, label, steps, figure }) => ({ id, label,
      steps: (steps ?? [{ id, label }]).map(s => ({ id: s.id, label: s.label })), ...figure ? { figure } : {} })),
    at, reach);
  }
  private static notLast(this: void, last: string | undefined, id: string): boolean { return id !== last; }
}
