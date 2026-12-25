import type { CSSProperties } from 'react';
import { PageFrame } from '../reader/page-frame';
import { Emphasis } from '../../src/presentation/emphasis';
import { Typography } from '../../src/presentation/typography';
import { Colour } from './colour';
import { Hands, type Drawn, type Hand, type Reading } from './hands';
import { Specimens } from './specimens';

// The sheet of colours (OR-11375; the owner, 25 December: "a clear lookbook if only for the atlas/foundations/indicator
// colors … but also interesting to be able to see _other_ colors elsewhere in the app"): a page of the lookbook, on the
// game's own dark ground, where its colours are judged. The Atlas's five first, as they are and as other hands would mix
// them, each on the game's own rows and diamond, in the order of how surely they are told apart; then every colour the
// page's sheets have, drawn as what it is used for. A sheet to choose from: it changes no value. (light: how much of
// its colour's strength a row draws its mark at.)
export type Shown = 'ink' | 'ground' | 'line' | 'glow' | 'mark';
export interface Use { sheet: string; selector: string; property: string }
export interface Token { name: string; value: string; shown: Shown; uses: Use[]; alias?: string }
export interface TokenGroup { says: string; tokens: Token[] }
export interface ColourFacts { commit: string; light: number; groups: TokenGroup[]; others: { sheet: string; tokens: Token[] }[];
  written: { sheet: string; colours: { text: string; uses: number }[] }[] }
