import { Workshop } from './workshop';
import { Scales } from './scales';
import type { CSSProperties, ReactNode } from 'react';
import { PageFrame } from '../reader/page-frame';
import { Emphasis } from '../../src/presentation/emphasis';
import type { Aspect } from '../../src/presentation/glance-types';
import type { WayId } from '../reader/ember-way';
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
export interface LookbookFacts { commit: string; divergences: Divergence[]; instruments: Divergence[]; held: number;
  type: [string, string][]; grammar: string[] }
export class LookbookPage {
  static readonly dressed: Record<Dress, string> = { mono: 'The painted page (mono)', spec: 'The Spectrum (spec)' };
  static View({ facts }: { facts: LookbookFacts }) {
    const frames = Specimens.all.filter(s => s.kind === 'frame'), elements = Specimens.all.filter(s => s.kind === 'element');
    const instruments = Specimens.all.filter(s => s.kind === 'instrument');
    const of = (tier: Specimen['tier']) => elements.filter(s => s.tier === tier);
    return <PageFrame.View kind="lookbook" className="lookbook" theme="folio"
      header={<p className="label folio-head">Kyrie · the lookbook · {facts.commit}</p>}
      narrative={<>
        <h1>The lookbook</h1>
        <p className="lb-lead">What the page is built of, drawn by the game&apos;s own components from fixed engine rows
          (one Kyr fragment played by the engine&apos;s host: <code>bin/kyrie lookbook</code>), in both clients from the
          same rows. A change to a component shows here, and in doc/lookbook/specimens.html, which a spec holds fresh.
          See also <a href="lookbook/feature-map.html">the feature map</a> and <a href="handbook/index.html">the handbooks</a>.</p>
        <nav className="lb-ladder" aria-label="The ladder"><a href="lookbook/index.html#workshop">To play</a>
          <a href="lookbook/index.html#foundations">Foundations</a>
          <a href="lookbook/index.html#atoms">Atoms</a><a href="lookbook/index.html#organisms">Organisms</a>
          <a href="lookbook/index.html#templates">Templates</a></nav>
        <LookbookPage.Workshop />
        <LookbookPage.Tier id="foundations" n={1} name="Foundations" says="What everything is set in: the tones and
          where each may appear, the faces and the type's roles. Every token has one home (web/reader/foundations.css)." />
        <LookbookPage.Palette grammar={facts.grammar} />
        <LookbookPage.Type type={facts.type} />
        <Scales.View />
        <LookbookPage.Tier id="atoms" n={2} name="Atoms" says="One thing each, with nothing of the page inside it: the
          one row every act is, in each state and tone; a place's mark; a figure." />
        <section id="elements">{of('atom').map(s => <LookbookPage.Element key={s.id} specimen={s} />)}</section>
        <LookbookPage.Tier id="organisms" n={3} name="Organisms" says="Several atoms working together, each a thing a
          page is given whole: the menu of four, the diamond, the stages rail, a card; and the instruments, live." />
        <section>{of('organism').map(s => <LookbookPage.Element key={s.id} specimen={s} />)}</section>
        <section id="instruments"><h3>The instruments</h3><p>Each of the page&apos;s instruments alone and live, by the
          game&apos;s own component and wiring, with nothing of the page about it: press, hold, drag and turn it here.
          The sets above each are the ones it may be tried with (a step&apos;s cards, from the same rows); what it
          holds is said in the line under it. Each is drawn at a desk&apos;s width and a phone&apos;s, and opens alone
          in a window of any size.</p>
        {instruments.map(s => <LookbookPage.Instrument key={s.id} specimen={s} />)}
        <LookbookPage.Moved title={Specimens.find('title')!} /></section>
        <LookbookPage.Tier id="templates" n={4} name="Templates" says="The one frame, and every page as a filling of
          it: the same slots, given a place, a conversation, a fight, a step of a life." />
        <LookbookPage.Frame frames={frames} />
        <section id="frames"><h3>Every page</h3><p>The resting scene and a fight with their sides exchanged, a trial, are on
          <a href="lookbook/sides.html"> a page of their own</a>; so is <a href="lookbook/company.html">a company across the
            title</a>, <a href="lookbook/rows.html">the menu&apos;s row beside three closer ones</a>, and
            {' '}<a href="lookbook/classical.html">a classical look, its choices lines of what is told</a>;
            {' '}<a href="lookbook/fight-goes-on.html">a fight that goes on by itself</a>.</p>{frames.map(s => <LookbookPage.Screens key={s.id} specimen={s} />)}</section>
        <LookbookPage.Census facts={facts} />
        <section id="terrains"><h3>The terrains</h3><p>Each terrain&apos;s representative hex, its paintings by light and
          weather, and what is likely found there: not yet drawn (OR-2541, a wanted scenario of the paintings).</p></section>
      </>} />;
  }
  // A rung of the ladder (the owner, 28 December: "from foundations to atoms all the way to fully built-out templates").
  // Every page and every way into the game that is not its front door (Workshop).
  static Workshop() {
    return <section id="workshop"><h3>To play and to look at</h3><dl className="lb-workshop">
      {Workshop.all.map(b => <div key={b.at}><dt><a href={b.at}>{b.name}</a></dt><dd>{b.says}</dd></div>)}</dl></section>;
  }
  static Tier({ id, n, name, says }: { id: string; n: number; name: string; says: string }) {
    return <header className="lb-tier" id={id}><h2><small>{n}</small> {name}</h2><p>{says}</p></header>;
  }
  // The three main flows side by side on the painted page, their slots outlined; then the Spectrum's frame.
  static readonly flows: [string, string | undefined, string][] = [['scene', undefined, 'A place at rest'],
    ['talk', 'told', 'A conversation'], ['fight', undefined, 'A fight']];
  static Frame({ frames }: { frames: Specimen[] }) {
    const flows = LookbookPage.flows.map(([id, v, name]) => ({ s: frames.find(f => f.id === id)!, v, name }));
    const scene = flows[0]!.s;
    return <section id="frame"><h3>The one frame</h3>
      <p>Every page is one frame (web/reader/page-frame.tsx): a background (the painting), a header, the narrative, the
        menu (the four and the rest a page on) and the rail (the diamond), each in its slot and nothing pressable
        outside the menu and the rail. The three main flows are outlined here side by side, as the game&apos;s own
        page draws each from the same rows. Where every page puts its menu, one over another and in numbers, is on
        <a href="lookbook/template.html"> the template, measured</a>.</p>
      {(['desk', 'phone'] as const).map(size => <div key={size} className={`lb-flows${size === 'phone' ? ' lb-phones' : ''}`}>
        {flows.map(({ s, v, name }) => <figure key={s.id}><figcaption>{name}</figcaption>
          <LookbookPage.Screen specimen={s} dress="mono" size={size} variant={v} outline /></figure>)}</div>)}
      <p>The Spectrum marks the same slots on its own screen.</p>
      <div className="lb-pair"><figure><figcaption>{LookbookPage.dressed.spec}</figcaption>
        <LookbookPage.Screen specimen={scene} dress="spec" size="desk" outline /></figure>
      <figure className="lb-phones"><figcaption>{LookbookPage.dressed.spec}, a phone</figcaption>
        <LookbookPage.Screen specimen={scene} dress="spec" size="phone" outline /></figure></div>
    </section>;
  }
  // The title with its embers in a motion of the lookbook's, a trial: the fire's for a beat, then the motion.
  static readonly moved: [WayId, string][] = [['stars', 'Scattered, and become stars'], ['sign', 'Settled into a sign'],
    ['meteors', 'Stars, and a meteor now and then'], ['rain', 'Fallen, as rain']];
  static Moved({ title }: { title: Specimen }) {
    return <article className="lb-specimen" id="embers-title"><h4>The title, its embers in a motion</h4>
      <p>A trial: the game&apos;s own title page, its embers let up from the foot of the page and given a motion of the
        lookbook&apos;s after a beat of the fire&apos;s. The game has no switch for it.</p>
      <div className="lb-pair">{LookbookPage.moved.map(([motion, name]) => <figure key={motion}>
        <figcaption>{name} · <a href={Specimens.moved(title, motion)} target="_blank" rel="noreferrer">alone</a></figcaption>
        <div className="lb-screen lb-desk" style={{ '--w': 1280, '--h': 800 } as CSSProperties}>
          <iframe src={Specimens.moved(title, motion)} title={`The title: ${name}`} width={1280} height={800}
            loading="lazy" /></div></figure>)}</div>
    </article>;
  }
  static Census({ facts }: { facts: LookbookFacts }) {
    const kinds: [Divergence['kind'], string][] = [['page', 'Pages made outside the frame'],
      ['phase', 'Phases drawn with no frame'], ['client', 'Drawn by one client alone']];
    return <section id="divergences"><h3>Divergences ({facts.divergences.length})</h3>
      <p>What does not go through the one frame, read from the source (src/cli/frame-census.ts), and what one client
        draws that the other does not. Held at {facts.held} by doc/lookbook/frame-census.json: the count only falls.</p>
      {kinds.map(([k, said]) => <div key={k}><h4>{said}</h4><ul className="lb-divergences">
        {facts.divergences.filter(d => d.kind === k).map(d => <li key={`${d.at}:${d.what}`}><code>{d.at}</code> {d.what}</li>)}
      </ul></div>)}
      <h4>Instruments one client leaves, counted in none of these</h4>
      <p>The engine hints an instrument and says that a client may leave it: the same rows are read without it.</p>
      <ul className="lb-divergences">{facts.instruments.map(d => <li key={d.at}><code>{d.at}</code> {d.what}</li>)}</ul>
    </section>;
  }
  // A frame in both clients, at a desk's size and a phone's, each variant.
  static Screens({ specimen: s }: { specimen: Specimen }) {
    return <article className="lb-specimen" id={`frame-${s.id}`}><h4>{s.title}</h4><p>{s.about}</p>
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
    return <article className="lb-specimen" id={`element-${s.id}`}><h4>{s.title}</h4><p>{s.about}</p>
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
    return <article className="lb-specimen" id={`instrument-${s.id}`}><h4>{s.title}</h4><p>{s.about}</p>
      <p className="lb-variant"><a href={at}>Open it alone</a> · {s.variants?.length ?? 1} sets</p>
      <div className="lb-stages">
        <iframe className="lb-instrument" src={at} title={`${s.title}, at a desk`} style={high} loading="lazy" />
        <iframe className="lb-instrument lb-narrow" src={at} title={`${s.title}, on a phone`} style={high}
          loading="lazy" /></div>
      {s.draw.spec && <><p className="lb-variant">{LookbookPage.dressed.spec}, its own</p><div className="lb-stages">
        <iframe className="lb-instrument" src={Specimens.href(s, 'spec', first)} title={`${s.title}, the Spectrum's`}
          style={high} loading="lazy" /></div></>}
      {Specimens.dresses.filter(d => !s.draw[d]).map(d => <p key={d} className="lb-apart">{LookbookPage.dressed[d]}:
        {' '}{s.apart?.[d] ?? 'Not drawn by this client.'} (a divergence)</p>)}
    </article>;
  }
  static Palette({ grammar }: { grammar: string[] }) {
    const aspects = Object.entries(Emphasis.tones) as [Aspect, string][];
    return <section id="palette"><h3>The palette</h3>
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
      <h4>Where each may appear (AGENTS.md, the colour grammar)</h4>
      <ul>{grammar.map(g => <li key={g}>{LookbookPage.quoted(g)}</li>)}</ul>
    </section>;
  }
  static Type({ type }: { type: [string, string][] }) {
    return <section id="type"><h3>The type and the scale</h3>
      <p>Two faces: Newsreader tells and speaks; Source Sans 3 names what can be done and where one is (the
        Spectrum&apos;s is Unscii, in its own cells). The scale as the page&apos;s tokens (foundations.css), largest first.</p>
      <dl className="lb-type">{type.map(([name, value]) => <div key={name}><dt><code>--type-{name}</code> {value}</dt>
        <dd style={{ font: `var(--type-${name})` }}>The road north goes up past the barrow</dd></div>)}</dl>
    </section>;
  }
  static quoted(text: string): ReactNode { return text.replace(/^- /, ''); }
}
