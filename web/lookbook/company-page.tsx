import type { CSSProperties } from 'react';
import type { TitleSpread } from '../../src/ports/presentation-resources';
import { CompanyPortraits } from '../../src/paintings/company-portraits';
import { Spread, type SpreadKind } from '../../src/paintings/spread';
import { PageFrame } from '../reader/page-frame';
import { Specimens } from './specimens';

// The company across the title, three draws of every kind and the owner's own (OR-13383, DR-537, DR-610): the game's own title page (TitleCompany) at a
// desk, a tablet and a phone, each with a company named here in place of the one a visit draws, so that sitters painted
// since are looked at side by side. The game has no way to name one (DR-234).
export interface Drawn { id: string; name: string; company: readonly string[] }
export class CompanyPage {
  static readonly sizes = [[1280, 800], [820, 1180], [390, 844]] as const;
  // How many of each kind are laid out here; any other is seen by its number (faces: hue-12).
  static readonly each = 3;
  // The owner's own first, each with another where Courage was named; then draws by nothing but a number.
  static readonly draws: readonly Drawn[] = [
    ...['courage', 'percival', 'prospero', 'rhetorician'].map(fourth => ({ id: fourth, name: `The owner's, with ${fourth}`,
      company: ['andromache', 'general', 'green-knight', fourth, 'atalanta'].map(id => `sitting-${id}`) })),
    ...Spread.every.flatMap(kind => Array.from({ length: CompanyPage.each }, (_, i) => CompanyPage.numbered(kind, i + 1)))];
  private static numbered(this: void, kind: SpreadKind, n: number): Drawn {
    return { id: `${kind}-${n}`, name: `By ${Spread.said[kind]}, ${n}${Spread.kinds.includes(kind) ? '' : ' (not drawn yet)'}`,
      company: Spread.drawn(`draw ${n}`, kind).ids };
  }
  static View({ commit }: { commit: string }) {
    const title = Specimens.find('title')!;
    return <PageFrame.View kind="lookbook" className="lookbook colours sides company"
      header={<p className="lb-kicker"><a href="lookbook/index.html">The lookbook</a> · company · {commit}</p>}
      narrative={<>
        <h1>The company across the title</h1>
        <p className="lb-lead">The title, with some of the companies a visit may draw. In each, one or two look left, one
          or two look at you, and one or two look right; and it is drawn by their glances alone, by what they wear in the
          order of the wheel, or by a theme. A kind that only one or two sitters could begin is shown, and not drawn yet.</p>
        {CompanyPage.draws.map(t => <section key={t.id} id={`draw-${t.id}`}>
          <p className="lb-variant"><b>{t.name}.</b> {CompanyPage.said(t)}</p>
          <div className="lb-company">{CompanyPage.sizes.map(([w, h]) => <div key={w} className="lb-screen"
            style={{ '--w': w, '--h': h } as CSSProperties}><iframe title={`${t.name}, ${w}`}
              src={Specimens.accompanied(title, t.id)} width={w} height={h} loading="lazy" /></div>)}</div></section>)}
      </>} />;
  }
  // Who stands there, and which way each looks.
  static said({ company }: Drawn): string {
    return `${company.map(id => `${Spread.called(id)} (${Spread.gaze(id)})`).join(', ')}.`;
  }
  static faces(id: string): TitleSpread | undefined {
    const n = /^([a-z]+)-(\d+)$/.exec(id), kind = Spread.every.find(k => k === n?.[1]);
    const t = kind ? CompanyPage.numbered(kind, Number(n![2])) : CompanyPage.draws.find(d => d.id === id);
    return t && { by: t.name, company: t.company.map(s => CompanyPortraits.sat(s)),
      called: t.company.map(s => Spread.called(s)) };
  }
}
