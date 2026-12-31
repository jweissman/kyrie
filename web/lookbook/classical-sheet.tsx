import type { CSSProperties } from 'react';
import { PageFrame } from '../reader/page-frame';
import { ClassicalPage, type ClassicalChoices } from './classical-page';

// The classical look, a trial (OR-14112, DR-682): a place, a talk and a hall, each drawn twice, its choices with their
// small mark and with none until one is lit, at a desk and on a phone. Reached from the lookbook alone (DR-234).
export class ClassicalSheet {
  static readonly sizes = [[1280, 800], [390, 844]] as const;
  static readonly shown = { place: { name: 'A place', says: 'What is told and what one can do are one text, in a band along the foot.' },
    talk: { name: 'A talk', says: 'An upright panel at the side; what may be said back goes on from what was said.' },
    hall: { name: 'A hall of the survival game', says: 'The same band, and the hall over it. The wizard and the foes are a still picture.' } };
  static readonly choices: readonly { id: ClassicalChoices; says: string }[] = [
    { id: 'marked', says: 'Each choice has its small mark.' },
    { id: 'bare', says: 'A choice has no mark until it is lit. The first is lit as the page opens.' }];
  static View({ commit }: { commit: string }) {
    return <PageFrame.View kind="lookbook" className="lookbook colours sides classical"
      header={<p className="lb-kicker"><a href="lookbook/index.html">The lookbook</a> · classical · {commit}</p>}
      narrative={<>
        <h1>A classical look</h1>
        <p className="lb-lead">What is told and what one can do are set as one text, in the same letters and the same ink. The rows,
          their order and their number are the engine&apos;s, as in play. Each page is live: the arrows move the light, and Enter takes
          the lit line.</p>
        {ClassicalPage.scenes.map(scene => <section key={scene} id={scene}>
          <h2>{ClassicalSheet.shown[scene].name}</h2><p>{ClassicalSheet.shown[scene].says}</p>
          {ClassicalSheet.choices.map(c => <figure key={c.id}><figcaption>
            <a href={ClassicalPage.href(scene, c.id)}><b>{ClassicalSheet.shown[scene].name}, {c.id}.</b></a> {c.says}</figcaption>
            <div className="lb-pair">{ClassicalSheet.sizes.map(([w, h]) => <div key={w} className="lb-screen"
              style={{ '--w': w, '--h': h } as CSSProperties}>
              <iframe title={`${ClassicalSheet.shown[scene].name}, ${c.id}, ${w}`} src={ClassicalPage.href(scene, c.id)}
                width={w} height={h} loading="lazy" /></div>)}
            </div></figure>)}
        </section>)}
      </>} />;
  }
}
