import type { CSSProperties } from 'react';
import { PageFrame } from '../reader/page-frame';
import { ClassicalPage, type ClassicalChoices, type ClassicalScene } from './classical-page';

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
  // The hard cases, in the marked look: each what it asks of the look, and the windows it is drawn in.
  static readonly hard: readonly { scene: ClassicalScene; name: string; says: string;
    sizes?: readonly (readonly [number, number])[] }[] = [
      { scene: 'long', name: 'A long telling', says: 'The band goes up, the choices standing still on its foot, and leaves '
        + 'the painting a third of the window at the least. What is more is told after it, at a press, broken between two '
        + 'sentences. Once the reader turns to the choices it settles to three lines.' },
      { scene: 'lead', name: 'The aim’s gold and two colours', says: 'With marks nothing is lit as the page opens, so the '
        + 'gold is the only thing to stand out; the light is a ground under the line, and the lead is a mark.' },
      { scene: 'shut', name: 'A line that wraps and one that is shut', says: 'A line goes on further in. What is shut is '
        + 'dimmer, its reason after it.' },
      { scene: 'answer', name: 'A long answer', says: 'What was said goes by in its own lines; the choices stay in view.' },
      { scene: 'lead', name: 'A low window', says: 'The painting has what the band leaves; on a phone on its side the words '
        + 'and the choices are beside it.', sizes: [[1280, 480], [844, 390]] },
      { scene: 'lead', name: 'A wide window', says: 'The band’s two columns stay as wide, in the middle.', sizes: [[1920, 1080]] }];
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
            <ClassicalSheet.Screens name={`${ClassicalSheet.shown[scene].name}, ${c.id}`} src={ClassicalPage.href(scene, c.id)}
              sizes={ClassicalSheet.sizes} /></figure>)}
        </section>)}
        <section id="hard"><h2>The hard cases</h2>
          {ClassicalSheet.hard.map(h => <figure key={h.name}><figcaption><b>{h.name}.</b> {h.says}</figcaption>
            <ClassicalSheet.Screens name={h.name} src={ClassicalPage.href(h.scene, 'marked')}
              sizes={h.sizes ?? ClassicalSheet.sizes} /></figure>)}
        </section>
      </>} />;
  }
  static Screens({ name, src, sizes }: { name: string; src: string; sizes: readonly (readonly [number, number])[] }) {
    return <div className="lb-pair" style={{ gridTemplateColumns: sizes.map(([w]) => `${w}fr`).join(' ') }}>
      {sizes.map(([w, h]) => <div key={w} className="lb-screen" style={{ '--w': w, '--h': h } as CSSProperties}>
        <iframe title={`${name}, ${w}`} src={src} width={w} height={h} loading="lazy" /></div>)}</div>;
  }
}
