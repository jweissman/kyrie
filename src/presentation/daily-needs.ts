import { CompanyLodging } from './company-lodging';
import { Debts, type Debt } from './debts';
import type { Candidate } from './promotion';
import type { Screen } from './screen-types';
import type { Why } from './glance-types';
import { Laden, type Sale } from './laden';

// The day's needs met where they arise (DR-415; OR-11311: the owner on 25 December, "it's still not obvious how to eat
// or rest"). A company hungry or worn had been told so, and no row of the page said food nor a bed: the way to the
// shrine stood among the ways with a bed for its reason and none in its words, and a store that sold rations was
// "Talk to Levan". So where food is to be had is read beside where a bed is (CompanyLodging.needs), a row that meets
// the need is owed a place among the four while the need is real (Obligations' need), and its label says what for.
// want: what a way or a talk is led for, for its label; home: a bed of the company's own; sale: no need, but
// said in the same way, whoever would buy what the company carries (Laden); light: something to see by, sold there
// (LightSought); pay: coin owed to the company there (Debts); errand: a thing the aim wants first, sold where the gold
// goes, whose words AimErrand gives.
export type Want = 'bed' | 'food' | 'board' | 'home' | 'sale' | 'light' | 'pay' | 'errand';
interface Needs {
  hungry: boolean; weary: boolean; bed?: string; food?: string; bare?: true; home?: true; sale?: Sale; debt?: Debt;
}
export class DailyNeeds {
  private static readonly words: Record<Exclude<Want, 'sale' | 'pay' | 'errand'>, string> = { bed: 'a bed', food: 'food',
    board: 'a bed and supper', home: 'your own bed', light: 'a light' };
  // A way to where a light is sold, or the talk in which it is bought, led for that.
  static lit(c: Candidate): Candidate {
    return { ...c, want: 'light', ...c.kind === 'talk' ? {} : { label: `${c.label}, for ${this.words.light}` } };
  }
  // The way out toward a bed, led because the company is told to rest first, says so: "rest first" had stood over "Back
  // to the overflow", and nothing on the page was a rest or said where one was (OR-12833). short: a walk that ends
  // before the bed, as one step does.
  static toward(c: Candidate, short = !!c.exit): Candidate {
    if (c.want || !(c.exit || c.kind === 'travel')) { return c; }
    return { ...c, want: 'bed', label: `${c.label}, ${short ? 'toward' : 'for'} ${this.words.bed}` };
  }
  // What the way to a place is worth for them, and the words of it.
  static whys(place: string, needs: Pick<Needs, 'bed' | 'food' | 'sale' | 'debt'>): Why[] {
    return [...place === needs.bed ? ['night' as const] : [], ...place === needs.food ? ['hungry' as const] : [],
      ...place === needs.sale?.at ? ['spoils' as const] : [], ...place === needs.debt?.at ? ['owed' as const] : []];
  }
  static notes(place: string, needs: Parameters<typeof CompanyLodging.toBed>[0] & Pick<Needs, 'bed' | 'bare' | 'sale' | 'debt'>):
    Partial<Record<Why, string>> {
    const night = CompanyLodging.toBed(needs), coin = place === needs.sale?.at && Laden.said(needs.sale);
    return { night, hungry: place === needs.bed ? night
      : needs.bare ? 'you have none with you' : 'you are hungry', ...coin ? { spoils: coin, advance: coin } : {},
      ...place === needs.debt?.at ? { owed: `${needs.debt.coin} coin` } : {} };
  }
  // Whether a row led for a need meets one that is real (hungry, or weary), or is the company's own bed, in its own
  // room: owed a place among the four (Obligations), and never for the night alone, which is no want.
  // A way so led is called by the need: "To the shrine of Lugh, for a bed", its reason beside it saying the bed no
  // more ("against weariness"), and "for food" with no reason beside it (it had said "you are hungry" as well). By
  // night alone, or hurt, one led for the bed and for nothing the aim followed asks is called by it too. A talk is
  // called by it where it is led (asked).
  static wanted(c: Candidate, needs: Needs & Parameters<typeof CompanyLodging.toBed>[0], purpose: readonly Why[]):
    Candidate {
    const bed = c.whys.includes('night'), food = c.whys.includes('hungry'), own = c.does === 'sleep_own_room';
    const { sale, debt } = needs, way = ['way', 'travel'].includes(c.kind);
    // One the aim goes by for something else keeps its own words.
    if (debt && way && !bed && !food && c.whys.includes('owed') && !c.whys.some(w => purpose.includes(w))) {
      return { ...c, want: 'pay', label: Debts.label(c.label, debt) };
    }
    if (sale && way && !bed && !food && c.whys.includes('spoils') && (sale.short || !c.whys.some(w => purpose.includes(w)))) {
      return { ...c, want: 'sale', label: Laden.label(c.label, sale) };
    }
    if (!own && !bed && !food && !c.whys.includes('exposed')) { return c; }
    const real = needs.hungry || needs.weary, need = real || own ? { need: true as const } : {};
    const talk = c.kind === 'talk', goes = way && (real || !c.whys.some(w => purpose.includes(w)));
    if (!(bed || food) || !(talk || goes)) { return { ...c, ...need }; }
    const want = !bed ? 'food' : needs.home && !talk ? 'home' : needs.hungry ? 'board' : 'bed';
    if (talk) { return { ...c, want, ...need }; }
    const beside = CompanyLodging.beside(needs), { night, hungry, ...notes } = c.notes ?? {};
    return { ...c, want, label: `${c.label}, for ${this.words[want]}`, ...need,
      notes: { ...notes, ...night ? { night: beside } : {}, ...hungry && bed ? { hungry: beside } : {} } };
  }
  // A row's words as it is led. "Talk to Samwise about a bed": still a talk (OR-9890), the bed a row in it. Only of one
  // led for the bed or the food; or, the need real, for anything but a healing: beside someone down the priestess is
  // gone to for her dressing, and "about a bed" had been said of it (test/small/care-here).
  static asked(c: Candidate): { label: string; want?: Want } {
    const { night, hungry, hurt, dark } = c.leaves ?? {}, met = !!c.for && [night, hungry, dark].includes(c.for);
    if (!c.want || (c.kind === 'talk' && !met && !(c.need && c.for !== hurt))) { return { label: c.label }; }
    const { want } = c, about = c.kind === 'talk' && want !== 'sale' && want !== 'pay' && want !== 'errand' ? this.words[want] : undefined;
    return { want, label: about ? `${c.label} about ${about}` : c.label };
  }
  // The label's need, to be kept where the label is made shorter (RowDepth): what it is led for, and the rest of it.
  // A sale is no need: there the way keeps its name, and the sale is said beside it (OR-12757). Coin owed is kept,
  // being all that marks the way: "Go to claim 11 coin" (OR-12256).
  static parted(title: string): { head: string; tail: string; alone?: string } | undefined {
    const m = this.tail.exec(title);
    return m ? { head: m[1]!, tail: m[2]!, ...m[3] ? { alone: `Go for ${m[3]}` }
      : m[4] ? { alone: `Ask about ${m[4]}` } : m[6] ? { alone: `Go ${m[6]}` } : {} } : undefined;
  }
  private static readonly tail = (all => new RegExp(`^(.+?)(, (?:for|toward) (${all})| about (${all})|, to sell (.+)|, (to claim .+))$`))(
    Object.values(DailyNeeds.words).join('|'));
  // The journey back to the town, where nothing nearer feeds the company (Itineraries.bed lays it).
  static journey(screen: Screen, needs: Needs): Candidate[] {
    const d = needs.food ? (screen.destinations ?? []).find(x => x.id === needs.food) : undefined;
    return d ? [{ choice: `travel:${d.id}`, command: `travel:${d.id}`, kind: 'travel', order: 0, minutes: d.minutes,
      label: `Set out for ${d.name}`, marks: [], whys: ['hungry', ...needs.weary ? ['night' as const] : []] }] : [];
  }
}
