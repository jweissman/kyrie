import { CompanyLodging } from './company-lodging';
import type { Candidate } from './promotion';
import type { Screen } from './screen-types';
import type { Why } from './glance-types';

// The day's needs met where they arise (DR-415; OR-11311: the owner on 25 December, "it's still not obvious how to eat
// or rest"). A company hungry or worn had been told so, and no row of the page said food nor a bed: the way to the
// shrine stood among the ways with a bed for its reason and none in its words, and a store that sold rations was
// "Talk to Levan". So where food is to be had is read beside where a bed is (CompanyLodging.needs), a row that meets
// the need is owed a place among the four while the need is real (Obligations' need), and its label says what for.
// want: what a way or a talk is led for, for its label; home: a bed of the company's own.
export type Want = 'bed' | 'food' | 'board' | 'home';
interface Needs { hungry: boolean; weary: boolean; bed?: string; food?: string; home?: true }
export class DailyNeeds {
  private static readonly words: Record<Want, string> = { bed: 'a bed', food: 'food', board: 'a bed and supper',
    home: 'your own bed' };
  // What the way to a place is worth for them, and the words of it.
  static whys(place: string, needs: Pick<Needs, 'bed' | 'food'>): Why[] {
    return [...place === needs.bed ? ['night' as const] : [], ...place === needs.food ? ['hungry' as const] : []];
  }
  static notes(place: string, needs: Parameters<typeof CompanyLodging.toBed>[0] & { bed?: string }):
    { night: string; hungry: string } {
    const night = CompanyLodging.toBed(needs);
    return { night, hungry: place === needs.bed ? night : 'you are hungry' };
  }
  // Whether a row led for a need meets one that is real (hungry, or weary), or is the company's own bed, in its own
  // room: owed a place among the four (Obligations), and never for the night alone, which is no want.
  // A way or a talk so led is called by the need. By night alone, or hurt, one led for the bed and for nothing the
  // aim followed asks is called by it too.
  static wanted(c: Candidate, needs: Needs, purpose: readonly Why[]): Candidate {
    const bed = c.whys.includes('night'), food = c.whys.includes('hungry'), own = c.does === 'sleep_own_room';
    if (!own && !bed && !food && !c.whys.includes('exposed')) { return c; }
    const real = needs.hungry || needs.weary, goes = ['way', 'travel', 'talk'].includes(c.kind) && (bed || food);
    const want = !goes || !(real || !c.whys.some(w => purpose.includes(w))) ? undefined
      : bed ? needs.home && c.kind !== 'talk' ? 'home' : needs.hungry ? 'board' : 'bed' : 'food';
    return { ...c, ...want ? { want, label: this.said(c.label, want) } : {},
      ...want ? { notes: { ...c.notes, ...this.once(c, 'night'), ...this.once(c, 'hungry') } } : {},
      ...real || own ? { need: true as const } : {} };
  }
  // The reason beside a row whose label says the bed says it no more: "To the shrine of Lugh, for a bed", "against
  // weariness".
  private static once(c: Candidate, why: 'night' | 'hungry'): Candidate['notes'] {
    const note = c.notes?.[why];
    return note ? { [why]: note.replace(/^a bed,? /, '') } : {};
  }
  // "To the shrine of Lugh, for a bed"; "Talk to Samwise about a bed": still a talk (OR-9890), the bed a row in it.
  // Said once, of a label that says it already.
  static said(label: string, want: Want): string {
    if (this.tail.test(label)) { return label; }
    return `${label}${/^Talk to /.test(label) ? ' about' : ', for'} ${this.words[want]}`;
  }
  // The label's need, to be kept where the label is made shorter (RowDepth): what it is led for, and the rest of it.
  static parted(title: string): { head: string; tail: string; alone: string } | undefined {
    const m = this.tail.exec(title);
    return m ? { head: m[1]!, tail: m[2]!, alone: m[3] ? `Go for ${m[3]}` : `Ask about ${m[4]!}` } : undefined;
  }
  private static readonly tail = (all => new RegExp(`^(.+?)(, for (${all})| about (${all}))$`))(
    Object.values(DailyNeeds.words).join('|'));
  // The journey back to the town, where nothing nearer feeds the company (Itineraries.bed lays it).
  static journey(screen: Screen, needs: Needs): Candidate[] {
    const d = needs.food ? (screen.destinations ?? []).find(x => x.id === needs.food) : undefined;
    return d ? [{ choice: `travel:${d.id}`, command: `travel:${d.id}`, kind: 'travel', order: 0, minutes: d.minutes,
      label: `Set out for ${d.name}`, marks: [], whys: ['hungry', ...needs.weary ? ['night' as const] : []] }] : [];
  }
}
