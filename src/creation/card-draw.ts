import type { Catalog, CardFace, Figure, Member } from './protocol';
import type { CreationCard, CreationEntry, CreationStep, CreationStepId } from './creation-flow';
import { Words } from '../presentation/words';
import { CardPictures, type CardPicture } from '../ports/card-picture';

type Card = NonNullable<Catalog['cards']>[number];
// The cards dealt a life, and the difficult choice that drew a darker one among them.
export interface Dealt { cards: Card[]; why?: string }
// A card as the draw lays it (CreationCard.face): face down, nothing of it shown but its place in the spread; turned
// over, its numeral (a Major Arcanum's), its painting and the card's crop of it (or a black card's figure, a cell of
// the owner's sheet), and its two plain lines, each labelled by the engine: Gift, and Bound (a Major Arcanum's
// drawback) or Price (a black card's). picture: the face as every page draws a card (CardPictures, OR-8188).
export interface DrawnFace {
  down: boolean; numeral?: string; painting?: string; crop?: CardFace['crop']; figure?: Figure; placeholder?: true;
  picture?: CardPicture;
  lines: [string, string][];
}
// Who is offered a card at the making, and how it is drawn (the owner, 1 December: "Tarot cards are not for every
// character … a mystical background may draw an ordinary Major Arcana card if they want one … a forbidden card only
// after a 'difficult' choice … in a clean picker";
// doc/design/direction-2026-12-01-perks.md (archived: docs-prune-2026-12-28), the Major Arcana):
// - a life is mystical when its calling is an arcane caster's or its trade is magical, by the catalog's flag
//   (`mystical`), never inferred from a name: it draws among the Major Arcana, and may set the cards aside;
// - a life holds a difficult choice when an entry it chose says so (`difficult`: a people, a standing, a way, a kind
//   of life or a trade, a perk), by an explicit list, never a hidden score: it draws a darker card besides, said on
//   the step by the choice that drew it ("Your necromancy has drawn a darker card");
// - any other life is not offered the step at all.
// Three are dealt, keyed by the life's stable identity, so that the same life is dealt the same three: one of them a
// black card after a difficult choice (all three, for a life that is not mystical), and only a Major Arcanum whose
// gift and drawback both hold (CardFace.dealt). Each is dealt face down; a press turns it over (the making's choice
// 'face'), and a hold keeps it.
export class CardDraw {
  static readonly hand = 3;
  static readonly aside = 'none';
  static mystical(c: Catalog, m: Member, unasked: readonly CreationStepId[] = []): boolean {
    const trade = CardDraw.past(unasked) ? c.backgrounds.find(b => b.id === m.backgroundId) : undefined;
    return !!c.callings.find(x => x.id === m.classId)?.mystical || !!trade?.mystical;
  }
  // The difficult choices the life holds, each by why in a few words, in the order the making asks them; the life
  // before and its trade only where the setting asks them (a drawn country's are drawn, never chosen).
  static difficult(c: Catalog, m: Member, unasked: readonly CreationStepId[] = []): string[] {
    const calling = c.callings.find(x => x.id === m.classId);
    const way = calling?.specializations.find(t => t.id === m.traits?.[0]);
    const trade = CardDraw.past(unasked) ? c.backgrounds.find(b => b.id === m.backgroundId) : undefined;
    return [c.ancestries.find(a => a.id === m.raceId)?.difficult,
      c.standings?.find(s => s.id === m.standing)?.difficult, way?.difficult,
      c.kinds.find(k => k.id === trade?.kind)?.difficult, trade?.difficult,
      c.perks.find(p => p.id === m.perk)?.difficult].filter((x): x is string => !!x);
  }
  private static past(unasked: readonly CreationStepId[]): boolean {
    return !unasked.includes('before') || !unasked.includes('trade');
  }
  // The three dealt to the life, or none where it is offered no card; and the choice that drew a darker one.
  static dealt(c: Catalog, m: Member, key: string, unasked: readonly CreationStepId[] = []): Dealt {
    const all = c.cards ?? [], majors = all.filter(x => x.arcanum?.dealt), black = all.filter(x => !x.arcanum);
    const mystical = CardDraw.mystical(c, m, unasked) && majors.length > 0;
    const why = black.length ? CardDraw.difficult(c, m, unasked)[0] : undefined;
    if (!mystical && !why) { return { cards: [] }; }
    const dark = why ? CardDraw.drawn(black, `${key}|dark`, mystical ? 1 : CardDraw.hand) : [];
    const light = mystical ? CardDraw.drawn(majors, key, CardDraw.hand - dark.length) : [];
    return { cards: [...light, ...dark], ...why ? { why } : {} };
  }
  // n of the cards, in an order keyed by the life and each card, never by the order of the deck.
  private static drawn(cards: Card[], key: string, n: number): Card[] {
    return [...cards].sort((a, b) => CardDraw.hash(`${key}|${a.id}`) - CardDraw.hash(`${key}|${b.id}`)
      || a.id.localeCompare(b.id)).slice(0, n);
  }
  private static hash(s: string): number { return [...s].reduce((h, ch) => (h * 31 + ch.charCodeAt(0)) >>> 0, 7); }
  // The step: what is asked, each card dealt face down or turned over, and Set the cards aside.
  static steps(dealt: Dealt, turned: ReadonlySet<string>): Omit<CreationStep, 'chosen' | 'drawn'>[] {
    return dealt.cards.length ? [CardDraw.step(dealt, turned)] : [];
  }
  private static step(dealt: Dealt, turned: ReadonlySet<string>): Omit<CreationStep, 'chosen' | 'drawn'> {
    return { id: 'card', ask: dealt.why ? `Your ${dealt.why} has drawn a darker card.` : 'You draw a card.',
      present: 'draw', all: true, how: CardDraw.how,
      cards: [...dealt.cards.map((x, i) => turned.has(x.id) ? CardDraw.up(x) : CardDraw.down(x, i)),
        { id: CardDraw.aside, name: 'Set the cards aside', say: 'You begin with no card.' }] };
  }
  static readonly how = 'Press a card to turn it over; hold it to keep it.';
  private static readonly places = ['first', 'second', 'third'];
  private static down(x: Card, i: number): CreationCard {
    return { id: x.id, name: `The ${CardDraw.places[i] ?? 'next'} card`, say: 'Face down.',
      face: { down: true, lines: [] } };
  }
  private static up(x: Card): CreationCard {
    const lines = CardDraw.lines(x), major = x.arcanum;
    return { id: x.id, name: Words.upper(x.name), say: lines.map(([k, v]) => `${k}: ${CardDraw.low(v)}`).join(' '),
      ...major ? { aside: major.numeral } : {},
      face: { down: false, lines, ...major ? { numeral: major.numeral, painting: major.painting, crop: major.crop,
        picture: CardPictures.painted(major.painting, major.crop),
        ...major.placeholder ? { placeholder: true as const } : {} }
        : x.figure ? { figure: x.figure, picture: CardPictures.figure(x.figure) } : {} },
      entry: CardDraw.entry(x) };
  }
  // Its two plain lines: a Major Arcanum's gift and what binds its holder; a black card's gift and its price.
  static lines(x: Card): [string, string][] {
    return x.arcanum ? [['Gift', x.gift], ['Bound', x.arcanum.bound]] : [['Gift', x.perk], ['Price', x.price.join(' ')]];
  }
  private static entry(x: Card): CreationEntry {
    if (x.arcanum) { return { facts: CardDraw.lines(x), rules: [] }; }
    return { facts: [['Carried', x.gift], ...x.battle ? [['In a fight', x.battle] as [string, string]] : [],
      ['Its price', x.price.join(' ')], ['Its gift', x.perk]], rules: [] };
  }
  private static low(t: string): string { return t.charAt(0).toLowerCase() + t.slice(1); }
  // A difficult choice said on its entry, so that the player knows before choosing it (the design: "shown on the
  // entry"), where the setting deals black cards at all.
  static marked(c: Catalog, entry: CreationEntry | undefined, why?: string): CreationEntry | undefined {
    if (!why || !(c.cards ?? []).some(x => !x.arcanum)) { return entry; }
    const fact: [string, string] = ['Difficult', `${Words.upper(why)}: a darker card is drawn at the end of the making.`];
    return { ...entry, facts: [...entry?.facts ?? [], fact], rules: entry?.rules ?? [] };
  }
}
