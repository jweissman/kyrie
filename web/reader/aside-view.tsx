import { useLayoutEffect, useRef, useState, type MouseEvent, type ReactNode } from 'react';
import type { ReaderApp } from './reader-app';
import { PartyAside, type AsideAim, type AsideFact, type AsideFollower, type AsideMember, type AsideShown } from '../../src/creation/party-aside';
import type { PageRow } from '../../src/creation/opening-pages';
import type { HexDrawn } from '../../src/presentation/screen-types';
import { Typography } from '../../src/presentation/typography';
import { AsideStands } from './aside-stands';
import { BeginMenu } from './begin-menu';
import { CharacterPage } from './character-page';
import { EncyclopediaOverlay } from './encyclopedia-overlay';
import { FloorView } from './floor-view';
import { GameMark } from './game-mark';
import { PressGuard } from './press-guard';
import { HexGlance } from './hex-glance';
import { HexHeld } from './hex-held';
import { News } from './news';
import { SaidLine } from './said-line';
import { Act, type Draw } from './stage/act';
import { SceneRail } from './stage/scene-rail';
import { SkySense } from './stage/sky-sense';
import { Scrolled } from './stage/scrolled';
import { Told } from './stage/told';
import { Together } from './together';

// The party's aside, unfolded by the frame's mark (GameMark) and put away by it (DR-382; the owner, 28 December: "a
// hamburger that activates a thin aside (phone-width; on desktop you can leave it up as a separate viewport)"): the
// engine's page (PartyAside) as the painted page draws it; the Spectrum has none, but a page of rows (ZxStanding,
// DR-630). On a wide window it stands beside the scene, which
// keeps to what is left of the width, and it may be left open as play goes on; on any other it takes the whole window
// (AsideStands). It decides nothing and keeps nothing but which of the foot's rows is considered.
export class AsideView {
  // hex: the one the engine sent for it (HexHeld), laid on the frame's screen as every client's is.
  static of(app: ReaderApp, hex?: HexDrawn): AsideShown {
    const frame = app.state.phase === 'play' ? app.state.frame : undefined;
    return PartyAside.of(frame && hex ? { ...frame, screen: { ...frame.screen, hex } } : frame);
  }
  static words(this: void, s: string): string { return Typography.curl(s); }
  // The aside's own element. It stands beside the shell, which catches the links of the page (EncyclopediaOverlay), and
  // so catches those of its own.
  static framed(app: ReaderApp, { name, over }: { name: string; over: boolean }, inside: ReactNode) {
    return <aside className="aside" data-region="aside" aria-label={name} onClickCapture={e => EncyclopediaOverlay.caught(app, e)}
      onClick={PressGuard.unfocused}
      {...over ? { role: 'dialog', 'aria-modal': true } : {}}>{inside}</aside>;
  }
  // A page opened from it, by a row or by a name in the aim's words, puts it away where it covers play, so that what is
  // opened is seen. Not the row that holds the lenses, which are unfolded in it.
  static taken(app: ReaderApp, over: boolean, e: Pick<MouseEvent, 'target'>) {
    const pressed = over && (e.target as Element).closest('button, a[href]');
    if (pressed && !(e.target as Element).closest('[data-action="lenses"]')) { app.aside(); }
  }
  static View({ app }: { app: ReaderApp }) {
    const over = AsideStands.use(app) === 'over';
    const open = AsideStands.open(app), play = open && app.state.aside === 'play', laid = HexHeld.use(app, play);
    if (!open) { return null; }
    const shown = AsideView.of(app, laid?.hex), draw = Act.draw(app), [lead, ...others] = shown.members;
    const taken = AsideView.taken.bind(AsideView, app, over), together = others.length > 0;
    return AsideView.framed(app, { name: shown.name, over }, <>
      <GameMark.View app={app} within />
      <header className="aside-head">
        {shown.when && <p className="aside-when"><b>{shown.when.hour}</b>{AsideView.words(shown.when.day)}</p>}
        {shown.where && <p className="aside-where">{AsideView.words(shown.where)}</p>}
        {play && <SkySense.View instruments={app.state.frame?.leaf.instruments} />}</header>
      <AsideView.In at={AsideView.at(app)} parts={`${shown.members.length}:${shown.facts.length}:${shown.floor?.id}:${!!shown.hex}:${!!shown.aim}`}>
        {play && <div onClick={taken}><SceneRail.Menu app={app} /></div>}
        {lead && <div onClick={taken}>
          {together ? <AsideView.Party members={shown.members} draw={draw} /> : <AsideView.Lead m={lead} draw={draw} />}
          {(together ? 0 : others.length) + shown.followers.length > 0 && <ul className="aside-company">
            {!together && others.map(m => <li key={m.id}><AsideView.Other m={m} draw={draw} /></li>)}
          {shown.followers.map(f => <li key={f.id}><AsideView.Follower f={f} draw={draw} /></li>)}</ul>}
        </div>}
        {shown.facts.length > 0 && <dl className="aside-facts">{shown.facts.map(f => <AsideView.Fact key={f.id} f={f} />)}</dl>}
        {shown.floor && <FloorView.View floor={shown.floor} words={AsideView.words} />}
        {shown.aim && <div onClick={taken}><AsideView.Aim app={app} aim={shown.aim} draw={draw} /></div>}
        {shown.hex ? <div onClick={taken}><HexGlance.View app={app} hex={shown.hex} region={laid?.region}
          words={AsideView.words} /></div>
          : play && !laid && app.state.frame!.screen.region?.land
            && <HexGlance.Awaited mapped={PartyAside.awaits(app.state.frame!)} />}
        <AsideView.Foot app={app} rows={shown.foot} over={over} />
      </AsideView.In>
    </>);
  }
  // What is under the head, scrolled where it is longer than the window, and saying so (aside.css): since the hex
  // stands in it, a window 800 px high holds it all for nobody. parts: which of them stand in it.
  // at: where play stands (AsideView.at); come to another place it is read from its head again, whoever leads the company
  // first. Left scrolled where a row of it had been pressed, it stood through the day with a sliver of her own likeness
  // under the hour (returner-v3-3, photograph 012; OR-12268).
  private static In({ at: stands, parts, children }: { at: string; parts: string; children: ReactNode }) {
    const at = useRef<HTMLDivElement>(null);
    useLayoutEffect(() => { if (at.current) { at.current.scrollTop = 0; } }, [stands]);
    Scrolled.useCue(at, parts);
    return <div className="aside-in" ref={at}>{children}</div>;
  }
  private static at(app: ReaderApp): string {
    const screen = app.state.phase === 'play' ? app.state.frame?.screen : undefined;
    return screen ? `${screen.place.id}:${!!app.state.frame?.combat}` : app.state.phase;
  }
  // Someone's page opened by their likeness and their name together; in a fight only read.
  private static Opens({ m, draw, className, children }: { m: AsideMember; draw: Draw; className: string; children: ReactNode }) {
    const at = `${className}${m.down ? ' down' : ''}`;
    return m.opens ? <Act.View choice={m.opens} draw={draw} variant="glyph" className={at}
      said={`${Typography.plain(m.name)}, ${m.said}: their page`}>{children}</Act.View> : <div className={at}>{children}</div>;
  }
  // Two of them or more, together in the round's place (OR-12534, DR-610; the owner, 29 December: "the grouped portraits
  // as a party ... is what should go in the main circle there"): the one picture a fight and the fire have; each pressed for their own page; how much is left of whoever is hurt under their name; and under them all, a
  // line each, whoever is down or ails.
  static Party({ members, draw }: { members: readonly AsideMember[]; draw: Draw }) {
    const of = (id: string) => members.find(m => m.id === id)!;
    return <section className="aside-party">
      <Together.View company={members.map(m => ({ id: m.id, name: AsideView.words(m.name), line: AsideView.words(m.line),
        face: m.face, src: m.likeness?.src, hp: m.hp, maxHp: m.maxHp, down: !!m.down }))}
      pick={id => <AsideView.Opens m={of(id)} draw={draw} className="aside-who">
        {!of(id).opens && <span className="sr-only">{of(id).said}</span>}</AsideView.Opens>} />
      {members.filter(m => m.down || m.ails.length).map(m => <div key={m.id} className="aside-ill" data-member={m.id}>
        <b>{AsideView.words(m.name)}</b><AsideView.How m={m} /></div>)}
    </section>;
  }
  // One who goes alone, large and round, and hurt, what is left of their health the ring about them: what the
  // composition stands on.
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
  // Another of them, in a row: their face small, their name, and what they are under it.
  static Other({ m, draw }: { m: AsideMember; draw: Draw }) {
    return <div className="aside-other" data-member={m.id}>
      <AsideView.Opens m={m} draw={draw} className="aside-who">
        <span className="aside-round">
          <AsideView.Face m={m} /><AsideView.Ring m={m} /></span>
        <span className="aside-named"><span className="aside-name">{AsideView.words(m.name)}</span>
          <span className="aside-line">{AsideView.words(m.line)}</span></span>
      </AsideView.Opens>
      <AsideView.How m={m} />
    </div>;
  }
  // Whoever follows the company and is not one of it, after it: no ring, for the company does not keep their health,
  // and no page of their own to open, but of one of it who waits somewhere (PartyAside.waiting).
  static Follower({ f, draw }: { f: AsideFollower; draw: Draw }) {
    const who = <><span className="aside-round"><AsideView.Face m={f} /></span>
      <span className="aside-name">{AsideView.words(f.name)}</span></>;
    return <div className="aside-other" data-follower={f.id}>
      {f.opens ? <Act.View choice={f.opens} draw={draw} variant="glyph" className="aside-who"
        said={`${f.name}, ${f.said}`}>{who}</Act.View> : <div className="aside-who">{who}</div>}
      <p className="aside-how"><span>{AsideView.words(f.said)}</span></p>
    </div>;
  }
  // Their likeness, or the first letter of their name where none is painted.
  static Face({ m }: { m: Pick<AsideMember, 'name' | 'likeness'> }) {
    return m.likeness ? <CharacterPage.Likeness frame={m.likeness} className="aside-likeness" />
      : <span className="aside-likeness initial" aria-hidden="true">{m.name.charAt(0)}</span>;
  }
  // What one who is hurt has left of their hit points, as so much of a ring in the one colour of a hurt (--hp), a fine
  // ring under it for the whole: said by the ring alone, its figures for a reader (the owner, 28 December: "Why would
  // we display the party members HP _again_"). None about one who is whole (the owner, 25 December: "_don't even show_
  // the meter _unless_ they're injured", OR-11374).
  static Ring({ m }: { m: AsideMember }) {
    if (!m.hurt) { return null; }
    const left = m.maxHp ? Math.min(100, 100 * m.hp / m.maxHp) : 0;
    return <svg className="aside-ring" viewBox="0 0 100 100" role="img" aria-label={m.said} focusable="false">
      <circle cx="50" cy="50" r="49" pathLength="100" />
      {left > 0 && <circle className="left" cx="50" cy="50" r="49" pathLength="100" strokeDasharray={`${left} 100`} />}</svg>;
  }
  // How they are in words, where the ring does not say it: that they are down and why, and what ails them. Of one down it
  // is a passage, under their row and as wide as it (aside.css; OR-13045).
  static How({ m }: { m: AsideMember }) {
    if (!m.down && !m.ails.length) { return null; }
    return <p className={`aside-how${m.down ? ' whole' : ''}`}>{m.down && <b>{m.said}</b>}
      {m.ails.length > 0 && <span>{AsideView.words(m.ails.join(', '))}</span>}
      {m.down && <span className="aside-why">{AsideView.words(m.down)}</span>}</p>;
  }
  static Fact({ f }: { f: AsideFact }) {
    return <div data-fact={f.id} className={f.pressing ? 'pressing' : undefined}><dt>{f.label}</dt>
      <dd>{AsideView.words(f.value)}{f.note && <span>{AsideView.words(f.note)}</span>}</dd></div>;
  }
  // The aim, plain to read: whom and where it names links to their pages (OR-11378), and what opens the page the aims
  // are kept on its own words beside the label. By the label, whether something new is written there (News), said here
  // and never on the way in (the owner, 28 December: "Why is there a notification on the hamburger").
  static Aim({ app, aim, draw }: { app: ReaderApp; aim: AsideAim; draw: Draw }) {
    const lit = app.state.lit && app.state.lit.leaf === app.state.frame?.leaf ? ' lit' : '';
    return <section className={`aside-aim${lit}`} aria-label={aim.label}>
      <p className="aside-aim-head">
        <span className="aside-aim-of">{aim.label}{aim.opens && <News.Pip app={app} />}</span>
        {aim.opens && <Act.View choice={aim.opens} draw={draw} variant="glyph" className="aside-aim-open"
          said={`${aim.opens.label}${app.state.news?.length ? ', something new' : ''}`}>{aim.opens.label}</Act.View>}</p>
      <p className="aside-aim-text">{Typography.spans(aim.linked ?? aim.text).map((s, i) => s.link
        ? <Told.Link key={i} id={s.link} label={AsideView.words(s.text)} /> : AsideView.words(s.text))}</p>
    </section>;
  }
  // The game's own rows, small, as the title's dark draws them (BeginMenu.Row: a new life held); what the one the
  // hand or the keys last came to does is said in the line kept for it, the first of them until then: the line is never
  // empty, and nothing moves (OR-13518).
  static Foot({ app, rows, over }: { app: ReaderApp; rows: PageRow[]; over: boolean }) {
    const [lit, consider] = useState<string>(), drawn = BeginMenu.drawn(app, rows);
    const leaving = new Set(rows.filter(r => ['new', 'title'].includes(r.act.kind)).map(r => r.id));
    return <div className="aside-foot">
      <ul>{drawn.map(r => <li key={r.id}><BeginMenu.Row lit={lit === r.id} consider={consider}
        row={over && leaving.has(r.id) ? { ...r, go: () => { app.aside(); r.go(); } } : r} /></li>)}</ul>
      <SaidLine.View className="aside-said" said={(drawn.find(r => r.id === lit) ?? drawn[0])?.say ?? ''} all={drawn.map(r => r.say)}
        render={AsideView.words} />
    </div>;
  }
}
