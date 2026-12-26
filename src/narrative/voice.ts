import { VoiceWords, type Speaking } from 'kyr-lang';
import { PresentationResources } from '../ports/presentation-resources';
export type { Speaking } from 'kyr-lang';

// One line of a voice table: what is said or told, in which circumstances (each key of when must match the moment's
// context: one value, or any of several), and in which it is never (unless: any of them; what its words would be wrong
// of, and no reason to choose it: "A new face" of a neighbour), how often against the others, and where it came from.
export interface VoiceLine {
  id: string; text: string; when?: Record<string, string | string[]>; unless?: Record<string, string | string[]>;
  weight?: number;
  // The actor speaks, possibly after a deed. A line without this field narrates only.
  speech?: boolean;
  source?: { kyr?: true; orsino?: string; notes?: string };
}
export interface VoiceTable { about: string; kinds: string[]; lines: VoiceLine[] }

// The voice tables (data/voice): for each kind of happening, the lines it may be told in, by the circumstances that
// call for each. Editors change the tables; bin/kyrie voice shows every line in the moments it would be chosen in.
export class Voice {
  private static readonly indexes = new WeakMap<object, { tables: VoiceTable[]; byKind: Map<string, VoiceTable> }>();
  static get tables(): VoiceTable[] { return this.index().tables; }
  private static index(): { tables: VoiceTable[]; byKind: Map<string, VoiceTable> } {
    const domain = PresentationResources.domain();
    const kept = this.indexes.get(domain);
    if (kept) { return kept; }
    const tables = domain.voiceIds.flatMap(id => {
      const table = PresentationResources.voice<VoiceTable>(id); return table ? [table] : [];
    });
    const made = { tables, byKind: new Map(tables.flatMap(t => t.kinds.map(k => [k, t] as const))) };
    this.indexes.set(domain, made);
    return made;
  }
  // What is told in a place of its own, not among the lines told after a command: a fight's barks with its blows (see
  // CombatTelling.barks), the day's turn as what a wait came to (see Days), a journey as it goes (see Journeys), the
  // world's own words as it said them (see RuleWords), an answer as what was asked (see Answers).
  static apart(kind: string): boolean { return ['bark', 'rule'].includes(kind) || /^(day|journey|answer)\b/.test(kind); }
  static table(kind: string): VoiceTable | undefined { return this.index().byKind.get(kind); }
  // The lines of a kind that fit a moment: every key a line names must be one of the moment's values for it; a line
  // that names more of the moment is the better fit, and is chosen over those that fit only loosely (see tiers).
  static fitting(kind: string, context: Record<string, string>): VoiceLine[] {
    return this.tiers(kind, context)[0] ?? [];
  }
  // Every line of a kind that fits a moment, closest fits first: those naming the most of it, then fewer. Who the
  // company is to someone counts for more than anything else a line names: a mother greets her child as a mother,
  // whatever her manner; and a temper (goblins wary of a stranger's light), or how they are now (fretting, grieving),
  // counts for more again.
  // Whether a line can be said of many (the elders) as of one: no verb after the actor's name but one that agrees
  // ("{Actor} [break|breaks] off"), where "{Actor} looks up" is said only of one.
  // Whether a line can be said of many: no verb fixed to one, before them or after ("says {actor}" of the elders).
  static agrees(line: VoiceLine): boolean {
    return !/\{[Aa]ctor\} (?!\[)[a-z]+s\b/.test(line.text)
      && !/(?<![[|])\b(says|asks|calls|shouts) \{[Aa]ctor\}/.test(line.text);
  }
  // Whether a line can be said only of many: it speaks of one of them ("'We want no trouble,' one of {them} says"),
  // which of a lone grave-robber had been "one of him says" (round 12, B: T24-19).
  static ofMany(line: VoiceLine): boolean { return /\bone of \{(them|actor|Actor)\}/.test(line.text); }
  // Whether a line fits the speakers as they are: of many, what agrees with many; of one (or not known to be many),
  // nothing said of one of them.
  static fits(line: VoiceLine, many?: boolean, beast = false): boolean {
    return !(beast && line.speech) && (many ? this.agrees(line) : !this.ofMany(line));
  }
  static tiers(kind: string, context: Record<string, string>): VoiceLine[][] {
    const table = this.table(kind), lines = (table?.lines ?? [])
      .filter(l => l.id.startsWith(`${kind}.`) || table?.kinds.length === 1).filter(l => this.matches(l, context));
    const sizes = [...new Set(lines.map(l => this.closeness(l)))].sort((a, b) => b - a);
    return sizes.map(n => lines.filter(l => this.closeness(l) === n));
  }
  // Unseen (sight: dark) counts above all: whoever they are to the company, they cannot be seen to do anything.
  // Someone who goes with the company is not left by it, and someone held or lame does nothing free hands and sound
  // legs would (OR-10875): those count above whoever they are to it and however they take it. A question of theirs left
  // unanswered (asking) more still: its answers are what the company has to say.
  static readonly weights: Record<string, number> = { bond: 2, temper: 3, mood: 3, owing: 3, held: 10, going: 11,
    sight: 12, asking: 13 };
  static closeness(line: VoiceLine): number {
    return Object.keys(line.when ?? {}).reduce((n, key) => n + (this.weights[key] ?? 1), 0);
  }
  static matches(line: VoiceLine, context: Record<string, string>): boolean {
    return Object.entries(line.when ?? {}).every(([key, want]) => this.is(context[key], want))
      && !Object.entries(line.unless ?? {}).some(([key, never]) => this.is(context[key], never));
  }
  private static is(have: string | undefined, want: string | string[]): boolean {
    return have !== undefined && (Array.isArray(want) ? want.includes(have) : want === have);
  }
  // A line with its names put in: {actor}, {Actor}, {target}; the actor's words, {they} {them} {their}, and a verb
  // that agrees with them, [walk|walks].
  static render(text: string, s: Speaking): string { return VoiceWords.render(text, s); }
  static agreeing(text: string, many: boolean): string { return VoiceWords.agreeing(text, many); }
  static readonly pronouns = VoiceWords.pronouns;
}
