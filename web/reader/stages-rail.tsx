import { Stages, type Stage } from '../../src/presentation/stages';
import { Typography } from '../../src/presentation/typography';

// The stages of a long act as the engine says them (Stages: creation's steps and setting out, OR-2256; a fight's
// targeting may say its own), a rail apart from the menu (the owner's play, 28 November, evening: "phases need to be
// distinct from actions you're taking within those phases"): a short mark for each, lit where done, brightest where the
// act stands, faint ahead; a stage done that may be gone back to is a press on its mark. Its names are said beside the
// marks where there is room, and the one it stands at always. It decides nothing: going back is the engine's.
export class StagesRail {
  // at: the stage the page shows, which may be a press ahead of the engine's answer (Stages.moved).
  static View({ stages: said, at, label, go }: { stages: Stage[]; at?: string; label: string; go: (id: string) => void }) {
    if (!said.length) { return null; }
    const stages = at && said.find(s => s.state === 'here')?.id !== at ? Stages.moved(said, at) : said;
    return <nav className="stages-rail" aria-label={label} data-region="stages">
      <ol>{stages.map(s => <li key={s.id} data-stage={s.state} {...s.state === 'here' ? { 'aria-current': 'step' } : {}}>
        {s.reach ? <button type="button" data-control="stage" data-stage-id={s.id} onClick={() => go(s.id)}
          aria-label={`Back to ${s.label}`}><i aria-hidden="true" /><span>{Typography.curl(s.label)}</span></button>
          : <span className="stage-mark"><i aria-hidden="true" /><span>{Typography.curl(s.label)}</span></span>}</li>)}</ol>
    </nav>;
  }
}
