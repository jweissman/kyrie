// Kyrie booted before anything is asked of it: the setting gives the page its parts (web/page-boot.ts).
import '../page-boot';
import { useLayoutEffect, type ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import type { LookbookRowSet } from './lookbook-app';
import { EmberLoop } from '../reader/ember-loop';
import type { WayId } from '../reader/ember-way';
import { TitleCompany } from '../reader/title-company';
import { CompanyPage } from './company-page';
import { EmbersInstrument } from './embers-instrument';
import { Hands } from './hands';
import { Specimens } from './specimens';
import type { Specimen } from './specimen';
import { LookbookRegions } from './regions';
import { TemplateSheet } from './template-sheet';
import { RowsSheet } from './rows-sheet';
import { ClassicalPage } from './classical-page';
import { FightGoesOnPage } from './fight-goes-on-page';
import rows from './rows.generated.json';

// A specimen's page (specimen.html#<id>/<client>/<variant>[/outline]): the one thing drawn, by the game's component
// from the lookbook's rows, filling the page it is given (a frame at the size of the lookbook's frame for it, an
// element at its own height, an instrument the whole window under the sets it may be tried with), its regions
// outlined where asked; and its height told to the lookbook around it.
class SpecimenMain {
  static start() {
    const el = document.getElementById('specimen'), at = Specimens.read(location.hash), s = Specimens.find(at.id);
    if (!el) { return; }
    // The title as it stands once its studio's stab has played (TitlePage: seen this session).
    try { sessionStorage.setItem('kyrie.ident', '1'); } catch { /* no storage: the mark plays */ }
    document.documentElement.dataset.specimen = at.id;
    document.documentElement.dataset.dress = at.dress;
    if (s) { document.documentElement.dataset.kind = s.kind; }
    // Another set asked for (the address's hash alone changed): the page begun again with it, nothing kept.
    window.addEventListener('hashchange', () => location.reload());
    Hands.dress(document.documentElement, at.hand);
    if (at.exchanged) { document.documentElement.dataset.sides = 'exchanged'; }
    if (at.motion) { SpecimenMain.move(at.motion); }
    if (at.company) { TitleCompany.visit = CompanyPage.faces(at.company); }
    const draw = s?.draw[at.dress];
    if (!s || !draw) { el.textContent = s?.apart?.[at.dress] ?? 'No such specimen.'; return; }
    const node = draw(rows as unknown as LookbookRowSet, { ...at.variant ? { variant: at.variant } : {},
      told: SpecimenMain.quiet });
    createRoot(el).render(<SpecimenMain.Page specimen={s} variant={at.variant} outline={at.outline}>{node}
    </SpecimenMain.Page>);
  }
  private static quiet(): void { /* drawn once */ }
  // A page's embers given a motion of the lookbook's, after the fire has been seen for a beat (the embers' trial).
  private static move(motion: WayId) {
    document.documentElement.dataset.embers = motion;
    const figure = (rows as unknown as LookbookRowSet).making.catalog.signs[0]?.stars ?? [];
    window.setTimeout(() => EmberLoop.move(motion, figure), EmbersInstrument.beat);
  }
  static Page({ specimen, variant, outline, children }: { specimen: Specimen; variant?: string; outline: boolean;
    children: ReactNode }) {
    useLayoutEffect(() => {
      specimen.after?.(document, variant);
      // Once its paintings and faces are in (a region's box is its laid-out size).
      const done = () => {
        if (outline) { LookbookRegions.draw(document); }
        parent.postMessage({ lookbook: location.hash, height: document.documentElement.scrollHeight }, '*');
        document.documentElement.dataset.drawn = 'true';
      };
      const later = window.setTimeout(done, 600);
      return () => window.clearTimeout(later);
    }, []);
    return <>{specimen.kind === 'instrument' && <SpecimenMain.Sets specimen={specimen} variant={variant} />}{children}</>;
  }
  // The sets an instrument may be tried with, a link each, the one drawn marked: the lookbook's own, and no control
  // of the game's.
  static Sets({ specimen: s, variant }: { specimen: Specimen; variant?: string }) {
    const at = variant ?? s.variants?.[0]?.id;
    return <nav className="lookbook-sets" aria-label={`${s.title}: the sets`}>
      <b>{s.title}</b>
      {s.variants?.map(v => <a key={v.id} href={Specimens.href(s, 'mono', v.id)}
        {...v.id === at ? { 'aria-current': 'true' as const } : {}}>{v.title}</a>)}
    </nav>;
  }
}
SpecimenMain.start();
// The template's own page (template.html) is measured by the same script, where it is the page; and the menu's row is
// drawn by it at each density (rows.html), and a page in the classical look (classical-page.html), and a fight that goes on by itself
// (fight-goes-on.html).
TemplateSheet.start();
RowsSheet.start(rows as unknown as LookbookRowSet);
ClassicalPage.start(rows as unknown as LookbookRowSet);
FightGoesOnPage.start();
