import { FloorView } from './floor-view';
import type { Frame } from '../../src/creation/protocol';
import { Notebook } from '../../src/frame/notebook';
import { SheetMenu } from '../../src/frame/sheet-menu';
import { Typography } from '../../src/presentation/typography';

// The backstage as one page while the journal is not earned (compactification, the owner, 26 November: "there should
// basically be just one backstage page at this point; your company, with high-level achievements and current goals";
// OR-1244): under the company, what it means to do (the aim followed first) and what it has done that the game
// remembers (its deeds). Following another aim, and Options, are the frame's menu's (SheetMenu, OR-8545). The notes in
// full and the story so far are the journal's, a scholar's or a scribe's (Surfaces).
export class CompanyGoals {
  static View({ frame }: { frame: Frame }) {
    const screen = frame.screen, deeds = screen.deeds ?? [];
    const groups = frame.question?.books?.notes.groups ?? [], matters = groups.find(g => g.kind === 'matter')?.notes ?? [];
    const asked = groups.find(g => g.kind === 'asked')?.notes.slice(0, SheetMenu.told) ?? [];
    const floors = (screen.floors ?? []).toReversed();
    return (
      <section className="company-goals" data-region="goals" aria-label="Goals and deeds">
        <section className="notes-aims"><h3>{Notebook.titles.matter}</h3>
          {matters.length ? <ul className="aims">{matters.map((n, i) => <li key={n.id}
            className={`aim-card${i === 0 ? ' followed' : ''}`}>{Typography.curl(n.facts[0]?.text ?? n.title)}</li>)}</ul>
            : <p className="none">{screen.done.length || screen.ended?.length ? 'Nothing more is asked of you.' : 'Nothing is asked of you yet.'}</p>}
        </section>
        {asked.length > 0 && <section className="notes-aims"><h3>{Notebook.titles.asked}</h3>
          <ul className="aims">{asked.map(n => <li key={n.id} className="aim-card">{Typography.curl(n.facts[0]!.text)}</li>)}</ul>
        </section>}
        {floors.length > 0 && <section className="notes-aims" data-region="floors"><h3>{Notebook.titles.floor}</h3>
          {floors.map(f => <FloorView.View key={f.id} floor={f} />)}</section>}
        {screen.ended && <section className="notes-aims"><ul className="aims ended">{screen.ended.map(e =>
          <li key={e.id} className="aim-card">{`${e.how === 'met' ? 'Met' : 'Past doing'}: `}{Typography.curl(e.text)}</li>)}</ul></section>}
        {deeds.length > 0 && <section className="deeds" data-region="deeds"><h3>Deeds</h3>
          <ul>{deeds.map(d => <li key={d.id}><b>{d.title}</b> {Typography.curl(d.text)}</li>)}</ul></section>}
      </section>
    );
  }
}
