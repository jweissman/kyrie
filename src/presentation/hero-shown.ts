import type { Attribute } from '../creature';
import type { MemberRow } from './screen-types';
import { CharacterSheets, type CharacterSheet, type QualityRow } from './character-sheet';
import { PresentationResources, type Face, type Paint, type Portrait } from '../ports/presentation-resources';
import { MechanicsText } from './mechanics-text';
import { Hurt } from './hurt';
import { Words } from './words';
import { Counted } from '../counted';

// Someone of the company as their display page shows them (the owner, 28 December, DR-377: "a really stripped down
// version of the character page … big left-3/4 portrait of the hero, then almost all details on the right, but again --
// stripped down, just the core"): who they are and a line of what they are like, the six attributes as a histogram,
// the three figures of a fight, and what made them. Nothing carried but the weapon in hand, and nothing to change:
// that is the sheet's. One making of it for the end of creation and for play (Heroes.of), from the same sheet the
// rules give (CharacterSheets), so that the life previewed and the life played read alike.
export interface HeroBar {
  id: Attribute; short: string; name: string;
  // What is written under it: the modifier a check adds ("+3").
  mod: string;
  // How high it stands and what it was born at, each of the histogram's height (Heroes.top); born only where the
  // score is changed now.
  high: number; born?: number;
  // What it is and bears on, for a reader who hears the page.
  said: string;
}
// A figure of a fight: what it is called, its value, a word beside it, and under it what it means (OR-13511).
// left: of the hit points, how much of a hundred is left to one who is hurt (Hurt.left), which a page draws as a meter.
export interface HeroFact extends HeroPart { label: string; note?: string; is: string; left?: number }
// One thing that made them, in a few words of a line.
export interface HeroPart { id: string; value: string }
export interface HeroShown {
  name: string; line: string;
  // The painting, and where their face is in it (a percentage across and down); of one of the owner's sitters, the
  // figure cut out, and where the paint is in it.
  likeness?: { src: string; across: number; down: number; paint?: Paint; credit?: string };
  // What they are like, in a sentence (PersonaShown.like).
  told?: string;
  bars: HeroBar[]; figures: HeroFact[]; made: HeroPart[];
  // What being who they are at heart lets them do, and where.
  can?: string;
  // The spells they know, under their word, so many of them, and how many more there are ("two more").
  known?: { head: string; spells: HeroPart[]; more?: string };
  // Their best and their least of the six, by name, and what each is for: the histogram's own words, at rest there
  // whatever the hand is over (DR-546).
  rests: string;
}
// Who is shown, beside their sheet: in play a row of the company's (MemberRow), in creation the life made so far.
export interface HeroWho {
  name: string; line: string; level: number; background?: string; hp: number; maxHp: number;
  portrait?: Portrait; face?: Face;
}

