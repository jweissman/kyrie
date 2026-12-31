import scenery from '../../data/paintings/scenery.json';
import { PresentationResources, type SceneryTable } from '../ports/presentation-resources';
import { CardFaces } from './card-faces';
import { CompanyPortraits } from './company-portraits';
import { Likeness } from './likeness';
import { Spread } from './spread';
import { Stances } from './stances';

// The paintings a page asks for itself, with no engine to ask: a likeness by its name, the company across the title
// and how one stands together, a calling's emblem, and the painting of a kind of place. None of them reads the canon
// (SettingShown, OR-14085).
export class PaintingsShown {
  static install(): void {
    PresentationResources.provide({
      likeness: { ids: PaintingsShown.ids, src: PaintingsShown.src, portrait: PaintingsShown.portrait },
      companyPortraits: { said: PaintingsShown.said, member: PaintingsShown.member,
        stranger: PaintingsShown.stranger, faces: PaintingsShown.faces,
        spread: PaintingsShown.spread, together: PaintingsShown.together },
      calling: PaintingsShown.calling,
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
}
