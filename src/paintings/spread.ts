import tagged from '../../data/paintings/themes.json';
import { CompanySitters } from './company-sitters';
import { Likeness, type Sitting } from './likeness';
import { Stances } from './stances';

type Gaze = Sitting['gaze'];
// The colours a sitter may be said to wear, round the wheel from red: hue's own order.
type Worn = 'red' | 'russet' | 'gold' | 'green' | 'blue' | 'violet';
export type Theme = 'divinity' | 'virtue' | 'fiction' | 'archetype';
// What a spread is drawn by: the glances alone, the hues in order, or one theme.
export type SpreadKind = 'glances' | 'hue' | Theme;
// One place in the line: where whoever stands there looks, and the colour they wear where the spread asks one.
interface Slot { gaze: Gaze; worn?: Worn | undefined }

// The company across the title (DR-537, DR-610; the owner, 28 December: "left-to-right with their gazes going in a
// circle around the viewer ... classify the sittings by facing direction and randomly pick a circuit"; and the 29th:
// "maybe we could do a color spread for the title as one of the random options (or a things to try to achieve _within_
// the other constraints ...)"): one or two who look to the left at the left, one or two who look at whoever is looking,
// one or two who look to the right at the right; no one twice, and never all men or all women. What it is drawn by says
// who may stand in it and in what order; where they look, and what the painting's edge cuts, choose among them. Drawn
// by a key: the same key, the same company.
export class Spread {
  // Every kind there is, each to be asked for by name (the lookbook's); kinds: those the title draws among.
  static readonly every: readonly SpreadKind[] = ['glances', 'hue', 'divinity', 'virtue', 'fiction', 'archetype'];
  static readonly said: Readonly<Record<SpreadKind, string>> = { glances: 'their glances', hue: 'hue',
    divinity: 'the divinities', virtue: 'the virtues', fiction: 'people of story',
    archetype: 'the archetypes' };
  static readonly round: readonly Gaze[] = ['left', 'viewer', 'right'];
  // Round the wheel from red. A spread by hue takes five of these: red, blue and violet always. Two times in five it is
  // without the russet, and is the Atlas's own five (data/rules/atlas.mercy); else the russet stands in for the green,
  // which only two who look at you wear, or for the gold.
  static readonly hues: readonly Worn[] = ['red', 'russet', 'gold', 'green', 'blue', 'violet'];
  private static readonly left: readonly Worn[] = ['russet', 'russet', 'gold', 'green', 'green'];
  static readonly themes: Readonly<Record<Theme, ReadonlySet<string>>> = { divinity: this.tagged(tagged.divinity),
    virtue: this.tagged(tagged.virtue), fiction: this.tagged(tagged.fiction),
    archetype: this.tagged(tagged.archetype) };
  private static tagged(names: string): ReadonlySet<string> {
    return new Set(names.split(' ').map(n => `${CompanySitters.prefix}${n}`));
  }
  static gaze(id: string): Gaze { return Likeness.sittings[id]!.gaze; }
  // What a sitter's picture is called, from its name: Green Knight, Lady of the Lake.
  static called(id: string): string {
    return id.slice(CompanySitters.prefix.length).split('-')
      .map(w => /^(of|the|in)$/.test(w) ? w : w[0]!.toUpperCase() + w.slice(1)).join(' ');
  }
  // The colour a sitter wears, where they plainly wear one: a quarter of the dress and more, and of the reds and
  // golds, which every old varnish and brown cloth leans to, two fifths. A dim yellow is the eye's olive, and stands
  // with the greens.
  static worn(id: string): Worn | undefined {
    const { hue, strong, light, share } = Stances.of(id).worn, olive = strong < .085 && light < .4;
    if (share < (hue < 62 && !olive ? .4 : .25)) { return undefined; }
    return hue < 25 ? 'red' : hue < 42 ? 'russet' : hue < 62 && !olive ? 'gold'
      : hue < 200 ? 'green' : hue < 272 ? 'blue' : 'violet';
  }
  // How plainly: the more of the dress and the stronger, the likelier they are drawn where a colour is asked.
  private static plain(id: string): number {
    const { strong, share } = Stances.of(id).worn;
    return .4 + 5 * strong * share;
  }
  // Who stands in a title's line at all: nobody whose picture is cut through on both sides, who is seen to end wherever
  // they stand, nor whose shaft runs out of the top of it. One cut on one side stands with somebody before that side.
  static readonly cut = .33;
  static whole(id: string): boolean {
    const { cut, shaft } = Stances.of(id);
    return !shaft && (cut[0] <= this.cut || cut[1] <= this.cut);
  }
  // The title draws among the kinds that three sitters or more could begin, at the left and looking left: fewer, and
  // the same face would lead every time (the virtues have one, Temperance, until another is painted looking that way).
  // Hue has two chances to each other's one: it is the spread most plainly of a kind.
  static readonly kinds: readonly SpreadKind[] = this.every.filter(kind => this.leads(kind) >= 3)
    .flatMap(k => k === 'hue' ? [k, k] : [k]);
  static leads(kind: SpreadKind): number {
    const first = kind === 'hue' ? this.hues[0] : undefined;
    return this.sitters(kind).filter(id => this.gaze(id) === 'left' && this.beside(undefined, id)
      && (!first || this.worn(id) === first)).length;
  }
  // Who may stand in a spread of a kind: of a theme, whoever of it could go with a company; else its heroes.
  private static sitters(kind: SpreadKind): string[] {
    const of = kind === 'glances' || kind === 'hue' ? CompanySitters.heroes : this.themes[kind];
    return [...of].filter(id => CompanySitters.stands[id] && this.whole(id));
  }
  static drawn(key: string, asked?: SpreadKind): { kind: SpreadKind; by: string; ids: string[] } {
    const kind = asked ?? this.kinds[Likeness.hash(`${key}:kind`) % this.kinds.length]!, two = this.two(kind, key);
    for (let n = 0; ; n++) {
      const ids = this.once(kind, `${key}:${n}`, two);
      if (two && n < this.tries && !(ids && ` ${ids.join(' ')} `.includes(` ${two.join(' ')} `))) { continue; }
      if (ids && new Set(ids.map(id => Likeness.sitter(id)!.sex)).size > 1) {
        return { kind, by: this.said[kind], ids };
      }
    }
  }
  // Two who look well side by side (Stances.pairs), for one company in two, and fewer where few pairs are of the kind,
  // or the same two would lead it every time: a line is drawn again until it has them, and after so many tries goes on
  // without. None where hue draws, which asks a colour of each place.
  private static readonly tries = 30;
  private static two(kind: SpreadKind, key: string): string[] | undefined {
    if (kind === 'hue') { return undefined; }
    const may = new Set(this.sitters(kind));
    const pairs = Object.keys(Stances.pairs).map(p => p.split(' ')).filter(p => p.every(id => may.has(id)));
    if (Likeness.hash(`two:${key}`) / 2 ** 32 >= Math.min(.5, pairs.length * .06)) { return undefined; }
    return pairs[Math.floor(Likeness.hash(`${key}:pair`) / 2 ** 32 * pairs.length)];
  }
  private static once(kind: SpreadKind, key: string, two?: readonly string[]): string[] | undefined {
    const slots = this.slots(kind, key);
    const pool = this.sitters(kind)
      .map(id => ({ id, at: Likeness.hash(`${key}:${id}`) / (slots[0]!.worn ? this.plain(id) : 1) }))
      .sort((a, b) => a.at - b.at).map(d => d.id);
    return this.stood(slots, two ? [two[0]!, ...pool] : pool, [], two);
  }
  // Where each in the line looks, and what they wear: the ways round, each one or two, and for the colours as many as
  // there are colours.
  private static slots(kind: SpreadKind, key: string): Slot[] {
    const without = this.left[Likeness.hash(`${key}:without`) % this.left.length];
    const colours = kind === 'hue' ? this.hues.filter(c => c !== without) : undefined;
    for (let n = 0; ; n++) {
      const ways = this.round.flatMap(way => Array<Gaze>(Likeness.hash(`${key}:${way}:${n}`) < 2 ** 31 ? 1 : 2).fill(way));
      if (ways.length === (colours?.length ?? Math.max(ways.length, 4))) {
        return ways.map((gaze, i) => ({ gaze, worn: colours?.[i] }));
      }
    }
  }
  // The line filled from the left, the first in the drawn order who may stand in each place; gone back on where
  // nobody may.
  private static stood(slots: readonly Slot[], pool: readonly string[], line: string[],
    two?: readonly string[]): string[] | undefined {
    const slot = slots[line.length];
    if (!slot) { return line; }
    for (const id of two && line.at(-1) === two[0] ? [two[1]!, ...pool] : pool) {
      const last = line.length === slots.length - 1;
      if (line.includes(id) || this.gaze(id) !== slot.gaze || slot.worn && this.worn(id) !== slot.worn
        || !this.beside(line.at(-1), id) || last && !this.beside(id, undefined)) { continue; }
      const whole = this.stood(slots, pool, [...line, id], two);
      if (whole) { return whole; }
    }
    return undefined;
  }
  // Whether two may stand side by side, or one at the line's end with nobody beside them: an end is no cut one's, and
  // of two together whoever stands before is whole where they meet (Stances.joined).
  private static beside(left: string | undefined, right: string | undefined): boolean {
    if (left && right) { return Stances.joined(left, right); }
    return Math.max(left ? Stances.of(left).cut[1] : 0, right ? Stances.of(right).cut[0] : 0) <= this.cut;
  }
}
