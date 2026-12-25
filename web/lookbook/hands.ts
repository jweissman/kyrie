import { Emphasis } from '../../src/presentation/emphasis';
import type { Aspect } from '../../src/presentation/glance-types';
import { Colour, type Srgb } from './colour';

// The Atlas's five colours as other hands would mix them (OR-11375; the owner, 25 December: "what do they look like as
// pastels? neons? We could even assign them rough ranking and do metallics like silver and gold"): each worked from
// the Atlas's own row, or a metal's own colour, so that a change to the Atlas changes the sheet. They are for looking
// at and choosing from: no page of play draws by any of them, and no value of the Atlas is changed here.
export interface Hand { id: string; name: string; about: string; tones: Record<string, Colour>;
  metals?: Record<string, string> }
export interface Reading { faintest: number; nearest: [string, string, number]; unseen: [string, string, number];
  needs: number; hurt: number }
// What a hand is read by: the ground its marks are drawn on, how much of its strength a row draws a mark at (row.css),
// and the oxblood that says somebody is hurt.
export interface Drawn { ground: Colour; light: number; hurt: Colour }
export class Hands {
  // The Atlas's tones in its own order: the first of them an act has is its colour.
  static get order(): [Aspect, string][] {
    return Emphasis.order.flatMap((a): [Aspect, string][] => Emphasis.tones[a] ? [[a, Emphasis.tones[a]]] : []);
  }
  private static atlas(tone: string): Colour { return new Colour(Emphasis.rgb[tone]!); }
  private static mixed(by: (lch: Srgb, tone: string) => Srgb): Record<string, Colour> {
    return Object.fromEntries(Hands.order.map(([, tone]) => [tone, Colour.of(by(Hands.atlas(tone).lch, tone))]));
  }
  // How light each is in the quieter hand: no two alike, violet and blue the furthest apart, which are one colour to
  // whoever sees no green from red, and by their lightness alone are two.
  private static readonly steps: Record<string, number> = { gold: .82, red: .63, green: .76, blue: .71, violet: .56 };
  // A metal for each kind, near its own hue; and, the other way, the metals by their worth, for the Atlas's order.
  private static readonly byKind: Record<string, [string, string]> = { gold: ['gold', '#D9AE45'], red: ['copper', '#C9683F'],
    green: ['verdigris on bronze', '#6FA68F'], blue: ['blued steel', '#7E9CC4'], violet: ['heated titanium', '#A587C4'] };
  private static readonly byWorth: [string, string][] = [['gold', '#E3B84B'], ['silver', '#D5D9DE'], ['bronze', '#B9854A'],
    ['copper', '#C05F3C'], ['iron', '#7C8188']];
  private static metal(of: (tone: string, i: number) => [string, string]): Pick<Hand, 'tones' | 'metals'> {
    const all = Hands.order.map(([, tone], i) => [tone, of(tone, i)] as const);
    return { tones: Object.fromEntries(all.map(([t, [, hex]]) => [t, Colour.read(hex)!])),
      metals: Object.fromEntries(all.map(([t, [name]]) => [t, name])) };
  }
  static get all(): Hand[] {
    return [
      { id: 'atlas', name: 'The Atlas', about: 'As the game draws them today.',
        tones: Object.fromEntries(Hands.order.map(([, t]) => [t, Hands.atlas(t)])) },
      { id: 'quiet', name: 'Quieter', about: 'The same hues a quarter weaker, and each of its own lightness, so that no two '
        + 'are told apart by hue alone.', tones: Hands.mixed(([, c, h], t) => [Hands.steps[t] ?? .7, c * .75, h]) },
      { id: 'pastel', name: 'Pastel', about: 'The same hues, lighter and half as strong, all of one lightness.',
        tones: Hands.mixed(([, , h]) => [.84, .075, h]) },
      { id: 'neon', name: 'Neon', about: 'The same hues, each as strong as a screen can draw it.',
        tones: Hands.mixed(([l, , h]) => [Math.min(l, .8), .4, h]) },
      { id: 'metal', name: 'Metals by kind', about: 'A metal near each hue, so that a colour still says what a thing is.',
        ...Hands.metal(t => Hands.byKind[t] ?? ['iron', '#7C8188']) },
      { id: 'worth', name: 'Metals by worth', about: 'The Atlas’s order as an order of metals, from gold down: a colour '
        + 'says how much a thing matters, and no longer what kind of thing it is.',
      ...Hands.metal((_, i) => Hands.byWorth[i] ?? Hands.byWorth.at(-1)!) }];
  }
  static find(id?: string): Hand | undefined { return Hands.all.find(h => h.id === id); }
  // How each hand reads as a row draws its marks: its faintest mark (3 is the least that is seen), its two nearest
  // colours, the two nearest to somebody who sees no green from red, how much of its strength it would have to be drawn
  // at for all five to be seen, and how near its nearest comes to the oxblood of a hurt.
  static read(hand: Hand, { ground, light, hurt }: Drawn): Reading {
    const drawn = Object.fromEntries(Object.entries(hand.tones).map(([t, c]) => [t, c.at(light).over(ground)]));
    const tones = Object.values(drawn), full = Object.values(hand.tones);
    let needs = 0;
    while (needs < 100 && full.some(c => c.at(needs / 100).against(ground) < 3)) { needs++; }
    return { faintest: Hands.least(tones.map(c => c.against(ground))), nearest: Hands.nearest(drawn, false),
      unseen: Hands.nearest(drawn, true), needs: needs / 100, hurt: Hands.least(tones.map(c => c.from(hurt))) };
  }
  private static least(ns: number[]): number { return ns.reduce((m, n) => n < m ? n : m); }
  private static nearest(tones: Record<string, Colour>, unseen: boolean): [string, string, number] {
    const all = Object.entries(tones).map(([t, c]) => [t, unseen ? c.unseen : c] as const);
    return all.flatMap(([a, x], i) => all.slice(i + 1).map(([b, y]): [string, string, number] => [a, b, x.from(y)]))
      .reduce((m, p) => p[2] < m[2] ? p : m);
  }
  // The hands by how surely anybody tells their colours apart, the surest first: what a player does with them all day.
  static ranked(by: Drawn): { hand: Hand; reading: Reading }[] {
    return Hands.all.map(hand => ({ hand, reading: Hands.read(hand, by) }))
      .toSorted((a, b) => Hands.apart(b.reading) - Hands.apart(a.reading));
  }
  static apart(r: Reading): number { return Hands.least([r.nearest[2], r.unseen[2]]); }
  // A specimen drawn in another hand: the page's own tokens for the tones, set over its sheets'.
  static readonly tokens: Record<string, string> = { gold: '--gold', green: '--verdigris', blue: '--azure', red: '--ember',
    violet: '--violet' };
  static dress(at: HTMLElement, id?: string): void {
    for (const [tone, colour] of Object.entries(Hands.find(id)?.tones ?? {})) {
      at.style.setProperty(Hands.tokens[tone]!, colour.hex);
      at.style.setProperty(`--tone-${tone}`, colour.hex);
    }
  }
}
