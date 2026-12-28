import type { Choice } from '../presentation/choice-list';
import type { MemberRow, Screen } from '../presentation/screen-types';
import type { View } from './menu-model';
import { SheetApart } from './sheet-apart';
import { Heroes, type HeroShown } from '../presentation/hero-shown';

// The display page of one of the company, opened by Your character (DR-377; the owner, 28 December: "a nice
// presentation or 'display' version of the character", the backstage kept for "reconfiguration"): who they are, and
// what can be turned to from it: the sheet where their gear and their skills are changed, the next of the company
// where there is one, and back to the place. The rows are the engine's, for every client that draws the page; one
// that draws no page of it opens the sheet for it (HeroPage.sheet).
export interface HeroAsked { member: string; hero: HeroShown; rows: Choice[] }
export class HeroPage {
  static readonly view = 'hero';
  static readonly change = 'hero:change';
  static readonly back = 'hero:back';
  // By the act it leads to, on the sheet as here: "Gather the company" promised companions to one who had none
  // (the blind reader, OR-12536).
  static readonly rehearse = 'Rehearse a fight';
  static of(screen: Pick<Screen, 'party'>, member?: string): HeroAsked | undefined {
    const at = Math.max(0, screen.party.findIndex(m => m.id === member)), m = screen.party[at];
    const hero = m && Heroes.member(m), next = screen.party[(at + 1) % screen.party.length];
    if (!hero) { return undefined; }
    return { member: m.id, hero, rows: [this.changing(m),
      ...next && next.id !== m.id ? [{ id: `hero:${next.id}`, label: `Turn to ${next.name}`, note: next.line,
        tone: 'company' as const, command: `view:hero:${next.id}` }] : [],
      ...screen.party.some(p => p.hp > 0) ? [{ id: 'hero:company',
        label: this.rehearse, tone: 'company' as const, command: `view:company:${m.id}#${SheetApart.page(SheetApart.rehearsal)}` }] : [],
      { id: this.back, label: 'Back', tone: 'company', command: 'view:here' }] };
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
