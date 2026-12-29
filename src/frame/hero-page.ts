import type { Choice } from '../presentation/choice-list';
import type { MemberRow, Screen } from '../presentation/screen-types';
import type { View } from './menu-model';
import { RowDepth } from './row-depth';
import { SheetApart } from './sheet-apart';
import { Heroes, type HeroShown } from '../presentation/hero-shown';

// The display page of one of the company, opened by Your character (DR-377; the owner, 28 December: "a nice
// presentation or 'display' version of the character", the backstage kept for "reconfiguration"): who they are, and
// what can be turned to from it: the sheet where their gear and their skills are changed, a rehearsal, and back to the
// place. The rows are the engine's, for every client that draws the page; one that draws no page of it opens the sheet
// for it (HeroPage.sheet), whose own rail is the company's (SheetPage.rail).
// rail: the others of the company, in its order, each turned to where they are drawn and never by a row (OR-13514; the
// owner, 29 December: "smaller (and respond to being clicked on …)").
export interface HeroAsked { member: string; hero: HeroShown; rows: Choice[]; rail: Choice[] }
export class HeroPage {
  static readonly view = 'hero';
  static readonly change = 'hero:change';
  static readonly back = 'hero:back';
  // By the act it leads to, on the sheet as here: "Gather the company" promised companions to one who had none
  // (the blind reader, OR-12536).
  static readonly rehearse = 'Rehearse a fight';
  static of(screen: Pick<Screen, 'party'>, member?: string): HeroAsked | undefined {
    const at = Math.max(0, screen.party.findIndex(m => m.id === member)), m = screen.party[at];
    const hero = m && Heroes.member(m);
    if (!hero) { return undefined; }
    return { member: m.id, hero, rail: this.others(screen, m), rows: [this.changing(m),
      ...screen.party.some(p => p.hp > 0) ? [{ id: 'hero:company',
        label: this.rehearse, tone: 'company' as const, command: `view:company:${m.id}#${SheetApart.page(SheetApart.rehearsal)}` }] : [],
      { id: this.back, label: 'Back', tone: 'company', command: 'view:here' }] };
  }
  // Each by the one name there is room for at their feet, but where two of them share it.
  private static others({ party }: Pick<Screen, 'party'>, shown: MemberRow): Choice[] {
    const all = party.map(p => RowDepth.given(p.name));
    return party.map((p, i): Choice => ({ id: p.id, note: p.line, tone: 'company', command: `view:hero:${p.id}`,
      label: all.some((name, k) => k !== i && name === all[i]) ? p.name : all[i]! })).filter(c => c.id !== shown.id);
  }
  // Where a level's development waits to be spent, said beside the row that opens the page it is spent on.
  private static changing(m: MemberRow): Choice {
    const left = m.development?.left ?? 0;
    return { id: this.change, label: 'Change gear and skills', tone: 'company', command: `view:company:${m.id}`,
      ...left ? { note: left === 1 ? 'a development to spend' : `${left} developments to spend` } : {} };
  }
  // The view a client with no page of the hero draws for it.
  static sheet(view: View): View { return view === this.view ? 'company' : view; }
}
