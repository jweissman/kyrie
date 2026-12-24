import { useState, type MouseEvent, type ReactNode } from 'react';
import type { ReaderApp } from './reader-app';
import { PartyAside, type AsideFact, type AsideMember, type AsideRow, type AsideShown } from '../../src/creation/party-aside';
import { RailMarks } from '../../src/frame/rail-marks';
import type { PageRow } from '../../src/creation/opening-pages';
import { Fold } from '../../src/presentation/fold';
import { Typography } from '../../src/presentation/typography';
import { AsideStands } from './aside-stands';
import { BeginMenu } from './begin-menu';
import { CharacterPage } from './character-page';
import { GameMark } from './game-mark';
import { Guidance } from './guidance';
import { News } from './news';
import { SaidLine } from './said-line';
import { Act, type Draw } from './stage/act';
import { ChoiceRow } from './stage/choice-row';

// The party's aside, unfolded by the frame's mark (GameMark) and put away by it (DR-382; the owner, 28 December: "a
// hamburger that activates a thin aside (phone-width; on desktop you can leave it up as a separate viewport)"): the
// engine's page (PartyAside) drawn in both of the page's dresses. On a wide window it stands beside the scene, which
// keeps to what is left of the width, and it may be left open as play goes on; on any other it takes the whole window
// (AsideStands). It decides nothing and keeps nothing but which of the foot's rows is considered.
export class AsideView {
  static of(app: ReaderApp): AsideShown {
    const s = app.state;
    return PartyAside.of(s.phase === 'play' ? s.frame : undefined, s.exploring ?? (s.talking ? 'talk' : undefined));
  }
  // Words as the page's dress draws them: the Spectrum's face has no curled quote.
  static words(this: void, s: string): string {
    const zx = typeof document !== 'undefined' && document.documentElement.dataset.render === 'spectrum';
    return zx ? Typography.plain(s).replace(/[\u2018\u2019]/g, '\'') : Typography.curl(s);
  }
  static View({ app }: { app: ReaderApp }) {
    const over = AsideStands.use(app) === 'over';
    if (!AsideStands.open(app)) { return null; }
    const shown = AsideView.of(app), draw = Act.draw(app), [lead, ...others] = shown.members;
    // A row of play's taken where the aside covers play puts it away, so that what it opens is seen.
    const taken = (e: MouseEvent) => { if (over && (e.target as Element).closest('button')) { app.aside(); } };
    return <aside className="aside" data-region="aside" aria-label={shown.name}
      {...over ? { role: 'dialog', 'aria-modal': true } : {}}>
      <GameMark.View app={app} within />
      <header className="aside-head">
        {shown.when && <p className="aside-when"><b>{shown.when.hour}</b>{AsideView.words(shown.when.day)}</p>}</header>
      <div className="aside-in">
        {lead && <div onClick={taken}>
          <AsideView.Lead m={lead} draw={draw} />
          {others.length > 0 && <ul className="aside-company">{others.map(m => <li key={m.id}>
            <AsideView.Other m={m} draw={draw} /></li>)}</ul>}
        </div>}
        {shown.facts.length > 0 && <dl className="aside-facts">{shown.facts.map(f => <AsideView.Fact key={f.id} f={f} />)}</dl>}
        {shown.aim && <div className="aside-aim"><p>{shown.aim.label}</p><p>{AsideView.words(shown.aim.text)}</p></div>}
        {shown.rows.length > 0 && <ol className="aside-rows" onClick={taken}>{shown.rows.map(r => <li key={r.choice.id}>
          <AsideView.Row app={app} row={r} draw={draw} /></li>)}</ol>}
        <AsideView.Foot app={app} rows={shown.foot} over={over} />
      </div>
    </aside>;
  }
  // Someone's page opened by their likeness and their name together; in a fight only read.
  private static Opens({ m, draw, className, children }: { m: AsideMember; draw: Draw; className: string; children: ReactNode }) {
    const at = `${className}${m.down ? ' down' : ''}`;
    return m.opens ? <Act.View choice={m.opens} draw={draw} variant="glyph" className={at}
      said={`${Typography.plain(m.name)}, ${m.said}: their page`}>{children}</Act.View> : <div className={at}>{children}</div>;
  }
  // The first of them, large and round, their health the ring about them: what the composition stands on.
  static Lead({ m, draw }: { m: AsideMember; draw: Draw }) {
    return <section className="aside-lead" data-member={m.id}>
      <AsideView.Opens m={m} draw={draw} className="aside-who">
        <span className="aside-round">
          <AsideView.Face m={m} /><AsideView.Ring m={m} /></span>
        <span className="aside-name">{AsideView.words(m.name)}</span>
        <span className="aside-line">{AsideView.words(m.line)}</span>
      </AsideView.Opens>
      <AsideView.How m={m} />
    </section>;
  }
  static Other({ m, draw }: { m: AsideMember; draw: Draw }) {
    return <div className="aside-other" data-member={m.id}>
      <AsideView.Opens m={m} draw={draw} className="aside-who">
        <span className="aside-round">
          <AsideView.Face m={m} /><AsideView.Ring m={m} /></span>
        <span className="aside-name">{AsideView.words(m.name)}</span>
      </AsideView.Opens>
      <AsideView.How m={m} />
    </div>;
  }
  // Their likeness, or the first letter of their name where none is painted.
  static Face({ m }: { m: AsideMember }) {
    return m.likeness ? <CharacterPage.Likeness frame={m.likeness} className="aside-likeness" />
      : <span className="aside-likeness initial" aria-hidden="true">{m.name.charAt(0)}</span>;
  }
  // What they have left of their hit points, as so much of a ring in ink; a fine ring under it for the whole.
  static Ring({ m }: { m: AsideMember }) {
    const left = m.maxHp ? Math.min(100, 100 * m.hp / m.maxHp) : 0;
    return <svg className="aside-ring" viewBox="0 0 100 100" aria-hidden="true" focusable="false">
      <circle cx="50" cy="50" r="49" pathLength="100" />
      {left > 0 && <circle className="left" cx="50" cy="50" r="49" pathLength="100" strokeDasharray={`${left} 100`} />}</svg>;
  }
  // How they are in words: their health, or that they are down and why, and what ails them.
  static How({ m }: { m: AsideMember }) {
    return <p className="aside-how"><b>{m.said}</b>
      {m.ails.length > 0 && <span>{AsideView.words(m.ails.join(', '))}</span>}
      {m.down && <span className="aside-why">{AsideView.words(m.down)}</span>}</p>;
  }
  static Fact({ f }: { f: AsideFact }) {
    return <div data-fact={f.id} className={f.pressing ? 'pressing' : undefined}><dt>{f.label}</dt>
      <dd>{AsideView.words(f.value)}{f.note && <span>{AsideView.words(f.note)}</span>}</dd></div>;
  }
  static Row({ app, row, draw }: { app: ReaderApp; row: AsideRow; draw: Draw }) {
    return <ChoiceRow.Act choice={row.choice} draw={draw} className={row.on ? 'pressed' : undefined} label={row.choice.label}
      {...ChoiceRow.mark(Fold.mark(row.leaves, Guidance.shown(app)))}
      {...row.book ? { extra: <News.Pip app={app} /> } : {}} />;
  }
  // The game's own rows, small, as the title's dark draws them (BeginMenu.Row: a new life held); what the one under the
  // hand does is said in the line kept for it, so that nothing moves.
  static Foot({ app, rows, over }: { app: ReaderApp; rows: PageRow[]; over: boolean }) {
    const [lit, consider] = useState<string>(), drawn = BeginMenu.drawn(app, rows);
    const leaving = new Set(rows.filter(r => ['new', 'quit', 'title'].includes(r.act.kind)).map(r => r.id));
    return <div className="aside-foot" onMouseLeave={() => consider(undefined)}>
      <ul>{drawn.map(r => <li key={r.id}><BeginMenu.Row lit={lit === r.id} consider={consider}
        row={over && leaving.has(r.id) ? { ...r, go: () => { app.aside(); r.go(); } } : r} /></li>)}</ul>
      <SaidLine.View className="aside-said" said={drawn.find(r => r.id === lit)?.say ?? ''} all={drawn.map(r => r.say)}
        render={AsideView.words} />
    </div>;
  }
  // Whether the mark that unfolds it has something to say of what is in it: news unread in the book, or an opportunity
  // among what is Yourself's. A plain pip, no hue (DR-031): the colour is the row's.
  static holds(app: ReaderApp): boolean {
    const s = app.state, frame = s.phase === 'play' && !s.frame?.combat ? s.frame : undefined;
    return !!s.news?.length
      || RailMarks.asided(frame).some(m => !!Fold.mark(m.leaves ?? [], Guidance.shown(app))?.tone);
  }
}
