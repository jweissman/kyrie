import { VoiceWords } from 'kyr-lang';
import { Persona } from '../ports/persona';

// Who somebody is, told as a short story of their graded words (the owner, 28 December: "turn the attributes into a
// little story", asks/2026-12-28-sheet-encyclopedia-loops.md): how they appear, how they stand in the world, their mind
// and their nature. Each word is well said or ill of somebody (data/generation/tables/persona.json's personaFeeling),
// and two that agree are joined by "and", two that do not by "but" or "though". It says every word it is given, once.
export interface Told { name: string; pronouns?: string; words: Record<string, string>; well: Record<string, boolean> }
export class PersonaStory {
  // The words of a nature told together at the end, the good before the bad.
  static readonly nature = ['empathy', 'integrity', 'beauty', 'warmth', 'resolve', 'philosophy', 'faith', 'demeanor',
    'justice'] as const;
  static readonly said = ['vigor', 'cunning', 'guile', 'wealth', 'sophistication', 'worldliness', 'sway', 'education',
    'disposition', 'valor', 'wit', ...this.nature] as const;
  // Somebody's story from their words' values (Persona.unpack's, as the world holds them).
  static of(name: string, pronouns: string | undefined, held: Record<string, number>): string {
    const words = Object.fromEntries(this.said.map(a => [a, Persona.word(a, held[a]!)]));
    return this.told({ name, ...pronouns ? { pronouns } : {}, words,
      well: Object.fromEntries(this.said.map(a => [a, Persona.well(a, held[a]!)])) });
  }
  static told(t: Told): string {
    const text = [this.appearance(t), this.standing(t), this.mind(t), this.character(t)].join(' ');
    return VoiceWords.render(text, { actor: t.name, pronoun: t.pronouns ?? 'they' });
  }
  private static join(t: Told, a: string, b: string): string { return t.well[a] === t.well[b] ? 'and' : 'but'; }
  private static appearance(t: Told): string {
    const w = t.words;
    return `{Actor} appears ${w.vigor} ${this.join(t, 'vigor', 'cunning')} {they} [are|is] ${w.cunning}; `
      + `{their} manner is ${w.guile}.`;
  }
  // Two words told after a third, that bears them out or is borne against: ": savvy and wise", ", but savvy and wise".
  private static after(t: Told, [first, a, b]: [string, string, string], they = ''): string {
    const against = t.well[a] === t.well[b] && t.well[a] !== t.well[first];
    return `${against ? ', but ' : ': '}${they}${t.words[a]} ${this.join(t, a, b)} ${t.words[b]}`;
  }
  private static standing(t: Told): string {
    const pair = this.after(t, ['wealth', 'sophistication', 'worldliness']);
    // A "though" after a "but" is one turn too many: their clan is told apart.
    const clan = pair.includes('but ') ? ';' : t.well.sway === t.well.wealth ? ', and' : ', though';
    return `{They} [are|is] ${t.words.wealth}${pair}${clan} {their} clan is ${t.words.sway}.`;
  }
  private static mind(t: Told): string {
    const mood = this.after(t, ['education', 'disposition', 'valor'], '{they} [are|is] ');
    return `{Their} mind is ${t.words.education}${mood}.`;
  }
  private static character(t: Told): string {
    const good = this.nature.filter(a => t.well[a]), bad = this.nature.filter(a => !t.well[a]);
    const lists = [good, bad].filter(l => l.length).map(l => this.list(l.map(a => t.words[a]!)));
    return `{Their} personality is ${t.words.wit}; {they} can be ${lists.join(', but also ')}.`;
  }
  private static list(words: string[]): string {
    return words.length < 2 ? words.join('') : `${words.slice(0, -1).join(', ')} and ${words.at(-1)!}`;
  }
}