export class Heroes {
  // The score a bar as high as the histogram stands for, and the middling score its faint line marks.
  static readonly top = 20;
  static readonly middling = 10;
  static of(who: HeroWho, sheet: CharacterSheet): HeroShown {
    const likeness = this.likeness(who), told = sheet.persona?.like;
    return { name: who.name, line: `${Words.upper(who.line)}, level ${who.level}`, ...likeness ? { likeness } : {},
      ...told ? { told } : {}, ...sheet.heart?.line ? { can: sheet.heart.line } : {}, ...this.known(sheet),
      bars: sheet.qualities.map(q => this.bar(q)), figures: this.figures(who, sheet),
      made: this.made(who, sheet), rests: this.rests(sheet.qualities) };
  }
  // A life with its name and its likeness and nothing more worked out yet: its bars and its figures in their places,
  // empty, so that nothing on the page moves when they are filled.
  static begun(name: string, face?: Face): HeroShown {
    const likeness = this.likeness({ ...face ? { face } : {} }), none = '\u00a0';
    return { name, line: none, ...likeness ? { likeness } : {}, told: none, can: none, rests: none,
      made: [{ id: 'none', value: none }],
      bars: CharacterSheets.srd.map(id => ({ id, short: CharacterSheets.shorts[id], name: CharacterSheets.names[id],
        mod: none, high: 0, said: '' })),
      figures: Object.entries(this.labels).map(([id, label]) => ({ id, label, value: none, note: none, is: none })) };
  }
  static member(m: MemberRow): HeroShown | undefined { return m.sheet && this.of(m, m.sheet); }
  private static likeness({ portrait, face: f }: Pick<HeroWho, 'portrait' | 'face'>): HeroShown['likeness'] {
    const p = portrait ?? (f?.figure ? PresentationResources.likeness().portrait(f.id) : undefined);
    if (p) {
      return { ...p.cut && p.paint ? { src: p.cut, paint: p.paint } : { src: p.large }, across: p.across ?? 50,
        down: p.focus, ...p.credit ? { credit: p.credit } : {} };
    }
    const [across, down] = f?.at ?? [0.5, 0.4];
    return f && { src: f.medium, across: Math.round(across * 100), down: Math.round(down * 100) };
  }
  static bar(q: QualityRow): HeroBar {
    const changed = q.score !== q.base ? `, ${q.base} of their own` : '';
    return { id: q.id, short: q.short, name: q.name, mod: this.signed(q.mod), high: this.height(q.score),
      ...changed ? { born: this.height(q.base) } : {},
      said: `${q.name} ${q.score}${changed}, ${q.word}: ${q.rests}.` };
  }
  private static height(score: number): number { return Math.min(1, Math.max(0.04, score / this.top)); }
  static signed(n: number): string { return n < 0 ? `−${-n}` : `+${n}`; }
  // What each is for, in the words a sentence has room for; the sheet has them whole (CharacterSheets.rests).
  private static readonly for: Record<Attribute, string> = { strength: 'blows and climbing',
    dexterity: 'aim and stealth', constitution: 'holding out', intelligence: 'lore and spells',
    wisdom: 'people and prayers', charisma: 'talk and lies' };
  private static bears({ id, name, word }: QualityRow): string {
    return `${name.toLowerCase()} (${word}): ${this.for[id]}.`;
  }
  // Their best and their least, by name and word, each only where one is above or below the rest.
  private static rests(rows: readonly QualityRow[]): string {
    const best = rows.reduce((a, b) => b.score > a.score ? b : a);
    const least = rows.reduce((a, b) => b.score < a.score ? b : a);
    if (best.score === least.score) { return 'Even in everything.'; }
    return `Best in ${this.bears(best)} Least in ${this.bears(least)}`;
  }
  // A line of the page's, the greatest first: of a first-level mage, the three chosen and the Light every mage has.
  static readonly spells = 4;
  private static known({ known: all = [], specialty }: CharacterSheet): Pick<HeroShown, 'known'> {
    const spells = all.slice(0, this.spells).map(s => ({ id: s.id, value: s.name }));
    const more = all.length - spells.length;
    return spells.length ? { known: { head: specialty?.prayers ? 'Prayers' : 'Spells', spells,
      ...more ? { more: `${Counted.words[more] ?? more} more` } : {} } } : {};
  }
  private static readonly labels = { hits: 'Hit points', armour: 'Armour class', hand: 'In hand' };
  // An armour class counts down (Fighting.need): it had been said the other way about, a blow landing "where its roll
  // comes to this or more", and a player took 1 for worse than 11 (returner-v3-1, P67; OR-12412).
  static readonly armoured = 'lower is harder to hit';
  private static figures(who: HeroWho, sheet: CharacterSheet): HeroFact[] {
    const b = sheet.battle, { hits: label, armour, hand: held } = this.labels;
    const left = Hurt.left(who), hits: HeroFact = { id: 'hits', label, value: `${who.maxHp}`,
      note: Hurt.word(who) ?? 'unhurt', is: 'a blow takes some', ...left === undefined ? {} : { left } };
    if (!b) { return [hits]; }
    const hand = b.best.find(x => x.kind === 'weapon'), name = hand && Words.upper(hand.name.toLowerCase());
    return [hits, { id: 'armour', label: armour, value: `${b.armour}`, note: b.worn ?? 'no armour',
      is: Heroes.armoured },
    ...hand ? [{ id: 'hand', label: held, value: name!, note: hand.does.split(' ')[0]!,
      is: `about ${Math.round(b.average)} a blow` }]
      : []];
  }
  // What made them, each a few words of one line: what they did before, the sign they were born under, the school or
  // domain sworn to, the perk the life began with, and what they are at heart. What each does for them is the sheet's
  // (SheetFacts), but for the last, which is something to do (HeroShown.can).
  private static made(who: HeroWho, sheet: CharacterSheet): HeroPart[] {
    const { born, specialty: s, apart, heart } = sheet;
    return [...who.background ? [{ id: 'before', value: `once ${Words.article(who.background.toLowerCase())}` }] : [],
      ...born ? [{ id: 'born', value: `born under ${born.sign.replace(/^The /, 'the ')}` }] : [],
      ...s ? [{ id: 'way', value: `${s.prayers ? 'sworn to' : 'schooled in'} ${s.of.replace(/^the /, '')}` }] : [],
      ...apart ? [{ id: 'apart', value: apart.name.toLowerCase() }] : [],
      ...heart ? [{ id: 'heart', value: `${MechanicsText.an(heart.name)} at heart` }] : []]
      .map((p, i) => i ? p : { ...p, value: Words.upper(p.value) });
  }
}
