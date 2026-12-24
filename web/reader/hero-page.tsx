import { Fragment, useState, type CSSProperties } from 'react';
import type { ReaderApp } from './reader-app';
import type { HeroBar, HeroFact, HeroShown } from '../../src/presentation/hero-shown';
import { HeroPage as Asked } from '../../src/frame/hero-page';
import { Typography } from '../../src/presentation/typography';
import { PageFrame, type PageParts } from './page-frame';
import { Act } from './stage/act';
import { ChoiceRow } from './stage/choice-row';

// Someone of the company shown, and nothing changed (DR-377; the owner, 28 December: "reuse the basic composition from
// conversation … big left-3/4 portrait of the hero, then almost all details on the right, but again -- stripped down,
// just the core"): their likeness in the sitter's column, and beside it who they are, the six attributes as a prismatic
// histogram, the three figures of a fight and what made them, over the engine's rows (HeroPage). One composition in
// two places: setting out, the making's last page (ComposedGo), and Your character, in play.
// What is looked at (the hand on it, a touch, a reader's focus) is said whole in the one line kept for it under the
// histogram, so that nothing floats over the page and nothing moves; it is read, never pressed.
export class HeroPage {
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
  // The sitter's column as a conversation has it (talk.css), the painting held by the face. None fits them: no column.
  static Sitter({ hero: { likeness: l } }: { hero: HeroShown }) {
    const [failed, fail] = useState<string>();
    if (!l || failed === l.src) { return null; }
    return <div className="sitter"><img src={l.src} alt="" decoding="async" onError={() => fail(l.src)}
      style={{ objectPosition: `${l.across}% ${l.down}%` }} />
      {l.credit && <p className="credit">{l.credit}</p>}</div>;
  }
  static Head({ hero }: { hero: HeroShown }) {
    return <header className="hero-head">
      <p className="hero-line">{Typography.curl(hero.line)}</p>
      <h1 className="hero-name">{Typography.curl(hero.name)}</h1>
    </header>;
  }
  static Told({ hero }: { hero: HeroShown }) {
    const [looked, look] = useState<string>();
    const at = (said?: string) => said ? { tabIndex: 0, 'aria-label': said, onPointerEnter: () => look(said),
      onPointerLeave: () => look(undefined), onFocus: () => look(said), onBlur: () => look(undefined) } : {};
    return <div className="hero-told">
      {hero.made.length > 0 && <p className="hero-made">{hero.made.map((p, i) => <Fragment key={p.id}>{i > 0 && ', '}
        <span data-fact={p.id} {...at(p.said)}>{Typography.curl(p.value)}</span></Fragment>)}</p>}
      {hero.known && <p className="hero-made hero-known">{hero.known.head}: {hero.known.spells.map((p, i) => <Fragment key={p.id}>
        {i > 0 && ', '}<span data-spell={p.id} {...at(p.said)}>{Typography.curl(p.value)}</span></Fragment>)}
        {hero.known.more && ` and ${hero.known.more}`}</p>}
      {hero.told && <p className="hero-like">{Typography.curl(hero.told)}</p>}
      <ul className="hero-bars" aria-label="Attributes">{hero.bars.map(b => <HeroPage.Bar key={b.id} bar={b} at={at} />)}</ul>
      <p className="hero-said" aria-hidden="true">{Typography.curl(looked ?? hero.rests)}</p>
      <dl className="hero-figures">{hero.figures.map(f => <HeroPage.Fact key={f.id} fact={f} at={at} />)}</dl>
    </div>;
  }
  // A bar as tall as the score, in its attribute's own light; where the score is changed now, a rule at what it was
  // born at. Its modifier and its short name under it, in ink.
  static Bar({ bar: b, at }: { bar: HeroBar; at: (said?: string) => object }) {
    const lights = { '--high': `${b.high * 100}%`, ...b.born === undefined ? {} : { '--born': `${b.born * 100}%` } } as CSSProperties;
    return <li data-quality={b.id} {...at(b.said)}>
      <span className="hero-bar" aria-hidden="true" style={lights}><i />{b.born !== undefined && <u />}</span>
      <b className="hero-mod" aria-hidden="true">{b.mod}</b>
      <span className="hero-short" aria-hidden="true">{b.short}</span></li>;
  }
  static Fact({ fact: f, at }: { fact: HeroFact; at: (said?: string) => object }) {
    return <div data-fact={f.id} {...at(f.said)}><dt>{f.label}</dt>
      <dd>{Typography.curl(f.value)}{f.note && <span className="hero-note">{Typography.curl(f.note)}</span>}</dd></div>;
  }
}
