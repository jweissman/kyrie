import { useState, type CSSProperties } from 'react';
import type { ReaderApp } from './reader-app';
import type { Choice } from '../../src/presentation/choice-list';
import type { HeroBar, HeroFact, HeroPart, HeroShown } from '../../src/presentation/hero-shown';
import { HeroPage as Asked } from '../../src/frame/hero-page';
import { Hurt } from '../../src/presentation/hurt';
import { Typography } from '../../src/presentation/typography';
import { PageFrame, type PageParts } from './page-frame';
import { HealthMeter } from './health-meter';
import { Standing } from './standing';
import { Together } from './together';
import { Act } from './stage/act';
import { ChoiceRow } from './stage/choice-row';

// Someone of the company shown, and nothing changed (DR-377; the owner, 28 December: "reuse the basic composition from
// conversation … big left-3/4 portrait of the hero, then almost all details on the right, but again -- stripped down,
// just the core"): their likeness in the sitter's column, and beside it who they are, with the six attributes as a
// small prismatic histogram at the right of their name (DR-389; the owner, the same day, of the page as it was first
// drawn: it "overemphasizes the histogram; that should be smaller and maybe put alongside the header"), what made them
// and the three figures of a fight, over the engine's rows (HeroPage). One composition in two places: setting out, the
// making's last page (ComposedGo), and Your character, in play.
// Each figure says what it is under it, and nothing on the page waits for a hand to be told (DR-546, OR-13511; the
// owner, 29 December: "ideally the page is _self-explanatory_ without the need for hover-text/info boxes"): it is read,
// never pressed.
export class HeroPage {
  static View({ app }: { app: ReaderApp }) {
    const asked = Asked.of(app.state.frame!.screen, app.state.member, app.state.sheet), draw = Act.draw(app);
    if (!asked) { return null; }
    return <PageFrame.View {...HeroPage.parts(asked.hero, asked.terms, asked.asks)} kind="hero" className="hero-page" body="hero-col"
      attrs={{ 'data-member': asked.member }}
      menu={<ol className="led hero-menu" aria-label="What can be done from here">{asked.rows.map(r => <li key={r.id}>
        <ChoiceRow.Act choice={r} draw={draw} plain="neutral" label={r.label} aside={r.note} /></li>)}</ol>}
      rail={asked.rail.length > 0 && <HeroPage.Others app={app} rail={asked.rail} />} />;
  }
  // The others of the company, smaller and cut out, along the page's foot beside whoever is shown; each is pressed to
  // turn to them (OR-13514).
  static Others({ app, rail }: { app: ReaderApp; rail: readonly Choice[] }) {
    const draw = Act.draw(app), of = new Map(app.state.frame!.screen.party.map(p => [p.id, p]));
    return <nav className="members roster hero-others" aria-label="The others of the company">
      <Together.View company={rail.map(c => {
        const p = of.get(c.id);
        return { id: c.id, name: c.label, face: p?.face, src: p?.likeness?.src, ...p ? { hp: p.hp, maxHp: p.maxHp } : {} };
      })} pick={id => {
        const c = rail.find(x => x.id === id)!, p = of.get(id);
        return <Act.View choice={c} draw={draw} variant="glyph" className="member"
          said={[p?.name ?? c.label, c.note, p && Hurt.word(p)].filter(Boolean).join(', ')}><span aria-hidden="true" /></Act.View>;
      }} /></nav>;
  }
  // The page's likeness, head and telling, for whichever page shows them. over: what stands above the name.
  // terms: on what terms one who joined is with the company, first of what is told, over the rows they bear on.
  // asks: the terms alone, on the page that asks which of two acts it is to be.
  static parts(hero: HeroShown, terms: readonly string[] = [], asks = false): Pick<PageParts, 'background' | 'header' | 'narrative'> {
    return { background: <HeroPage.Sitter hero={hero} />, header: <HeroPage.Head hero={hero} />,
      narrative: asks ? <div className="hero-told"><HeroPage.Terms terms={terms} /></div>
        : <HeroPage.Told hero={hero} terms={terms} /> };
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
  private static list(parts: readonly HeroPart[]): string {
    return Typography.curl(parts.map(p => p.value).join(', '));
  }
  static Terms({ terms }: { terms: readonly string[] }) {
    return terms.map(t => <p key={t} className="hero-terms">{Typography.curl(t)}</p>);
  }
  static Told({ hero, terms = [] }: { hero: HeroShown; terms?: readonly string[] }) {
    return <div className="hero-told">
      <HeroPage.Terms terms={terms} />
      {hero.made.length > 0 && <p className="hero-made">{HeroPage.list(hero.made)}</p>}
      {hero.known && <p className="hero-made hero-known">{hero.known.head}: {hero.known.spells.map((p, i) =>
        <span key={p.id} data-spell={p.id}>{i > 0 && ', '}{Typography.curl(p.value)}</span>)}
        {hero.known.more && ` and ${hero.known.more}`}</p>}
      {hero.told && <p className="hero-like">{Typography.curl(hero.told)}</p>}
      {hero.can && <p className="hero-said hero-can">{Typography.curl(hero.can)}</p>}
      <p className="hero-said">{Typography.curl(hero.rests)}</p>
      <dl className="hero-figures">{hero.figures.map(f => <HeroPage.Fact key={f.id} fact={f} />)}</dl>
    </div>;
  }
  // A bar as tall as the score, in its attribute's own light; where the score is changed now, a rule at what it was
  // born at. Its modifier and its short name under it, in ink.
  static Bar({ bar: b }: { bar: HeroBar }) {
    const lights = { '--high': `${b.high * 100}%`, ...b.born === undefined ? {} : { '--born': `${b.born * 100}%` } } as CSSProperties;
    return <li data-quality={b.id} aria-label={b.said || undefined}>
      <span className="hero-bar" aria-hidden="true" style={lights}><i />{b.born !== undefined && <u />}</span>
      <b className="hero-mod" aria-hidden="true">{b.mod}</b>
      <span className="hero-short" aria-hidden="true">{b.short}</span></li>;
  }
  static Fact({ fact: f }: { fact: HeroFact }) {
    return <div data-fact={f.id}><dt>{f.label}</dt>
      <dd>{Typography.curl(f.value)}{f.note && <span className="hero-note">{Typography.curl(f.note)}</span>}<HealthMeter.View left={f.left} /></dd>
      <dd className="hero-is">{Typography.curl(f.is)}</dd></div>;
  }
}
