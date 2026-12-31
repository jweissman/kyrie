import { Peril } from '../peril';
import type { Trial } from './rehearsed';

type Grazed = Pick<Trial, 'won' | 'lead' | 'fell' | 'hurt' | 'harmed'> & { warned?: string | undefined };

// How many fights a reckoning plays (DangerSense.play), and when it may stop (OR-6803): each word a fight is told in
// turns on a line of its odds (deadly under a quarter, grave under three in four alone or three in five together, hard
// under nine in ten), and whether it could end the one who plays on one fight in ten. It plays six at a time and stops
// once the Wilson bounds at 95 in 100 one-sided put the odds clear of every line, and the one who plays falling clear
// of one in ten; else at the most, where it says what the fights played say. At nine in ten (FightOdds) a stop taken
// after every six had let a lucky first few settle a fight near its line: the barrow ghoul against a second-level
// warrior, 69% won over 300 fights, read 40 of its first 48 and was told hard (OR-6307).
export class ReckonSample {
  static readonly most = 192;
  static readonly mortality = 0.1;
  // An assault (a band falling on the company as it comes in, on the moment it gives) could end the one who plays at
  // one fight in twenty: met on the band's terms, with no word nor ward before it, and the page's gold had walked a
  // commoner into the pump-room's spiders, which fell her one fight in sixteen, and did (OR-8981).
  static readonly assault = 0.05;
  // The odds a hard fight is said to be likely won at, or better (OR-10020), one of the lines it is played clear of.
  static readonly likely = 0.75;
  // The one who plays falls in one hard fight in four or more: they may well fall in it (ReckonedWords), and it is no
  // fight they would likely come out of. The same line as likely's, of them and not of the company.
  static readonly apt = 1 - this.likely;
  // The odds a hard fight is won at, or better, where nobody would fall in it: fair from there (see DangerSense.judge).
  static readonly sure = 0.9;
  static readonly lines = [0.25, this.likely, this.sure];
  static readonly z = 1.6449;
  // The bound a yes taken early is held to (asks): one in ten thousand, one-sided.
  static readonly strict = 3.719;
  static settled(played: readonly { won: boolean; lead: boolean }[], line: number, mortality = this.mortality):
    boolean {
    const n = played.length, won = played.filter(t => t.won).length, fell = played.filter(t => t.lead).length;
    const [lo, hi] = [this.bound(won, n, -1), this.bound(won, n, 1)];
    const [least, most] = [this.bound(fell, n, -1), this.bound(fell, n, 1)], mortal = least >= mortality;
    // One who plays sure to fall one fight in ten or more is told it could (hard at best): nine in ten, which only
    // parts hard from fair, is no line of theirs, and is not played out (a tenth of a reckoning's fights). Every other
    // line is: with nine in ten, "likely" had gone unplayed too, and a company hurt already was told on its first dozen
    // fights that it would likely beat what it beat seven times in ten (impatient-presser-v3-9, P84; OR-13040).
    const lines = [...this.lines.filter(l => !mortal || l < this.sure), line];
    if (lines.some(l => lo < l && l <= hi)) { return false; }
    // Nor turns on the dice how likely they are to fall, in a fight not already one to lose.
    return !(mortal && lo >= line && least < this.apt && this.apt <= most) && !(least < mortality && mortality <= most);
  }
  // Which side of a line the odds fall, once the bounds settle it: under it (true) or not (false); else undefined.
  static side(played: readonly { won: boolean }[], line: number): boolean | undefined {
    const n = played.length, won = played.filter(t => t.won).length;
    return this.bound(won, n, 1) < line ? true : this.bound(won, n, -1) >= line ? false : undefined;
  }
  // The same by no more than the first two dozen (few): where they leave it open, the side the odds lie on so far.
  static leaning(played: readonly { won: boolean }[], line: number): boolean | undefined {
    const n = played.length;
    return this.side(played, line) ?? (n < this.few ? undefined : played.filter(t => t.won).length < line * n);
  }
  static readonly few = 24;
  // Whether a fight asks before it is begun: it could be lost (the odds under the line) or end the one who plays (they
  // fall in one in ten or more), by as few fights as settle it: yes at the first of the two that is past doubt, no once
  // both are; undefined until then. Where a reckoning is settled (settled), this is settled too, at its count or
  // before, and by what the fights played say, as the whole reckoning's words are.
  // A yes is one look's word against every fight still to come, and it is looked for after every six: at 95 in 100 two
  // falls in the first six had settled one fight in ten, and three bands of the barrow and its halls, where she falls
  // 18, 19 and 11 times in 192, asked in 182 readings of 513 of one walk (OR-13130). At 99 in 100 one fight still
  // parted on such a walk: five falls in the first eighteen, of nineteen in 192 (seven in a hundred, over a thousand),
  // the dwellers of the ossuary (OR-13132). So a yes is held to one in ten thousand (strict), at every look. Of the
  // 504 fights of four worlds none parts from the whole reckoning, nor of 12,600 more drawn from the same fights,
  // where 16 had at 99 in 100; for 40 fights a band where it was 32, and the whole plays 88.
  static asks(played: readonly { won: boolean; lead: boolean }[], line: number, mortality = this.mortality):
    boolean | undefined {
    const n = played.length, won = played.filter(t => t.won).length, fell = played.filter(t => t.lead).length;
    if (n >= this.most || this.settled(played, line, mortality)) {
      return won < line * n || this.mortal(played, mortality);
    }
    if (this.bound(won, n, 1, this.strict) < line || this.bound(fell, n, -1, this.strict) >= mortality) { return true; }
    return this.side(played, line) === false && this.bound(fell, n, 1) < mortality ? false : undefined;
  }
  // Whether the one who plays would fall in one such fight in ten or more (as Reckoning.mortal says it), by as few
  // fights as settle that alone: yes once it is past doubt, held as asks holds a yes (strict); no as asks says no. The
  // odds of a fight near a line of the words' own (nine in ten, likely) are no part of it: they had played 150 fights
  // on, for a page that wants to know only whether to lead someone there (Guarded.felling, OR-13221).
  static fells(played: readonly { won: boolean; lead: boolean }[], line: number, mortality = this.mortality):
    boolean | undefined {
    const n = played.length, fell = played.filter(t => t.lead).length;
    if (n >= this.most || this.settled(played, line, mortality)) { return this.mortal(played, mortality); }
    if (this.bound(fell, n, -1, this.strict) >= mortality) { return true; }
    return this.asks(played, line, mortality) === false ? false : undefined;
  }
  // Whether the one who plays fell in one fight in ten or more of those played (or the bar given: an assault's).
  static mortal(played: readonly { lead: boolean }[], mortality = this.mortality): boolean {
    return played.filter(t => t.lead).length >= mortality * played.length;
  }
  // The share of those played in which they fell.
  static led(played: readonly { lead: boolean }[]): number {
    return played.filter(t => t.lead).length / (played.length || 1);
  }
  // The odds the fights played bear out at the least, where they were played to the most and still sit across a line
  // (none where they settled clear of every line): a word that turns on the line is said by the worse side of its
  // doubt (OR-10211; careful-reader-v3-6, P50-P76: Morrow's yard bout, won 79 fights in 100 by the game's own tactics
  // and 74 by plain blows, told "you would likely beat" and lost by three careful readers of four).
  static doubt(played: readonly { won: boolean; lead: boolean }[], line: number, mortality = this.mortality):
    number | undefined {
    if (played.length < this.most || this.settled(played, line, mortality)) { return undefined; }
    return this.bound(played.filter(t => t.won).length, played.length, -1);
  }
  // The most a fight won took, but for the worst one in two dozen: the most of any grows with how many are played, and
  // two cellar rats of one hit point each, beaten by a first-level warrior 400 fights in 400 for two of his twelve on
  // the mean, were told "you could fall" for the one fight in a hundred he went on missing them. As many as one in two
  // dozen count, where more than that had been asked: of thirty fights two, and of forty-eight three.
  static worst(took: readonly number[]): number {
    return [...took].sort((a, b) => b - a)[Math.ceil(took.length / 24) - 1] ?? 0;
  }
  // The most a fight won may take and be no match, and the most one alone comes through and should win (judge).
  static readonly takes = { slight: 0.4, alone: 0.6 };
  // Whether a fight won clear of every line of its odds has been told by too few to say how it leaves them: some took
  // more than a line of these, or were warned that they could go down, and too few so far to count. It is played on
  // while that would change its word, to six dozen at the most. Of ninety fights reckoned, five were told a step
  // easier than 480 more of each showed them, four of them for this alone: a grave wound that comes one time in
  // sixteen, seen once in thirty and not counted (OR-14025).
  static grazed(played: readonly Grazed[], alone: boolean): boolean {
    const n = played.length, won = played.filter(t => t.won);
    if (n >= this.grazes || won.length < this.sure * n || this.mortal(played)) { return false; }
    const warned = played.filter(t => t.warned).length / (Peril.worth * n), hurt = this.past(won, this.takes.slight);
    // Hurt or warned often enough, or with one of them down or harmed, it is fair already: the graver line is left.
    const fair = Math.max(hurt, warned) >= 1 || won.some(t => t.fell.length > 0 || t.harmed);
    return (!fair && (this.some(hurt) || this.some(warned)))
      || (alone && this.some(this.past(won, this.takes.alone)));
  }
  // How near the wins that took more than a line are to counting: one in two dozen is 1 (worst).
  private static past(won: readonly Grazed[], line: number): number {
    return won.filter(t => t.hurt > line).length * 24 / won.length;
  }
  private static some(share: number): boolean { return share > 0 && share < 1; }
  static readonly grazes = 72;
  private static bound(k: number, n: number, side: number, z = this.z): number {
    if (!n) { return side < 0 ? 0 : 1; }
    const p = k / n, z2 = z * z;
    const spread = z * Math.sqrt(p * (1 - p) / n + z2 / (4 * n * n));
    return (p + z2 / (2 * n) + side * spread) / (1 + z2 / n);
  }
}
