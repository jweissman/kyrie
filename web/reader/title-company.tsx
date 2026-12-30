import { useEffect, useState } from 'react';
import { PresentationResources, type Face, type TitleSpread } from '../../src/ports/presentation-resources';
import type { ReaderApp } from './reader-app';
import { Together } from './together';

// The company across the title (DR-537, OR-13383; the owner, 28 December: "try the party/character spread ... on the
// homepage ... left-to-right with their gazes going in a circle around the viewer"): a few of the setting's sitters
// behind the game's name, drawn by what draws the company in a fight and at the fire (Together). A picture and nothing
// else: it says nothing, takes no press, and the title stays the name and the ways in (DR-484). It is never waited
// for: the title is drawn first and whole, the likenesses are fetched after it, and only when every one of them has
// come do they fade in, once, moving nothing; where one does not come, the title is as it was. Who stands there is
// drawn once a visit, and kept while the page is up, so that a game left leads back to the same company.
type Stage = 'away' | 'coming' | 'here';
export class TitleCompany {
  // This visit's (the lookbook sets its own here, to show a draw it names).
  static visit: TitleSpread | undefined;
  private static come = false;
  static drawn(): TitleSpread {
    return TitleCompany.visit ??= PresentationResources.companyPortraits()
      .spread(crypto.getRandomValues(new Uint32Array(2)).join('-'));
  }
  // Who stood there, for the oracle to say: nobody until they have come.
  static stood(): TitleSpread | undefined { return TitleCompany.come ? TitleCompany.visit : undefined; }
  static View({ app }: { app: ReaderApp }) {
    const [stage, go] = useState<Stage>(TitleCompany.come ? 'here' : 'away');
    useEffect(() => {
      if (TitleCompany.come) { return; }
      let here = true, later: ReturnType<typeof setTimeout> | undefined;
      const fetch = () => void TitleCompany.fetched(TitleCompany.drawn().company).then(come => {
        if (!come || !here) { return; }
        TitleCompany.come = true; go('coming');
        app.engine.request({ kind: 'seen', sitters: TitleCompany.drawn().company.map(face => face.id) }).catch(() => undefined);
      });
      // Once the frame with the name and New Game on it has been painted.
      const frame = requestAnimationFrame(() => { later = setTimeout(fetch); });
      return () => { here = false; cancelAnimationFrame(frame); clearTimeout(later); };
    }, [app]);
    return stage === 'away' ? null : <TitleCompany.Standing company={TitleCompany.drawn().company} coming={stage === 'coming'} />;
  }
  static Standing({ company, coming }: { company: readonly Face[]; coming?: boolean }) {
    return <div className={`title-company${coming ? ' coming' : ''}`} aria-hidden="true">
      <Together.View company={company.map(face => ({ id: face.id, name: '', face }))} /></div>;
  }
  // Whether every one of them has come, ready to be drawn; nobody at all is nobody to stand there.
  static async fetched(company: readonly Face[],
    had: (src: string) => Promise<unknown> = TitleCompany.had): Promise<boolean> {
    const came = await Promise.all(company.map(face => had(face.figure ?? face.medium).then(() => true, () => false)));
    return came.length > 0 && came.every(Boolean);
  }
  private static had(this: void, src: string): Promise<void> {
    const img = new Image();
    img.src = src;
    return img.decode();
  }
}
