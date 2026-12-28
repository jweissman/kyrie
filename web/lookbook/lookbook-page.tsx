import type { CSSProperties, ReactNode } from 'react';
import { PageFrame } from '../reader/page-frame';
import { Emphasis } from '../../src/presentation/emphasis';
import type { Aspect } from '../../src/presentation/glance-types';
import { Specimens } from './specimens';
import type { Specimen } from './specimen';
import type { Dress } from './lookbook-app';

// The lookbook (OR-543; the owner, 29 November: "nail the lookbook and some kind of way to inspect what it is we're
// building from a foundations point of view ... if we can show a page frame then hopefully that's the universal page
// frame we use"): a tool page beside the handbooks, never reached from play, on the backstage's one folio (the frame's
// own, PageFrame with the folio theme). It shows the one frame with its regions outlined, in both clients from the
// same rows; what does not go through it (FrameCensus), counted; every frame and element of the page drawn by the
// game's own component in its states (each in its own page: specimen.html); and the palette, the type and the scale
// as the page's own tokens and the engine's table of tones (Emphasis) give them.
export interface Divergence { kind: 'page' | 'phase' | 'client'; at: string; what: string }
export interface LookbookFacts { commit: string; divergences: Divergence[]; held: number;
  type: [string, string][]; grammar: string[] }
