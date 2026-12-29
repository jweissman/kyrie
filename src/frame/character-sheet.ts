import { ChoiceList, type Choice, type Section } from '../presentation/choice-list';
import type { Screen } from '../presentation/screen-types';
import { SheetFacts } from './sheet-facts';

// One of the company's own page, as the frame holds it (SheetTree.books, OR-2062): moved out of the page's menu
// (the page's own menu builder had worked it out from the screen, the page's view and the member it showed).
export class CharacterSheet {
  // The character: who in the company is shown (when there is more than one), the development they have to spend,
  // each way of spending it said with what it is, and whatever else can be done with them.
  static readonly development = /^(raise_quality|learn_skill)\(/;
  // A choice that spends a development, or opens only ways of spending one (Advance › Take up a skill).
  private static develops(c: Choice): boolean {
    return this.development.test(c.command ?? '') || (!!c.children?.length && c.children.every(k => this.develops(k)));
  }
  // The character's page whole (OR-1492: the backstage is your character): their sheet's sections, then what they
  // carry, each thing with what can be done with it, and the company's tending. pack: the pack as it is laid already.
  static carried(screen: Screen, member?: string, pack = ChoiceList.pack(screen)): Section[] {
    const m = screen.party.find(x => x.id === member) ?? screen.party[0];
    return [...this.character(screen, member), ...pack
      .filter(s => s.id === `pack:${m?.id ?? ''}` || s.id === 'tend')];
  }
  static character(screen: Screen, member?: string): Section[] {
    const m = screen.party.find(x => x.id === member) ?? screen.party[0];
    if (!m) { return []; }
    const all = ChoiceList.party({ ...screen, party: [m] })[0]?.choices[0]?.children ?? [];
    const prepare = all.find(c => c.label === 'Prepare spells'), others = all.filter(c => c !== prepare);
    const development = (m.development?.options ?? []).filter(o => o.command).map(o => ({ id: `dev:${o.command!}`,
      label: o.kind === 'quality' ? `Raise ${o.name}` : `Take up ${o.name}`, tone: 'member' as const, command: o.command,
      about: SheetFacts.develops(o) }));
    return [
      ...screen.party.length > 1 ? [{ id: 'members', title: 'The company', tone: 'member' as const, glyph: '☺',
        choices: screen.party.map(x => ({ id: x.id, label: x.name, tone: 'member' as const, note: `${x.line} · level ${x.level}` })) }] : [],
      ...development.length ? [{ id: 'development', title: 'Development', tone: 'member' as const, glyph: '+',
        choices: development }] : [],
      ...prepare?.children?.length ? [{ id: 'prepare', title: 'Prepared today', tone: 'spell' as const, glyph: '✦',
        choices: prepare.children }] : [],
      { id: 'acts', title: 'What can be done', tone: 'member' as const, glyph: '·',
        choices: others.filter(c => !this.develops(c)) }];
  }
}
