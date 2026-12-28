import type { ReaderApp } from '../reader-app';
import type { PageParts } from '../page-frame';
import { Typography } from '../../../src/presentation/typography';
import { ComposedRow } from './composed-row';
import { SetOut } from './set-out';
import { StagesRail } from '../stages-rail';
import { HeroPage } from '../hero-page';
import { Heroes, type HeroShown } from '../../../src/presentation/hero-shown';
import type { CreationState } from '../../engine/engine-creation';

type Frame = Pick<PageParts, 'className' | 'attrs' | 'rail' | 'over' | 'backdrop' | 'sparks'>;
// Setting out, the making's last page (the owner's play, 28 November, evening, OR-2256: "if the decision is set out or
// change something, let those be the two actions"): the life made, shown whole as its own page will show it in play
// (HeroPage, DR-377: "a clean way to preview the character during creation"), its likeness beside its name, its
// attributes and what it holds; and in the menu only the two real acts: setting out, held long and celebrated (SetOut,
// OR-2228), and Change something, which asks which step to go back to, among the steps the engine lists, or to keep it
// as it is. Between them a caster has one that opens the choice of its first spells (CreationSpells, DR-383), and
// every life one that gives it another of the faces it could have (CreationPortrait.another, DR-487). The
// stages' rail over its name says the making is done.
// Its parts, drawn by the step's own page frame (ComposedCreation.Step), so that setting out is the same page as every
// step before it, its root the node it was (FM-01: drawn by a component of its own, the page had been made again from
// the name to setting out). changing: whether Change something is asking which step.
export class ComposedGo {
  static parts({ app, frame, changing, change }: { app: ReaderApp; frame: Frame; changing: boolean;
    change: (on: boolean) => void }): PageParts {
    const c = app.state.creation, country = app.state.setting?.title ?? 'the country';
    const hero = ComposedGo.shown(c, app.state.party[0]?.name ?? '');
    const rows = changing && c ? [...c.review.map(r => <ComposedRow.View key={r.step}
      option={{ id: `change-${r.step}`, name: r.head, aside: r.name, ...r.figure ? { figure: r.figure } : {} }}
      onConsider={ComposedGo.none}
      onChoose={() => app.opening.to(r.step)} />),
      <ComposedRow.View key="keep" option={{ id: 'keep', name: c.change.keep }} onConsider={ComposedGo.none}
        onChoose={() => change(false)} />]
      : [<SetOut.View key="go" name={`Set out into ${country}`} made={c?.made} go={() => app.opening.begin()} />,
        ...c?.learn ? [<ComposedRow.View key="learn" option={{ id: 'learn', name: c.learn.label }}
          onConsider={ComposedGo.none} onChoose={() => app.opening.to('learn')} />] : [],
        ...c?.another ? [<ComposedRow.View key="another" option={{ id: 'another', name: c.another.label }}
          onConsider={ComposedGo.none} onChoose={app.opening.faced} />] : [],
        <ComposedRow.View key="change" option={{ id: 'change', name: c?.change.label ?? 'Change something' }}
          onConsider={ComposedGo.none} onChoose={() => change(true)} />];
    const { className, attrs, rail, backdrop, sparks } = frame, shown = HeroPage.parts(hero);
    return { kind: 'creation', className: `${className ?? ''} hero-page`, ...attrs ? { attrs } : {}, rail,
      ...backdrop ? { backdrop } : {}, ...sparks ? { sparks } : {}, body: 'hero-col composed-go',
      background: shown.background,
      header: <>{c && <StagesRail.View stages={c.stages} at="go" label="The making's stages" go={id => app.opening.to(id as never)} />}
        {shown.header}</>,
      narrative: changing && c ? <p className="ask">{Typography.curl(c.change.ask)}</p> : shown.narrative,
      menu: <div className="composed-rows" role="menu" data-changing={changing || undefined}>{rows}
        {!changing && c && <p className="composed-how" role="note">{Typography.curl(c.made.how)}</p>}</div> };
  }
  // The engine's telling where it is of this name; until its answer comes, the name and the likeness alone. A life that
  // comes home is told by its family's name (OR-12907), so what is asked is the name the making had for it.
  static shown(c: CreationState | undefined, name: string): HeroShown {
    return c?.hero && (!name || c.named === name) ? c.hero : Heroes.begun(name, c?.portrait.face);
  }
  static none(this: void): void { /* considered, nothing said */ }
}
