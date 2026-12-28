import { PresentationResources } from '../ports/presentation-resources';
import { AtlasRead, type Atlas, type Shade } from './atlas-read';
import type { Aspect, Promoted } from './glance-types';
import type { Choice } from './choice-list';

// How an opportunity's aspects are drawn (amendment 6, C): the page's one reading of them. Meaning is the engine's
// (see Aspects); this is presentation only, and the only place a colour stands for an aspect. The aspects, their
// words and their tones are the setting's, declared in its Atlas (data/rules/atlas.mercy) and given by it
// (PresentationResources.atlas): an aspect and a tone are each the id of an instance there, and no table or type of
// them is kept here. Every aspect has its word, so that colour is never the only cue; what has none (a need, the way
// back, an ordinary control) is neutral.
export class Emphasis {
  private static get atlas(): Atlas { return AtlasRead.of(PresentationResources.atlas()); }
  // Each toned aspect's tone (the gold the aim's, and nothing else's).
  static get tones(): Readonly<Record<Aspect, string>> { return this.atlas.tones; }
  // Each tone as the page's own tokens give it (web/reader/foundations.css, glance.css: --tone-*), for a client with
  // no stylesheet (the terminal's true colour); coral, given in OKLCH, is its sRGB. Held to the tokens by a spec.
  static get rgb(): Readonly<Record<string, readonly [number, number, number]>> { return this.atlas.rgb; }
  static get words(): Readonly<Record<Aspect, string>> { return this.atlas.words; }
  static get asked(): Readonly<Record<Aspect, string>> { return this.atlas.asked; }
  // The shades the Atlas gives its marks, by what each marks (Shade: a line known for sure, deep blue), as rgb is
  // each tone's colour: for a client with no stylesheet.
  static get shades(): Readonly<Record<string, Shade>> { return this.atlas.shades; }
  // An aspect's words; one the Atlas does not declare is refused by name, so that a name the engine misspells is found
  // where it is first drawn.
  static word(a: Aspect): string {
    const said = this.words[a];
    if (said === undefined) { throw new Error(`No aspect ${a} in the setting's Atlas`); }
    return said;
  }
  // Which of an act's aspects is its one colour, where it has several (the owner, 14 November: TP-02, one dominant
  // colour per act from one table that every client reads): the toned aspects in the order the Atlas writes them. The
  // followed aim's gold strictly first, and only where it is drawn at all (see drawn); then a danger seen; then the
  // atlas's other promises, the most particular first: what is to be gained, learned, or is uncanny, before what is
  // only worth a look, the most general, which had hidden them (the terminal and aesthetic lines, reviewing it
  // together). A companion is no colour at all but its icon (TP-03: in a1's camp a brother drawn silver turned rose
  // once the aim was followed, his meaning unchanged). What an act is besides is said by at most two icons, or in its
  // detail (see Indicator).
  static get precedence(): readonly Aspect[] { return this.atlas.precedence; }
  // The aspects with no tone, drawn as their icons, in the Atlas's order (a companion first: TP-03).
  static get iconed(): readonly Aspect[] { return this.atlas.iconed; }
  // Every aspect, the toned in their precedence and then the iconed: the order a lens or a place lists its aspects.
  static get order(): readonly Aspect[] { return this.atlas.order; }
  // Its coloured aspects as drawn, in that order: the first is its colour.
  static ranked(aspects: readonly Aspect[] | undefined, gilded = true): Aspect[] {
    const drawn = this.drawn(aspects, gilded);
    return this.precedence.filter(a => drawn.includes(a));
  }
  // What is a mark on the page, and lights the diamond: a coloured opportunity, or someone who might join (an icon,
  // never a colour). Somewhere not yet been, by itself, is drawn by nothing.
  static get lights(): readonly Aspect[] { return [...this.precedence, 'companionship']; }
  // The aspects as drawn: the aim's only on the one choice that carries it on, and only where the page shows the way
  // (see Guidance); elsewhere such a choice is drawn as what else it is (somewhere worth exploring), or neutral.
  static drawn(aspects: readonly Aspect[] | undefined, gilded = false): Aspect[] {
    return (aspects ?? []).filter(a => a !== 'undertaking' || gilded);
  }
  // The tone it is chiefly drawn in, and the quieter cues of its other aspects.
  static of(aspects: readonly Aspect[] | undefined, gilded = true): { tone?: string; also: string[] } {
    const [first, ...rest] = this.ranked(aspects, gilded);
    return { ...first ? { tone: this.tones[first]! } : {}, also: rest.flatMap(a => this.tones[a] ?? []) };
  }
  // Several aspects at once (a fight that is the aim's, a find that teaches): a gradient through their tones, mixed in
  // OKLab so that it passes through no muddy middle; none for one. Only the aspects the choice has, as drawn, never a
  // colour for its own sake (the owner, 11 November: a restrained prismatic treatment for what is several things).
  static prism(aspects: readonly Aspect[] | undefined, gilded = true): string | undefined {
    const tones = this.ranked(aspects, gilded).map(a => `var(--tone-${this.tones[a]})`);
    return tones.length > 1 ? `linear-gradient(in oklab 180deg, ${tones.join(', ')})` : undefined;
  }
  // What an act within an opener (a topic in a talk, a taking up in Look…) is, from what the glance leads with that
  // opens it (see Promoted.inside), and what it says of itself (that it teaches); the aim's only where it is the aim's
  // next step: so that whatever the likeness or the mark outside was drawn as is found again on the act it is for (the
  // owner, 12 November: blue pips with no blue question, a rose pip and the recruiting unmarked).
  static within(acts: readonly Promoted[] | undefined, c: Choice, also: Aspect[] = []): Aspect[] {
    const next = (acts ?? []).some(a => a.continues && this.is(c, a.for));
    const all = [...next ? ['undertaking' as const] : [],
      ...(acts ?? []).flatMap(a => (a.inside ?? []).filter(x => this.is(c, x.command)).flatMap(x => x.aspects)),
      ...also];
    return all.filter((a, i) => all.indexOf(a) === i);
  }
  // Whether a choice does a command, or holds one that does (a group of questions).
  static is(c: Choice, command?: string): boolean {
    return !!command && (c.command === command || !!c.children?.some(k => k.command === command));
  }
  // The fill of the one indicator at a choice's left edge: through its tones where several meet, else its tone.
  static bar(aspects: readonly Aspect[] | undefined, gilded = true): string | undefined {
    const tone = this.of(aspects, gilded).tone;
    return this.prism(aspects, gilded) ?? (tone ? `var(--tone-${tone})` : undefined);
  }
  // Said beside it where nothing else says why: the chief aspect's word.
  static said(aspects: readonly Aspect[] | undefined, gilded = true): string | undefined {
    const first = this.drawn(aspects, gilded)[0];
    return first && this.words[first];
  }
}
