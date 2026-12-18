import type { Act, Screen } from '../presentation/screen-types';
import { Content } from '../content';
import { Conditions } from '../ports/conditions';

// Which of a member's acts give the company light: a spell whose effect lays a condition that grants it (Light).
// Marked as the screen is built, so that the page can offer it in the dark without reading the catalogs (a mage in a
// dark room had Light prepared and could cast it only from the pack: the play-structure investigation's PT-06).
export class Illumination {
  static mark(acts: Act[]): Act[] { return acts.map(a => this.gives(a) ? { ...a, light: true } : a); }
  // Whether the company can make a light where it stands: a light it carries that can be lit, or a spell of light it
  // can cast. In the dark, a company that can is told only that it is dark, its lighting acts below; one that cannot,
  // where a light is had (the second blind playtest: "You have no light… a torch or a candle is a coin" was said to a
  // company carrying a torch, a candle and Light).
  static kindles(screen: Pick<Screen, 'items' | 'party'>): boolean {
    return screen.items.some(i => !!i.light && i.acts.some(a => !a.disabled))
      || screen.party.some(m => m.acts.some(a => !!a.light && !a.disabled));
  }
  private static gives(a: Act): boolean {
    const act = a.does === 'field_spell' ? a : a.children?.[0];
    const technique = act?.does === 'field_spell' ? act.binds?.technique : undefined;
    const ability = technique ? Content.abilities.find(x => x.id === technique) : undefined;
    return !!ability?.effects.some(e => e.kind === 'apply'
      && !!Conditions.of(e.status)?.grants?.includes('light'));
  }
}
