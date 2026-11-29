// The setting gives the page its parts, as the game's own page has them (reader-main.tsx).
import '../../src/canon/setting-install';
import '../../src/paintings/presentation-install';
import { useLayoutEffect, type ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import type { LookbookRowSet } from './lookbook-app';
import { Specimens } from './specimens';
import type { Specimen } from './specimen';
import { LookbookRegions } from './regions';
import { ZxConsole } from '../reader/spectrum/zx-console';
import rows from './rows.generated.json';

// A specimen's page (specimen.html#<id>/<client>/<variant>[/outline]): the one thing drawn, by the game's component
// from the lookbook's rows, filling the page it is given (a frame at the size of the lookbook's frame for it, an
// element at its own height), its regions outlined where asked; and its height told to the lookbook around it.
class SpecimenMain {
  static start() {
    const el = document.getElementById('specimen'), at = Specimens.read(location.hash), s = Specimens.find(at.id);
    if (!el) { return; }
    // The title as it stands once its studio's mark has played (TitlePage: seen this session), and the Spectrum's once
    // its console has booted.
    try { sessionStorage.setItem('kyrie.ident', '1'); } catch { /* no storage: the mark plays */ }
    ZxConsole.booted = true;
    document.documentElement.dataset.specimen = at.id;
    document.documentElement.dataset.dress = at.dress;
    const draw = s?.draw[at.dress];
    if (!s || !draw) { el.textContent = s?.apart?.[at.dress] ?? 'No such specimen.'; return; }
    const node = draw(rows as unknown as LookbookRowSet, { ...at.variant ? { variant: at.variant } : {},
      told: SpecimenMain.quiet });
    createRoot(el).render(<SpecimenMain.Page specimen={s} variant={at.variant} outline={at.outline}>{node}
    </SpecimenMain.Page>);
  }
  private static quiet(): void { /* drawn once */ }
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
    return <>{children}</>;
  }
}
SpecimenMain.start();
