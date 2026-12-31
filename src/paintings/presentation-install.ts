import { PresentationResources } from '../ports/presentation-resources';
import { CreaturePortraits } from './creature-portraits';
import { ItemPlates } from './item-plates';
import { PaintingsShown } from './paintings-shown';
import { Sittings } from './sittings';

// The painting side of the installed Westernesse presentation, given by the composition root's boot (Kyrie.boot,
// OR-8326). This module lives with the providers so the setting's canon installer does not gain an import cycle
// through them.
export class PresentationInstall {
  static install(): void {
    PaintingsShown.install();
    PresentationResources.provide({
      creaturePortraits: { face: PresentationInstall.face, of: PresentationInstall.creature },
      sittings: { painted: PresentationInstall.painted, of: PresentationInstall.sitting,
        band: PresentationInstall.band, ready: PresentationInstall.cast,
        written: PresentationInstall.written, given: PresentationInstall.hung },
      itemPlates: { of: PresentationInstall.item, kind: PresentationInstall.kind },
    });
  }
  static face(...args: Parameters<typeof CreaturePortraits.face>) { return CreaturePortraits.face(...args); }
  static creature(...args: Parameters<typeof CreaturePortraits.of>) { return CreaturePortraits.of(...args); }
  static painted(...args: Parameters<typeof Sittings.painted>) { return Sittings.painted(...args); }
  static sitting(...args: Parameters<typeof Sittings.of>) { return Sittings.of(...args); }
  static band(...args: Parameters<typeof Sittings.band>) { return Sittings.band(...args); }
  static cast(...args: Parameters<typeof Sittings.ready>) { return Sittings.ready(...args); }
  static written(...args: Parameters<typeof Sittings.written>) { return Sittings.written(...args); }
  static hung(...args: Parameters<typeof Sittings.given>) { Sittings.given(...args); }
  static item(...args: Parameters<typeof ItemPlates.of>) { return ItemPlates.of(...args); }
  static kind(...args: Parameters<typeof ItemPlates.kind>) { return ItemPlates.kind(...args); }
}
