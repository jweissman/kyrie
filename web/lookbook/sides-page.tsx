import type { CSSProperties } from 'react';
import { PageFrame } from '../reader/page-frame';
import { Specimens } from './specimens';

// The sides exchanged, a trial (OR-11337, DR-425; the owner, 25 December: "we _could_ experiment with the opposite flow
// (normal resting scene menu on the _left_, and _combat's_ on the rhs)"): the resting scene and a fight at a desk's
// width, each as it stands and with its menu on the other side, drawn by the game's own page from the one set of rows.
// The other dress is the lookbook's own sheet's (lookbook.css) and is reached from here alone: the game has no switch
// for it (DR-234). A phone has one column, and nothing there to exchange.
export class SidesPage {
  static readonly shown = [
    { id: 'scene', name: 'A place at rest', stands: 'The menu at the right, the painting and who is here at the left.',
      other: 'The menu at the left, the painting and who is here at the right.' },
    { id: 'fight', name: 'A fight', stands: 'The orders at the left, the foes at the right edge.',
      other: 'The orders at the right, the foes at the left edge.' }] as const;
  static View({ commit }: { commit: string }) {
    return <PageFrame.View kind="lookbook" className="lookbook colours sides"
      header={<p className="lb-kicker"><a href="lookbook/index.html">The lookbook</a> · sides · {commit}</p>}
      narrative={<>
        <h1>The sides exchanged</h1>
        <p className="lb-lead">Where the menu stands, tried both ways. As the game is, going from a place at rest into a
          fight takes the menu from the right to the left; exchanged, from the left to the right. A place as it stands and
          a fight exchanged would keep it at the right throughout, in one column.</p>
        {SidesPage.shown.map(({ id, name, stands, other }) => { const s = Specimens.find(id)!; return <section key={id} id={id}>
          <h2>{name}</h2>
          <SidesPage.Screen title={`${name}, as it stands`} says={stands} src={Specimens.href(s, 'mono')} />
          <SidesPage.Screen title={`${name}, exchanged`} says={other} src={Specimens.exchanged(s)} />
        </section>; })}
      </>} />;
  }
  private static Screen({ title, says, src }: { title: string; says: string; src: string }) {
    return <figure><figcaption><b>{title}.</b> {says}</figcaption>
      <div className="lb-screen lb-desk" style={{ '--w': 1280, '--h': 800 } as CSSProperties}>
        <iframe src={src} title={title} width={1280} height={800} loading="lazy" /></div></figure>;
  }
}
