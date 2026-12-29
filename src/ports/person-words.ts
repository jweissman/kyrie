// A person said as graded words (the owner's chancery, 29 November; OR-2537): each feature a scale of five from least
// to most, read from the grade the world holds for them (data/rules/bonds.kyr's grade, drawn by
// src/world/town-natures.ts), as QualityWords reads the six qualities. Wealth is not drawn: it is the coin a person
// has, read where it is said, so the word rises when their purse does (chancery's own six words, from impoverished to
// decadent). And a standing with the company said as its step: a stranger, acquainted, warm, trusted (bonds.kyr's
// knowsYou, warmTo, trustsYou). A port of the runtime's, beside the qualities' rule constants: the setting that draws a
// person (TownNatures) and the player that says them (BondsShown) read the one table.
export type Feature = 'empathy' | 'integrity' | 'faith' | 'wit' | 'demeanor';
export class PersonWords {
  static readonly features: readonly Feature[] = ['faith', 'integrity', 'empathy', 'wit', 'demeanor'];
  static readonly scales: Record<Feature, readonly [string, string, string, string, string]> = {
    empathy: ['callous', 'aloof', 'kindly', 'tender', 'selfless'],
    integrity: ['crooked', 'pliant', 'honest', 'upright', 'incorruptible'],
    faith: ['faithless', 'doubting', 'observant', 'devout', 'zealous'],
    wit: ['humourless', 'earnest', 'wry', 'droll', 'sardonic'],
    demeanor: ['grim', 'dour', 'even', 'cheerful', 'sunny'] };
  static readonly wealthWords = ['impoverished', 'comfortable', 'affluent', 'luxuriant', 'opulent', 'decadent'] as const;
  // The coin at which each word after the first begins.
  static readonly wealthFrom = [8, 60, 250, 700, 2000];
  static readonly steps = [[6, 'trusted'], [3, 'warm'], [1, 'acquainted'], [0, 'a stranger']] as const;
  static of(feature: Feature, grade: number): string {
    return this.scales[feature][Math.min(5, Math.max(1, Math.round(grade))) - 1]!;
  }
  static wealth(coin: number): string { return this.wealthWords[this.wealthFrom.filter(n => coin >= n).length]!; }
  // Wealth as a grade of five (impoverished one, comfortable two … opulent and decadent five), weighed beside the rest.
  static wealthGrade(coin: number): number { return Math.min(5, this.wealthFrom.filter(n => coin >= n).length + 1); }
  // How long ago something was done, in the words a sentence of it opens with ("Four years ago").
  private static readonly years = ['Within the year', 'A year ago', 'Two years ago', 'Three years ago', 'Four years ago',
    'Five years ago', 'Six years ago'];
  static ago(days: number): string { return this.years[Math.floor(days / 365)] ?? 'Years ago'; }
  static standing(n: number): string { return this.steps.find(([at]) => n >= at)![1]; }
  // The grades a person's manner gives the lie to (Orsino's seven, src/manners.ts): the feature, and its low end or its
  // high. They are drawn apart from the manner, and it is the manner that anyone who meets them hears.
  private static readonly belied: Readonly<Record<string, readonly [Feature, 'low' | 'high'] | undefined>> = {
    compassionate: ['empathy', 'low'], cheerful: ['demeanor', 'low'], jovial: ['demeanor', 'low'],
    grim: ['demeanor', 'high'], acerbic: ['demeanor', 'high'] };
  private static lie(f: Feature, grade: number, manner = ''): boolean {
    const [of, end] = this.belied[manner] ?? [];
    return f === of && (end === 'low' ? grade < 3 : grade > 3);
  }
  // The one word a person is said by: the feature farthest from the middle of its scale, the drawn ones before their
  // wealth where two are as far (never a list), and none that their manner belies ("Arannis, callous", said of a kind
  // herb-wife, OR-13184).
  static said(grades: Partial<Record<Feature, number>>, coin?: number, manner?: string): string {
    const drawn = this.features.filter(f => grades[f] !== undefined && !this.lie(f, grades[f]!, manner))
      .map(f => ({ word: this.of(f, grades[f]!), far: Math.abs(grades[f]! - 3) }));
    const wealth = coin === undefined ? [] : [{ word: this.wealth(coin), far: Math.abs(this.wealthGrade(coin) - 3) }];
    const all = [...drawn, ...wealth];
    return all.reduce((best, x) => x.far > best.far ? x : best, all[0] ?? { word: '', far: -1 }).word;
  }
}
