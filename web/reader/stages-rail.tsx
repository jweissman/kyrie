import { Pressable } from './pressable';
import { Stages, type Stage } from '../../src/presentation/stages';
import { Typography } from '../../src/presentation/typography';
import { Figures } from './creation/figures';

// The stages of a long act as the engine says them (Stages: creation's phases and setting out, OR-2256, OR-2480; a
// fight's targeting may say its own), a rail apart from the menu (the owner's play, 28 November, evening: "phases need
// to be distinct from actions you're taking within those phases"): for each, a dot for each of its steps (never the
// place-mark's horizontal dash, a physical place's alone: OR-2515), filled where done, largest where the act stands,
// a ring ahead, so that how far remains is read in the ticks
// alone where the names are not said; a stage done that may be gone back to is a press on its mark. Its names are said
// beside the marks where there is room, and the one it stands at always; the small figure the engine gives a stage (the
// calling taken) stands beside its name, whether the name is said or not. It decides nothing: going back is the
// engine's.
export class StagesRail {
  // at: the step the page shows, which may be a press ahead of the engine's answer (Stages.moved).
  static View({ stages: said, at, label, go }: { stages: Stage[]; at?: string; label: string; go: (id: string) => void }) {
    if (!said.length) { return null; }
    const stages = at && Stages.here(said) !== at ? Stages.moved(said, at) : said;
    return <nav className="stages-rail" aria-label={label} data-region="stages">
      <ol>{stages.map(s => <li key={s.id} data-stage={s.state} data-phase={s.id}
        {...s.state === 'here' ? { 'aria-current': 'step' } : {}}>
        {s.reach ? <Pressable.Own data-control="stage" data-stage-id={s.to ?? s.id} onClick={() => go(s.to ?? s.id)}
          aria-label={`Back to ${s.label}`}><StagesRail.Mark stage={s} /></Pressable.Own>
          : <span className="stage-mark"><StagesRail.Mark stage={s} /></span>}</li>)}</ol>
    </nav>;
  }
  // A stage's ticks, one for each step (one for a stage of none), and its name with its figure.
  static Mark({ stage }: { stage: Stage }) {
    return <>
      <b className="stage-ticks" aria-hidden="true">{(stage.steps ?? [stage]).map(t => <i key={t.id} data-step={t.state} />)}</b>
      <span className="stage-name">{stage.figure && <Figures.View figure={stage.figure} size="tiny"
        className="stage-figure" apart="stage" />}<span>{Typography.curl(stage.label)}</span></span>
    </>;
  }
}
