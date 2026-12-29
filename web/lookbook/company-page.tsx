import type { CSSProperties } from 'react';
import type { Face } from '../../src/ports/presentation-resources';
import { Circuit } from '../../src/paintings/circuit';
import { CompanyPortraits } from '../../src/paintings/company-portraits';
import { PageFrame } from '../reader/page-frame';
import { Specimens } from './specimens';

// The company across the title, a dozen draws of it (OR-13383, DR-537): the game's own title page (TitleCompany) at a
// desk, a tablet and a phone, each with a company named here in place of the one a visit draws, so that sitters painted
// since are looked at side by side. The game has no way to name one (DR-234).
export interface Drawn { id: string; name: string; company: readonly string[] }
export class CompanyPage {
  static readonly sizes = [[1280, 800], [820, 1180], [390, 844]] as const;
  // The owner's own first, each with another where Courage was named; then draws by nothing but a number.
  static readonly draws: readonly Drawn[] = [
    ...['courage', 'percival', 'prospero', 'rhetorician'].map(fourth => ({ id: fourth, name: `The owner's, with ${fourth}`,
      company: ['andromache', 'general', 'green-knight', fourth, 'atalanta'].map(id => `sitting-${id}`) })),
    ...Array.from({ length: 8 }, (_, i) => ({ id: String(i + 1), name: `Draw ${i + 1}`,
      company: Circuit.drawn(`draw ${i + 1}`) }))];
  static View({ commit }: { commit: string }) {
    const title = Specimens.find('title')!;
    return <PageFrame.View kind="lookbook" className="lookbook colours sides company"
      header={<p className="lb-kicker"><a href="lookbook/index.html">The lookbook</a> · company · {commit}</p>}
      narrative={<>
        <h1>The company across the title</h1>
        <p className="lb-lead">The title, with a dozen of the companies a visit may draw. Each is drawn by who looks where:
          one or two who look left, one or two who look at you, one or two who look right.</p>
        {CompanyPage.draws.map(t => <section key={t.id} id={`draw-${t.id}`}>
          <p className="lb-variant"><b>{t.name}.</b> {CompanyPage.said(t)}</p>
          <div className="lb-company">{CompanyPage.sizes.map(([w, h]) => <div key={w} className="lb-screen"
            style={{ '--w': w, '--h': h } as CSSProperties}><iframe title={`${t.name}, ${w}`}
              src={Specimens.accompanied(title, t.id)} width={w} height={h} loading="lazy" /></div>)}</div></section>)}
      </>} />;
  }
  // Who stands there, and which way each looks.
  static said({ company }: Drawn): string {
    return `${company.map(id => `${id.replace('sitting-', '').replace(/-/g, ' ')} (${Circuit.gaze(id)})`).join(', ')}.`;
  }
  static faces(id: string): Face[] | undefined {
    return CompanyPage.draws.find(t => t.id === id)?.company.map(s => CompanyPortraits.sat(s));
  }
}
