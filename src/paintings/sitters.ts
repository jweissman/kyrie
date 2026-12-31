import { Likeness, type Asked } from './likeness';
import { LikenessWords, type Said, type Years } from './likeness-words';

// Someone a sitter may be wanted for: what is said of them, the people they are of, and who else is painted already.
export interface Sought extends Asked, Said { folk?: string; key: string; taken?: ReadonlySet<string>;
  held?: ReadonlySet<string> }

// The sitters the owner painted for the talk page (28 December; DR-379): one hand, one distance, on true black, so that
// a likeness comes out of the page's own dark. Whoever a sitter fits is drawn as them before any old master: by their
// calling (or whose they are), their sex and their years, and never against what is said of them: their people, their
// age, a look their words give them. The old masters serve everyone else as before (Likeness). A sitter hangs for one
// person of a country, and for nobody a country away while the world holds them, so no two people of a town share one.
export class Sitters {
  // The peoples the sitters show, as each was looked at: one of another people sits, and theirs is among them.
  static readonly folk = new Set(Object.keys(Likeness.sittings).map(id => Likeness.people(id)));
  static readonly callings: Readonly<Record<string, ReadonlySet<string>>> = Object.fromEntries(Object
    .entries(Likeness.sittings).map(([id, s]) => [id, new Set(s.callings.split(' '))]));
  static is(id: string): boolean { return id in this.callings; }
  // The sitter for someone, of those that fit them and nobody has: the one who sits for the first of the words they are
  // called by; among those as near, by their own name, so that a town's innkeeper is not one face in every world.
  // country: asked for as one of the country, whatever they are called, where nobody of their calling is left
  // (Sittings).
  static of(at: Sought, country = false): string | undefined {
    if (!at.sex || !at.folk || !this.folk.has(at.folk) || LikenessWords.other(at)) { return undefined; }
    const called = this.called(at), plain = country || this.nobody(at, called);
    const fit = Object.entries(this.callings).filter(([id]) => Likeness.sitter(id)!.sex === at.sex
      && Likeness.people(id) === at.folk && !at.taken?.has(id) && !at.held?.has(id))
      .map(([id, callings]) => ({ id, rank: plain ? this.common(id, callings)
        : called.findIndex(w => callings.has(w)) }))
      .filter(f => f.rank >= 0);
    if (!fit.length) { return undefined; }
    const years = LikenessWords.years(at) ?? this.kin(called), parent = LikenessWords.parent(at);
    const number = LikenessWords.childhood(at) ?? LikenessWords.numbered(at);
    return fit.filter(f => (Likeness.sitter(f.id)!.age === 'child' ? !parent && this.child(f.id, number)
      : this.aged(Likeness.sitter(f.id)!.age as Years, years, parent))
      && LikenessWords.shows(at, Likeness.sittings[f.id]!.shows))
      .map(f => ({ ...f, far: f.rank + Likeness.hash(`${at.key}:${f.id}`) / 2 ** 32 }))
      .sort((a, b) => a.far - b.far)[0]?.id;
  }
  // Whether nothing said of them is anybody's calling, nor places them any other way: they are one of the country, and
  // painted as one (OR-13768: such a one had been painted from the old masters' middling folk, in a courtier's velvet).
  private static nobody(at: Sought, called: readonly string[]): boolean {
    return !at.before && !called.some(w => this.known.has(w)) && !Likeness.placed(at);
  }
  private static readonly known: ReadonlySet<string> = new Set(Object.values(this.callings).flatMap(c => [...c]));
  private static readonly country = ['villager', 'peasant', 'farmer', 'laborer', 'goodwife', 'neighbour', 'ploughman'];
  // Any sitter who could be one of the country is as near as another; a goddess of the harvest is none (-1).
  private static common(id: string, callings: ReadonlySet<string>): number {
    return ['labouring', 'middling'].includes(Likeness.sitter(id)!.station ?? '')
      && this.country.some(w => callings.has(w)) ? 0 : -1;
  }
  // The words that say what someone is, the plainest first: the head of their role before its first comma or "who"
  // ("a steward in a good plain coat" is a steward), a name that is a description ("the prior"), then their trade.
  static called(at: Asked): string[] {
    const own = [at.role ?? '', /^(?:the|an?) /i.test(at.name ?? '') ? at.name! : ''].flatMap(t => this.head(t));
    return [...new Set([...own, at.profession, at.background].filter((w): w is string => !!w)
      .flatMap(w => [w.replace(/_/g, '-'), w.split(/[-_]/).at(-1)!]))];
  }
  private static head(text: string): string[] {
    const clause = text.toLowerCase().replace(/[\w-]+['’]s\b/g, ' ').replace(/^\W*who /, '')
      .split(/,|(?<!-)\b(?:of|at|in|on|from|by|for|to|with|who|whose|that)\b(?!-)/).find(c => /[a-z]{3}/.test(c)) ?? '';
    return clause.split(/[^a-z-]+/).filter(w => w.length > 2 && !this.idle.has(w)).reverse();
  }
  // Words of a role's head that name no calling.
  private static readonly idle = new Set(['the', 'and', 'old', 'young', 'new', 'first', 'last', 'left', 'out', 'one']);
  // The years whose they are gives them, where nothing else says: a daughter is young, a grandmother old.
  private static kin(called: readonly string[]): Years | undefined {
    return called.map(w => Likeness.kin[w] ? Likeness.ages[w] as Years | undefined : undefined).find(Boolean);
  }
  // Whether a child who sat is of somebody's years: only where a number says them, and it is one of those the painting
  // shows (a girl of eight is the small one, one of eleven the taller), never where nothing does, nor a girl of
  // fifteen's.
  private static child(id: string, said: number | undefined): boolean {
    const [least, most] = Likeness.sitter(id)!.years!;
    return said !== undefined && said >= least && said <= most;
  }
  // Whether a grown sitter's years are theirs: as said, where they are said; and a parent's never a young one's.
  private static aged(sitter: Years, said: Years | undefined, parent: boolean): boolean {
    if (parent) { return sitter !== 'young' && (said !== 'old' || sitter === 'old'); }
    return !said || sitter === said;
  }
}
