// The feature map as a page (OR-2102; the owner, 28 November: "good information but hardly human readable"): the tree
// read top-down, each aspect, section and capability with its proof (met and wanted scenarios, defects) and what it
// holds opened under it, then the negative space; drawn from FeatureMap.data() alone (feature-map.json, the feature
// files, the buglist), as the markdown is, so the two say the same; on the backstage's folio, beside the lookbook
// (out/site/lookbook/feature-map.html), and never reached from play.
//   bun scripts/feature-map.ts --html <file>
import '../src/boot/preload';
import { createElement, type ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { PageFrame } from '../web/reader/page-frame';
import { LookbookSite } from '../src/cli/lookbook-site';
import { FeatureMap } from './feature-map';

type Data = ReturnType<typeof FeatureMap.data>;
type Capability = Data['aspects'][number]['sections'][number]['capabilities'][number];
export class FeatureMapPage {
  static html(data: Data = FeatureMap.data()): string {
    return LookbookSite.document(renderToStaticMarkup(createElement(FeatureMapPage.View, { data })),
      { title: 'The feature map', base: '../', script: '' });
  }
  // The counts line, the same words as the markdown's head.
  static counts(d: Data): string {
    const c = d.counts;
    return `${d.aspects.length} aspects, ${c.capabilities} capabilities, ${c.capabilities - d.negative.unrepresented.length} `
      + `with a representative; ${c.pins} pins (${c.met} met, ${c.missing} missing, ${c.unwritten} unwritten); `
      + `${c.rows} live rows, ${c.defects} of them defects.`;
  }
  static View({ data: d }: { data: Data }) {
    const n = d.negative;
    return <PageFrame.View kind="feature-map" className="lookbook feature-map" theme="folio"
      header={<p className="label folio-head">Kyrie · the feature map · <a href="lookbook/index.html">the lookbook</a></p>}
      narrative={<>
        <h1>The feature map</h1>
        <p className="lb-lead">A behavioural map of the product, read top-down and run like a test: each capability with
          its scenarios (doc/features), met where a spec proves them, wanted where they are asked for; its defects from
          the buglist. {FeatureMapPage.counts(d)}</p>
        {d.aspects.map(a => <section key={a.n} id={`aspect-${a.n}`}><h2>{a.n}. {a.name}: {a.about}</h2>
          {a.sections.map(s => <div key={s.name}><h3>{s.name}</h3>
            <ul className="fm-capabilities">{s.capabilities.map(k => <FeatureMapPage.Capability key={k.id} k={k} />)}</ul>
          </div>)}</section>)}
        <section id="negative"><h2>Negative space</h2>
          {FeatureMapPage.list(`Capabilities without a representative (${n.unrepresented.length})`,
            n.unrepresented.map(k => `${k.title} (${k.section}) · ${k.wanted} wanted · ${k.bugs} defects`))}
          {FeatureMapPage.list(`Capabilities neither built nor asked for (${n.unbuilt.length})`,
            n.unbuilt.map(k => `${k.title} (${k.section})`))}
          {FeatureMapPage.list(`Capabilities asked for that no scenario proves (${n.unproved.length})`,
            n.unproved.map(k => `${k.title} (${k.section}): ${k.wanted} wanted, ${k.bugs} defects`))}
          {FeatureMapPage.list(`Proofs that do not hold (${n.broken.length})`,
            n.broken.map(b => `${b.capability}: "${b.scenario}": ${b.why}`))}
          {FeatureMapPage.list(`Common blockers (${n.blockers.length})`, n.blockers.map(b => `${b.id} ${b.pri}: ${b.what} · `
            + `blocks ${b.blocked.length} (${b.high} P0/P1) over ${b.spans.length} capabilities`))}
          {FeatureMapPage.list(`Pins not yet met (${n.open.length})`,
            n.open.map(p => `${FeatureMap.mark(p.state)} ${p.name} (${p.describe})`))}
        </section>
      </>} />;
  }
  static Capability({ k }: { k: Capability }) {
    const said = `${k.coverage.represented ? '✓' : '·'} ${k.coverage.met} met · ${k.coverage.wanted} wanted · `
      + `${k.defects.live} defects`;
    const held = k.behaviours.length + k.asks.length;
    return <li data-capability={k.id} data-represented={k.coverage.represented || undefined}>
      <details><summary><b>{k.title}</b> <span className="fm-said">{said}</span>
        {k.layers.length > 0 && <span className="fm-layers"> · {k.layers.join(', ')}</span>}</summary>
        {k.coverage.file && <p className="fm-file"><code>{k.coverage.file}</code></p>}
        {held === 0 ? <p className="fm-none">No pin and no live row.</p> : <ul>
          {k.behaviours.flatMap(b => b.pins.map(p => <li key={`${b.describe}:${p.name}`}>{FeatureMap.mark(p.state)} {p.name}</li>))}
          {k.asks.map(r => <li key={r.id}>{r.kind} {r.id} {r.pri}: {r.what}</li>)}
        </ul>}
      </details></li>;
  }
  static list(title: string, items: string[]): ReactNode {
    return <div><h3>{title}</h3>{items.length ? <ul>{items.map((t, i) => <li key={i}>{t}</li>)}</ul> : <p>None.</p>}</div>;
  }
}
