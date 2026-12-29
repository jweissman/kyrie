import { Fragment, useState, useSyncExternalStore, type CSSProperties, type HTMLAttributes } from 'react';
import type { ReaderApp } from './reader-app';
import type { HeroBar, HeroFact, HeroShown } from '../../src/presentation/hero-shown';
import { HeroPage as Asked } from '../../src/frame/hero-page';
import { Typography } from '../../src/presentation/typography';
import { HeroLooked } from './hero-looked';
import { PageFrame, type PageParts } from './page-frame';
import { Standing } from './standing';
import { Act } from './stage/act';
import { ChoiceRow } from './stage/choice-row';

// Someone of the company shown, and nothing changed (DR-377; the owner, 28 December: "reuse the basic composition from
// conversation … big left-3/4 portrait of the hero, then almost all details on the right, but again -- stripped down,
// just the core"): their likeness in the sitter's column, and beside it who they are, with the six attributes as a
// small prismatic histogram at the right of their name (DR-389; the owner, the same day, of the page as it was first
// drawn: it "overemphasizes the histogram; that should be smaller and maybe put alongside the header"), what made them
// and the three figures of a fight, over the engine's rows (HeroPage). One composition in two places: setting out, the
// making's last page (ComposedGo), and Your character, in play.
// What is looked at (the hand on it, a touch, a reader's focus) is said whole in the one line kept for it (HeroLooked),
// so that nothing floats over the page and nothing moves; it is read, never pressed.
export class HeroPage {
  static readonly looked = new HeroLooked();
  static View({ app }: { app: ReaderApp }) {
    const asked = Asked.of(app.state.frame!.screen, app.state.member), draw = Act.draw(app);
    if (!asked) { return null; }
    return <PageFrame.View {...HeroPage.parts(asked.hero)} kind="hero" className="hero-page" body="hero-col"
      attrs={{ 'data-member': asked.member }}
      menu={<ol className="led hero-menu" aria-label="What can be done from here">{asked.rows.map(r => <li key={r.id}>
        <ChoiceRow.Act choice={r} draw={draw} plain="neutral" label={r.label} aside={r.note} /></li>)}</ol>} />;
  }
  // The page's likeness, head and telling, for whichever page shows them. over: what stands above the name.
  static parts(hero: HeroShown): Pick<PageParts, 'background' | 'header' | 'narrative'> {
    return { background: <HeroPage.Sitter hero={hero} />, header: <HeroPage.Head hero={hero} />,
      narrative: <HeroPage.Told hero={hero} /> };
  }
  // The sitter's column as a conversation has it (talk.css): one of the owner's sitters by the figure alone, as tall as
  // the page, on the page's own ground (OR-13511); any other painting held by the face. None fits them: no column.
  static Sitter({ hero: { likeness: l } }: { hero: HeroShown }) {
    const [failed, fail] = useState<string>();
    if (!l || failed === l.src) { return null; }
    return <div className={`sitter${l.paint ? ' in-place' : ''}`}><img src={l.src} alt="" decoding="async"
      onError={() => fail(l.src)}
      {...l.paint ? Standing.by(l.paint) : { style: { objectPosition: `${l.across}% ${l.down}%` } }} />
      {l.credit && <p className="credit">{l.credit}</p>}</div>;
  }
  static Head({ hero }: { hero: HeroShown }) {
    return <header className="hero-head">
      <div><p className="hero-line">{Typography.curl(hero.line)}</p>
        <h1 className="hero-name">{Typography.curl(hero.name)}</h1></div>
      <ul className="hero-bars" aria-label="Attributes">{hero.bars.map(b => <HeroPage.Bar key={b.id} bar={b} />)}</ul>
    </header>;
  }
  // A part that has words of its own, looked at by a hand, a touch or a reader's focus.
  static at({ id, said }: { id: string; said?: string }): HTMLAttributes<HTMLElement> {
    const { looked } = HeroPage, on = looked.look.bind(looked, id), off = looked.look.bind(looked, undefined);
    return said ? { tabIndex: 0, 'aria-label': said, onPointerEnter: on, onPointerLeave: off, onFocus: on, onBlur: off } : {};
  }
  static Told({ hero }: { hero: HeroShown }) {
    const id = useSyncExternalStore(HeroPage.looked.subscribe, HeroPage.looked.now, HeroPage.looked.now);
    const parts = [...hero.bars, ...hero.made, ...hero.known?.spells ?? [], ...hero.figures];
    return <div className="hero-told">
      {hero.made.length > 0 && <p className="hero-made">{hero.made.map((p, i) => <Fragment key={p.id}>{i > 0 && ', '}
        <span data-fact={p.id} {...HeroPage.at(p)}>{Typography.curl(p.value)}</span></Fragment>)}</p>}
      {hero.known && <p className="hero-made hero-known">{hero.known.head}: {hero.known.spells.map((p, i) => <Fragment key={p.id}>
        {i > 0 && ', '}<span data-spell={p.id} {...HeroPage.at(p)}>{Typography.curl(p.value)}</span></Fragment>)}
        {hero.known.more && ` and ${hero.known.more}`}</p>}
      {hero.told && <p className="hero-like">{Typography.curl(hero.told)}</p>}
      <p className="hero-said" aria-hidden="true">{Typography.curl(parts.find(p => p.id === id)?.said ?? hero.rests)}</p>
      <dl className="hero-figures">{hero.figures.map(f => <HeroPage.Fact key={f.id} fact={f} />)}</dl>
    </div>;
  }
  // A bar as tall as the score, in its attribute's own light; where the score is changed now, a rule at what it was
  // born at. Its modifier and its short name under it, in ink.
  static Bar({ bar: b, passive }: { bar: HeroBar; passive?: boolean }) {
    const lights = { '--high': `${b.high * 100}%`, ...b.born === undefined ? {} : { '--born': `${b.born * 100}%` } } as CSSProperties;
    return <li data-quality={b.id} {...passive ? { 'aria-label': b.said } : HeroPage.at(b)}>
      <span className="hero-bar" aria-hidden="true" style={lights}><i />{b.born !== undefined && <u />}</span>
      <b className="hero-mod" aria-hidden="true">{b.mod}</b>
      <span className="hero-short" aria-hidden="true">{b.short}</span></li>;
  }
  static Fact({ fact: f }: { fact: HeroFact }) {
    return <div data-fact={f.id} {...HeroPage.at(f)}><dt>{f.label}</dt>
      <dd>{Typography.curl(f.value)}{f.note && <span className="hero-note">{Typography.curl(f.note)}</span>}</dd></div>;
  }
}
