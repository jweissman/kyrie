import type { ConditionInstance } from '../creature';
import { Conditions } from '../ports/conditions';
import { Emblems } from './emblems';
import { MechanicsText } from './mechanics-text';
import { Signs } from './signs';

// What someone in a fight is under, as their card shows it (OR-11335, DR-425; the owner, 25 December: "if you have a
// condition, it should be right there on your card as a glyph with a pip holding the number of turns"): each condition
// once, its glyph, how many of its holder's turns it has left where a fight counts them down, and what is said of it
// where it is pointed at or held. Every client draws these rows: a page the glyph and the pip, the Spectrum and the
// terminal its name and the number (ConditionMarks.brief).
export interface ConditionMark {
  id: string; name: string;
  // The emblem it is drawn by (data/paintings/emblems.json, its set of conditions).
  glyph: string;
  // It helps whoever is under it; one that hurts or binds them says nothing here.
  helps?: true;
  turns?: number;
  // Of a dance, the steps of its figure so far, in order ("a flourish", "a guard"): shown with its mark, or under its
  // holder's name, as another's count is.
  steps?: string[];
  // Its name, its turns left and what it does: "Bleeding, 3 turns left: takes 1d2 (1–2) bleed damage each turn."
  said: string;
}
type Worn = Pick<ConditionInstance, 'id' | 'remaining' | 'clock' | 'steps'>;
export class ConditionMarks {
  // Past this a count is a stand-in for as long as it holds (the high ground's hundred), and is no count to a player.
  private static readonly most = 99;
  // One laid twice under one name (a wound's bleeding and a blade's) is shown once, by the longer of the two; a place's
  // law is everyone's and is told once for the fight, not worn by each.
  static of(worn: readonly Worn[], actor?: Record<string, number>): ConditionMark[] {
    const kept = new Map<string, Worn>();
    for (const c of worn) {
      const name = Conditions.name(c.id), was = kept.get(name);
      if (Conditions.law(c.id) || was && this.left(was) >= this.left(c)) { continue; }
      kept.set(name, c);
    }
    // Those that hurt first: where there is room for few, they are the ones read. A dance last, with room of its own.
    return [...kept].sort(([, a], [, b]) => this.place(a) - this.place(b)).map(([name, c]) => {
      const id = Conditions.resolve(c.id), left = this.left(c), turns = Number.isFinite(left) ? left : undefined;
      const steps = this.steps(c);
      return { id, name, glyph: this.glyph(id), ...Conditions.helps(id) ? { helps: true as const } : {},
        ...turns === undefined ? {} : { turns }, ...steps ? { steps } : {},
        said: this.said(id, { name, turns, steps, actor }) };
    });
  }
  private static place(c: Worn): number { return this.steps(c) ? 2 : Number(Conditions.helps(c.id)); }
  // The steps of the figure so far, by name, of a condition that is a dance (Figures); of any other, nothing.
  static steps({ id, steps = [] }: Pick<Worn, 'id' | 'steps'>): string[] | undefined {
    const dance = Conditions.of(id)?.dance;
    return dance && steps.map(s => dance.steps.find(d => d.id === s)!.name);
  }
  // In a few letters, where a client writes it out: "Bleeding 3"; "The dance: a flourish, a guard".
  static brief({ name, turns, steps }: Pick<ConditionMark, 'name' | 'turns' | 'steps'>): string {
    return steps?.length ? `${name}: ${steps.join(', ')}` : turns === undefined ? name : `${name} ${turns}`;
  }
  // The same under its sign, for a client drawn in text: "♦ Bleeding 3".
  static signed(mark: ConditionMark): string {
    return [Signs.emblem(mark.glyph), this.brief(mark)].filter(Boolean).join(' ');
  }
  // The turns it has left of those a fight counts down (Battle.round, Effects.advance); one that lasts by the world's
  // clock, or until it is taken off, has no end a fight comes to.
  private static left({ clock, remaining }: Worn): number {
    return clock === 'world-time' || clock === 'until-removed' || remaining > this.most ? Infinity : remaining;
  }
  private static said(id: string, { name, turns, steps, actor }: { name: string; turns: number | undefined;
    steps: string[] | undefined; actor: Record<string, number> | undefined }): string {
    const left = steps?.length ? `, so far ${steps.join(', then ')}` : turns === undefined ? '' : `, ${turns} ${turns === 1 ? 'turn' : 'turns'} left`;
    const told = MechanicsText.condition(id, actor)?.slice(Conditions.name(id).length);
    return `${name}${left}${told ?? '.'}`;
  }
  // Its own emblem, or where none is drawn for it, one of three by what it is to whoever is under it.
  private static glyph(id: string): string {
    const kinds = Emblems.sets.conditions?.kinds ?? {};
    return Object.keys(kinds).find(glyph => kinds[glyph]!.includes(id))
      ?? ({ help: 'worn_lifted', hurt: 'worn_lowered', neutral: 'worn_marked' } as const)[Conditions.tone(id)];
  }
}
