import type { ReaderApp } from './reader-app';
import { Typography } from '../../src/presentation/typography';
import { PageFrame } from './page-frame';
import { Sheet } from './sheet';

// The backstage as one page while the journal is not earned (compactification, the owner, 26 November: "there should
// basically be just one backstage page at this point; your company, with high-level achievements and current goals";
// OR-1244): under the company, what it means to do (the aim followed first, the rest by their words, each to follow)
// and what it has done that the game remembers (its deeds); then the book's own rows, a save and Options. The notes in
// full and the story so far are the journal's, a scholar's or a scribe's (Surfaces).
export class CompanyGoals {
  static View({ app }: { app: ReaderApp }) {
    const frame = app.state.frame!, screen = frame.screen, deeds = screen.deeds ?? [];
    const matters = frame.question?.books?.notes.groups.find(g => g.kind === 'matter')?.notes ?? [];
    // Every matter's own rows (following it by its name, its place on the map), never its way back: the engine offers
    // a Follow row for each aim held, and only the first's had been drawn, so no other could be followed from here
    // (OR-7985: "Following Earn your living (not now)" alone, three more aims held).
    const rows = matters.flatMap(m => m.rows.filter(r => r.act.kind !== 'back'));
    return (
      <section className="company-goals" data-region="goals" aria-label="Goals and deeds">
        <section className="notes-aims"><h3>What you mean to do</h3>
          {matters.length ? <ul className="aims">{matters.map((n, i) => <li key={n.id}
            className={`aim-card${i === 0 ? ' followed' : ''}`}>{Typography.curl(n.facts[0]?.text ?? n.title)}</li>)}</ul>
            : <p className="none">{screen.done.length ? 'Nothing more is asked of you.' : 'Nothing is asked of you yet.'}</p>}
        </section>
        {deeds.length > 0 && <section className="deeds" data-region="deeds"><h3>Deeds</h3>
          <ul>{deeds.map(d => <li key={d.id}><b>{d.title}</b> {Typography.curl(d.text)}</li>)}</ul></section>}
        <ol {...PageFrame.slot('menu')} className="led keep" aria-label="What can be done">
          {rows.map(r => <li key={r.id}><Sheet.NoteRow app={app} row={r} back={() => undefined} /></li>)}
          <Sheet.Kept app={app} />
        </ol>
      </section>
    );
  }
}