export class LookbookPage {
  static readonly dressed: Record<Dress, string> = { mono: 'The painted page (mono)', spec: 'The Spectrum (spec)' };
  static View({ facts }: { facts: LookbookFacts }) {
    const frames = Specimens.all.filter(s => s.kind === 'frame'), elements = Specimens.all.filter(s => s.kind === 'element');
    const instruments = Specimens.all.filter(s => s.kind === 'instrument');
    const scene = frames.find(s => s.id === 'scene')!;
    return <PageFrame.View kind="lookbook" className="lookbook" theme="folio"
      header={<p className="label folio-head">Kyrie · the lookbook · {facts.commit}</p>}
      narrative={<>
        <h1>The lookbook</h1>
        <p className="lb-lead">What the page is built of, drawn by the game&apos;s own components from fixed engine rows
          (one Kyr fragment played by the engine&apos;s host: <code>bin/kyrie lookbook</code>), in both clients from the
          same rows. A change to a component shows here, and in doc/lookbook/specimens.html, which a spec holds fresh.
          See also <a href="lookbook/feature-map.html">the feature map</a> and <a href="handbook/index.html">the handbooks</a>.</p>
        <LookbookPage.Frame scene={scene} />
        <LookbookPage.Census facts={facts} />
        <section id="frames"><h2>The frames</h2><p>The resting scene and a fight with their sides exchanged, a trial, are on
          <a href="lookbook/sides.html"> a page of their own</a>.</p>{frames.map(s => <LookbookPage.Screens key={s.id} specimen={s} />)}</section>
        <section id="elements"><h2>The elements</h2>{elements.map(s => <LookbookPage.Element key={s.id} specimen={s} />)}
        </section>
        <section id="instruments"><h2>The instruments</h2><p>Each of the page&apos;s instruments alone and live, by the
          game&apos;s own component and wiring, with nothing of the page about it: press, hold, drag and turn it here.
          The sets above each are the ones it may be tried with (a step&apos;s cards, from the same rows); what it
          holds is said in the line under it. Each is drawn at a desk&apos;s width and a phone&apos;s, and opens alone
          in a window of any size.</p>
        {instruments.map(s => <LookbookPage.Instrument key={s.id} specimen={s} />)}</section>
        <LookbookPage.Palette grammar={facts.grammar} />
        <LookbookPage.Type type={facts.type} />
        <section id="terrains"><h2>The terrains</h2><p>Each terrain&apos;s representative hex, its paintings by light and
          weather, and what is likely found there: not yet drawn (OR-2541, a wanted scenario of the paintings).</p></section>
      </>} />;
  }
  static Frame({ scene }: { scene: Specimen }) {
    return <section id="frame"><h2>The one frame</h2>
      <p>Every page is one frame (web/reader/page-frame.tsx): a background (the painting), a header, the narrative, the
        menu (the four and the rest a page on) and the rail (the diamond), each in its slot and nothing pressable
        outside the menu and the rail. Outlined here over the resting scene, as each client draws it from the same
        frame of the engine&apos;s. The Spectrum marks the same slots on its own screen.</p>
      <div className="lb-pair">{Specimens.dresses.map(d => <figure key={d}><figcaption>{LookbookPage.dressed[d]}</figcaption>
        <LookbookPage.Screen specimen={scene} dress={d} size="desk" outline /></figure>)}</div>
      <div className="lb-pair lb-phones">{Specimens.dresses.map(d => <figure key={d}><figcaption>{LookbookPage.dressed[d]}, a
        phone</figcaption><LookbookPage.Screen specimen={scene} dress={d} size="phone" outline /></figure>)}</div>
    </section>;
  }
  static Census({ facts }: { facts: LookbookFacts }) {
    const kinds: [Divergence['kind'], string][] = [['page', 'Pages made outside the frame'],
      ['phase', 'Phases drawn with no frame'], ['client', 'Drawn by one client alone']];
    return <section id="divergences"><h2>Divergences ({facts.divergences.length})</h2>
      <p>What does not go through the one frame, read from the source (src/cli/frame-census.ts), and what one client
        draws that the other does not. Held at {facts.held} by doc/lookbook/frame-census.json: the count only falls.</p>
      {kinds.map(([k, said]) => <div key={k}><h3>{said}</h3><ul className="lb-divergences">
        {facts.divergences.filter(d => d.kind === k).map(d => <li key={`${d.at}:${d.what}`}><code>{d.at}</code> {d.what}</li>)}
      </ul></div>)}
    </section>;
  }
  // A frame in both clients, at a desk's size and a phone's, each variant.
  static Screens({ specimen: s }: { specimen: Specimen }) {
    return <article className="lb-specimen" id={`frame-${s.id}`}><h3>{s.title}</h3><p>{s.about}</p>
      {Specimens.pages(s).map(v => <div key={v ?? '-'}>
        {v && <p className="lb-variant">{s.variants!.find(x => x.id === v)!.title}</p>}
        <div className="lb-pair">{Specimens.dresses.map(d => <figure key={d}><figcaption>{LookbookPage.dressed[d]}</figcaption>
          <LookbookPage.Screen specimen={s} dress={d} size="desk" variant={v} /></figure>)}</div>
        <div className="lb-pair lb-phones">{Specimens.dresses.map(d => <figure key={d}>
          <LookbookPage.Screen specimen={s} dress={d} size="phone" variant={v} /></figure>)}</div>
      </div>)}</article>;
  }
  static readonly sizes = { desk: [1280, 800], phone: [390, 844] } as const;
  static Screen({ specimen, dress, size, variant, outline }: { specimen: Specimen; dress: Dress;
    size: 'desk' | 'phone'; variant?: string; outline?: boolean }) {
    const [w, h] = LookbookPage.sizes[size];
    return <div className={`lb-screen lb-${size}`} style={{ '--w': w, '--h': h } as CSSProperties}>
      <iframe src={Specimens.href(specimen, dress, variant, outline)} title={`${specimen.title}, ${dress}`} width={w}
        height={h} loading="lazy" /></div>;
  }
  // An element in each state: a row each, the painted page's beside the Spectrum's, or why one draws none.
  static Element({ specimen: s }: { specimen: Specimen }) {
    return <article className="lb-specimen" id={`element-${s.id}`}><h3>{s.title}</h3><p>{s.about}</p>
      {Specimens.pages(s).map(v => <div key={v ?? '-'} className="lb-pair">
        {Specimens.dresses.map(d => <figure key={d}><figcaption>{LookbookPage.dressed[d]}
          {v ? `: ${s.variants!.find(x => x.id === v)!.title}` : ''}</figcaption>
        {s.draw[d] ? <iframe className="lb-element" src={Specimens.href(s, d, v)} title={`${s.title}, ${d}`}
          style={{ height: `${s.height ?? 200}px` }} loading="lazy" />
          : <p className="lb-apart">{s.apart?.[d] ?? 'Not drawn by this client.'} (a divergence)</p>}</figure>)}
      </div>)}</article>;
  }
  // An instrument live, at a desk's width and a phone's, its sets within its own page; and why a client draws none.
  static Instrument({ specimen: s }: { specimen: Specimen }) {
    const first = Specimens.pages(s)[0], at = Specimens.href(s, 'mono', first), high = { height: `${s.height ?? 480}px` };
    return <article className="lb-specimen" id={`instrument-${s.id}`}><h3>{s.title}</h3><p>{s.about}</p>
      <p className="lb-variant"><a href={at}>Open it alone</a> · {s.variants?.length ?? 1} sets</p>
      <div className="lb-stages">
        <iframe className="lb-instrument" src={at} title={`${s.title}, at a desk`} style={high} loading="lazy" />
        <iframe className="lb-instrument lb-narrow" src={at} title={`${s.title}, on a phone`} style={high}
          loading="lazy" /></div>
      {Specimens.dresses.filter(d => !s.draw[d]).map(d => <p key={d} className="lb-apart">{LookbookPage.dressed[d]}:
        {' '}{s.apart?.[d] ?? 'Not drawn by this client.'} (a divergence)</p>)}
    </article>;
  }
  static Palette({ grammar }: { grammar: string[] }) {
    const aspects = Object.entries(Emphasis.tones) as [Aspect, string][];
    return <section id="palette"><h2>The palette</h2>
      <p>The engine&apos;s one table of tones (src/presentation/emphasis.ts), each tone the page&apos;s own token
        (--tone-*), its meaning and its word. Every colour of the page, and the Atlas&apos;s in other hands, are on
        <a href="lookbook/colours.html"> the sheet of colours</a>.</p>
      <table className="lb-tones"><thead><tr><th>Tone</th><th>Means</th><th>Said</th><th>sRGB</th></tr></thead>
        <tbody>{aspects.map(([aspect, tone]) => <tr key={tone}>
          <td><i className="lb-swatch" style={{ background: `var(--tone-${tone})` }} /> {tone}</td>
          <td>{aspect}</td><td>{Emphasis.words[aspect]}</td><td><code>{Emphasis.rgb[tone]?.join(', ')}</code></td></tr>)}
        </tbody></table>
      <p>A gradient through several, in OKLab: <i className="lb-swatch lb-wide" style={{ background:
        'linear-gradient(90deg in oklab, var(--tone-gold), var(--tone-red), var(--tone-blue), var(--tone-green), var(--tone-violet))' }} /></p>
      <h3>Where each may appear (AGENTS.md, the colour grammar)</h3>
      <ul>{grammar.map(g => <li key={g}>{LookbookPage.quoted(g)}</li>)}</ul>
    </section>;
  }
  static Type({ type }: { type: [string, string][] }) {
    return <section id="type"><h2>The type and the scale</h2>
      <p>Two faces: Newsreader tells and speaks; Source Sans 3 names what can be done and where one is (the
        Spectrum&apos;s is Unscii, in its own cells). The scale as the page&apos;s tokens (foundations.css), largest first.</p>
      <dl className="lb-type">{type.map(([name, value]) => <div key={name}><dt><code>--type-{name}</code> {value}</dt>
        <dd style={{ font: `var(--type-${name})` }}>The road north goes up past the barrow</dd></div>)}</dl>
    </section>;
  }
  static quoted(text: string): ReactNode { return text.replace(/^- /, ''); }
}