// The two grounds a token is drawn on: the page's dark glass, and the books' paper.
interface Grounds { ground: Colour; paper: Colour }
export class ColoursPage {
  static View({ facts }: { facts: ColourFacts }) {
    const tokens = facts.groups.flatMap(g => g.tokens), of = (name: string) => tokens.find(t => t.name === name)?.value ?? '';
    const by: Drawn = { ground: Colour.read(of('--ground'))!, light: facts.light, hurt: Colour.read(of('--hp'))! };
    const own = facts.others.find(s => s.sheet === 'books.css')?.tokens.find(t => t.name === '--folio-paper');
    const on: Grounds = { ground: by.ground, paper: Colour.read(own?.value ?? '#FFFFFF')! };
    const ranked = Hands.ranked(by), unused = tokens.filter(t => !t.uses.length);
    return <PageFrame.View kind="lookbook" className="lookbook colours"
      header={<p className="lb-kicker"><a href="lookbook/index.html">The lookbook</a> · colours · {facts.commit}</p>}
      narrative={<>
        <h1>The colours</h1>
        <p className="lb-lead">Every colour of the page, read from its sheets and from the Atlas’s own rows as this
          page was made. Nothing here changes a value: it is to choose from.</p>
        <section id="atlas"><h2>The Atlas’s five, in {ranked.length} hands</h2>
          <p>In the order of how surely anybody tells the five apart. A row draws its mark at {Math.round(facts.light * 100)}
            {' '}hundredths of its colour’s strength, and the readings are of the colours so drawn. Distances are by eye, in
            hundredths of OKLab: under ten, two marks some way apart are taken for one another. A mark is seen at a
            contrast of 3 to 1.</p>
          <ColoursPage.Ranks ranked={ranked} />
          {ranked.map(({ hand }, i) => <ColoursPage.Hand key={hand.id} hand={hand} rank={i + 1} by={by} />)}
        </section>
        <section id="tokens"><h2>The foundations</h2>
          <p>{tokens.length} colours, each drawn as most of its uses draw it
            {unused.length > 0 && <>; used nowhere: {unused.map((t, i) => <span key={t.name}>{i ? ', ' : ''}
              <code>{t.name}</code></span>)}</>}.</p>
          {facts.groups.map(g => <div key={g.says} className="lb-group"><p className="lb-says">{Typography.curl(g.says)}</p>
            <ul className="lb-tokens">{g.tokens.map(t => <ColoursPage.Token key={t.name} token={t} on={on} />)}</ul></div>)}
        </section>
        <section id="others"><h2>Colours a sheet keeps for itself</h2>
          {facts.others.map(s => <div key={s.sheet} className="lb-group"><h3>{s.sheet}</h3><ul className="lb-tokens">
            {s.tokens.map(t => <ColoursPage.Token key={`${t.name}${t.value}`} token={t} on={on} />)}</ul></div>)}
        </section>
        <section id="written"><h2>Colours written out by hand</h2>
          <p>Outside any token, by sheet, with how many times each is written.</p>
          {facts.written.map(s => <div key={s.sheet} className="lb-written"><h3>{s.sheet}</h3><ul>{s.colours.map(c =>
            <li key={c.text} title={c.text}><i style={{ background: c.text }} /><code>{c.text}</code> {c.uses}</li>)}</ul>
          </div>)}
        </section>
      </>} />;
  }
  static Ranks({ ranked }: { ranked: { hand: Hand; reading: Reading }[] }) {
    const pair = ([a, b, n]: Reading['nearest']) => `${n.toFixed(1)} (${a}, ${b})`;
    return <div className="lb-scrolls"><table className="lb-ranks"><thead><tr><th>Hand</th><th>Its nearest two</th>
      <th>To an eye with no green</th><th>Faintest mark</th><th>Strength at which all are seen</th><th>From the oxblood of a hurt</th></tr></thead>
    <tbody>{ranked.map(({ hand, reading: r }, i) => <tr key={hand.id}><td>{i + 1}. {hand.name}
      <span className="lb-chips">{Hands.order.map(([, t]) => <i key={t} style={{ background: hand.tones[t]!.hex }} />)}</span></td>
    <td>{pair(r.nearest)}</td><td>{pair(r.unseen)}</td><td>{r.faintest.toFixed(1)} to 1</td><td>{r.needs.toFixed(2)}</td>
    <td>{r.hurt.toFixed(1)}</td></tr>)}</tbody></table></div>;
  }
  // A hand: its five in the Atlas's own order, each with its word, and the game's own rows and diamond drawn by them.
  static Hand({ hand, rank, by }: { hand: Hand; rank: number; by: Drawn }) {
    const [rows, diamond] = ['tones', 'diamond'].map(id => Specimens.find(id)!);
    return <article className="lb-hand" id={`hand-${hand.id}`}><h3>{rank}. {hand.name}</h3><p>{hand.about}</p>
      <div className="lb-worn">
        <ol className="lb-five">{Hands.order.map(([aspect, tone]) => { const c = hand.tones[tone]!; return <li key={tone}
          style={{ '--shown': c.hex } as CSSProperties}><i /><b>{Emphasis.words[aspect]}</b>
          <span>{hand.metals?.[tone] ?? tone} <code>{c.hex}</code> {c.at(by.light).against(by.ground).toFixed(1)} to 1</span></li>; })}</ol>
        <iframe className="lb-element" src={Specimens.handed(rows!, hand.id)} title={`Rows, ${hand.name}`} loading="lazy"
          style={{ height: `${rows!.height}px` }} />
        <iframe className="lb-element" src={Specimens.handed(diamond!, hand.id, 'several')} title={`The diamond, ${hand.name}`}
          style={{ height: `${diamond!.height}px` }} loading="lazy" />
      </div></article>;
  }
  private static of(n: number, one: string): string { return `${n} ${one}${n === 1 ? '' : 's'}`; }
  // A token as it is drawn: words too dark to be read on the page's ground on the books' paper, where they are used; one
  // that is a whole edge or shadow as it stands.
  static Token({ token: t, on }: { token: Token; on: Grounds }) {
    const read = Colour.read(t.value), sheets = Map.groupBy(t.uses, u => u.sheet);
    const paper = t.shown === 'ink' && !!read && read.against(on.ground) < 3, ground = paper ? on.paper : on.ground;
    const first = [...new Set(t.uses.map(u => u.selector.split(/,(?![^(]*\))/)[0]!))].slice(0, 3);
    return <li className={`lb-token shown-${t.shown}${/\dpx\b/.test(t.value) ? ' whole' : ''}`}
      style={{ '--shown': t.value } as CSSProperties}>
      <div className="lb-as" aria-hidden="true" {...paper ? { style: { background: on.paper.hex } } : {}}>{t.shown === 'ink' ? 'The road north' : ''}</div>
      <p><code>{t.name}</code> {t.alias ? <>is <code>{t.alias}</code></> : <span>{t.value}</span>}</p>
      <p className="lb-where">{t.uses.length ? `${ColoursPage.of(t.uses.length, 'use')} in ${ColoursPage.of(sheets.size, 'sheet')}`
        : 'used nowhere'}{read && t.shown !== 'ground' ? `, ${read.against(ground).toFixed(1)} to 1${paper ? ' on paper' : ''}`
        : ''}</p>
      {first.length > 0 && <ul className="lb-where">{first.map(s => <li key={s}><code>{s}</code></li>)}</ul>}</li>;
  }
}
