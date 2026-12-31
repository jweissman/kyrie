import scenery from '../../data/paintings/scenery.json';
import { PresentationResources, type SceneryTable } from '../ports/presentation-resources';
import { CardFaces } from './card-faces';
import { CompanyPortraits } from './company-portraits';
import { CreaturePortraits } from './creature-portraits';
import { ItemPlates } from './item-plates';
import { Likeness } from './likeness';
import { Sittings } from './sittings';
import { Spread } from './spread';
import { Stances } from './stances';

// The painting side of the installed Westernesse presentation, given by the composition root's boot (Kyrie.boot,
// OR-8326). This module lives with the providers so the setting's canon installer does not gain an import cycle
// through them.
export class PresentationInstall {
  static install(): void {
    PresentationResources.provide({
      likeness: { ids: PresentationInstall.ids, src: PresentationInstall.src, portrait: PresentationInstall.portrait },
      companyPortraits: { said: PresentationInstall.said, member: PresentationInstall.member,
        stranger: PresentationInstall.stranger, faces: PresentationInstall.faces,
        spread: PresentationInstall.spread, together: PresentationInstall.together },
      creaturePortraits: { face: PresentationInstall.face, of: PresentationInstall.creature },
      sittings: { painted: PresentationInstall.painted, of: PresentationInstall.sitting,
        band: PresentationInstall.band, ready: PresentationInstall.cast,
        written: PresentationInstall.written, given: PresentationInstall.hung },
      itemPlates: { of: PresentationInstall.item, kind: PresentationInstall.kind },
      calling: PresentationInstall.calling,
      // Which painting for which kind of place (data/paintings/scenery.json).
      scenery: scenery as unknown as SceneryTable,
    });
  }
  static readonly ids = Likeness.ids;
  static calling(id: string) { return CardFaces.calling(id); }
  static src(id: string): string { return Likeness.src(id); }
  static portrait(id: string) { return Likeness.portrait(id); }
  static said(...args: Parameters<typeof CompanyPortraits.said>) { return CompanyPortraits.said(...args); }
  static member(...args: Parameters<typeof CompanyPortraits.member>) { return CompanyPortraits.member(...args); }
  static stranger(...args: Parameters<typeof CompanyPortraits.stranger>) { return CompanyPortraits.stranger(...args); }
  static faces(...args: Parameters<typeof CompanyPortraits.faces>) { return CompanyPortraits.faces(...args); }
  static spread(key: string) {
    const { by, ids } = Spread.drawn(key);
    return { by, company: ids.map(id => CompanyPortraits.sat(id)), called: ids.map(id => Spread.called(id)) };
  }
  static together(ids: readonly (string | undefined)[]) { return Stances.together(ids); }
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
