import type { ReaderApp } from '../reader-app';
import type { PageParts } from '../page-frame';
import { Typography } from '../../../src/presentation/typography';
import { ComposedRow } from './composed-row';
import { SetOut } from './set-out';
import { LifeCard } from './life-card';
import { StagesRail } from '../stages-rail';

type Frame = Pick<PageParts, 'className' | 'attrs' | 'rail' | 'over' | 'backdrop'>;
// Setting out, the making's last page (the owner's play, 28 November, evening, OR-2256: "if the decision is set out or
// change something, let those be the two actions"): the name its heading, the life in a few sentences, the life made
// drawn as an instrument beside them (LifeCard), and in the menu only the two real acts: setting out, held long and
// celebrated (SetOut, OR-2228), and Change something, which asks which step to go back to, among the steps the engine
// lists, or to keep it as it is. The stages' rail over the page says the making is done. Its two acts stand where
// every step's rows do (the external review of 29 November, OR-2484: the life's sentence holds the room a step's
// sentence does); on an upright or narrow page the life made stands under them, in the column's flow, where beside
// the question there is no room (it had been drawn over the rail at 820).
// Its parts, drawn by the step's own page frame (ComposedCreation.Step), so that setting out is the same page as every
// step before it, its root the node it was (FM-01: drawn by a component of its own, the page had been made again from
// the name to setting out). changing: whether Change something is asking which step.
export class ComposedGo {
  static parts({ app, frame, changing, change, narrow }: { app: ReaderApp; frame: Frame; changing: boolean;
    change: (on: boolean) => void; narrow: boolean }): PageParts {
    const c = app.state.creation;
    const name = app.state.party[0]?.name ?? '', country = app.state.setting?.title ?? 'the country';
    const rows = changing && c ? [...c.review.map(r => <ComposedRow.View key={r.step}
      option={{ id: `change-${r.step}`, name: r.head, aside: r.name, ...r.figure ? { figure: r.figure } : {} }}
      onConsider={ComposedGo.none}
      onChoose={() => app.opening.to(r.step)} />),
      <ComposedRow.View key="keep" option={{ id: 'keep', name: c.change.keep }} onConsider={ComposedGo.none}
        onChoose={() => change(false)} />]
      : [<SetOut.View key="go" name={`Set out into ${country}`} made={c?.made} go={() => app.opening.begin()} />,
        <ComposedRow.View key="change" option={{ id: 'change', name: c?.change.label ?? 'Change something' }}
          onConsider={ComposedGo.none} onChoose={() => change(true)} />];
    return { kind: 'creation', ...frame, body: 'composed-step composed-go', column: 'composed-col',
      header: <>{c && <StagesRail.View stages={c.stages} at="go" label="The making's stages" go={id => app.opening.to(id as never)} />}
        <h1 className="ask">{Typography.curl(changing && c ? c.change.ask : name)}</h1>
        {c && !narrow && <LifeCard.View portrait={c.portrait} />}</>,
      narrative: <p className="life">{Typography.curl((c?.life ?? []).join(' '))}</p>,
      menu: <div className="composed-rows" role="menu" data-changing={changing || undefined}>{rows}
        {!changing && c && <p className="composed-how" role="note">{Typography.curl(c.made.how)}</p>}
        {c && narrow && <LifeCard.View portrait={c.portrait} />}</div> };
  }
  static none(this: void): void { /* considered, nothing said */ }
}
