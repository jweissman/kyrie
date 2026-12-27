import type { Conflict, Duty, Why } from './glance-types';
import type { Candidate } from './promotion';

// What a row is owed among the four, before any score (the architecture review the owner adopted, 3 December; OR-7260:
// a trader in their own shop had been three pages deep while three ways led for being unvisited). The four are filled
// in this order:
//   keeper:      whom the place is about, its seller, host or keeper (see Keeper), before a second one here who would
//                come along (Obligations.second);
//   urgent:      what will not wait: a danger, a warning, an answer owed, the dark, someone down;
//   purpose:     the aim followed's next honest step (the gold row's);
//   need:        what feeds a hungry company or gives a worn one its sleep, and its own bed in its own room (DR-415);
//   word:        whoever, met before, has something new for the company, until they are spoken to (Anew; OR-12411),
//                where no mark is drawn for it, after the acts one is drawn on (see Obligations.yields);
//   opportunity: the best of what the Atlas marks here, or a way about the place;
//   relevance:   anything else with a reason, where places are left.
// Each duty is one row: the keeper's; one for each urgent subject; one of the purpose; one of the need; one of the
// word; one of the opportunity. A duty the four do not hold takes the place of the last row owed less; where every
// place is held by a row owed as much or more, the duty is not met and is said as a conflict (see Conflict), never
// silently buried. Pure.
// One row as obligations weigh it: its candidate, its reasons, its best, whether its row bears an Atlas mark, and
// whether one is drawn on it (not where it only goes somewhere not yet been).
export interface Weighed { c: Candidate; whys: Why[]; best: Why; marked: boolean; drawn?: boolean }

export class Obligations {
  static readonly order: readonly Duty[] = ['keeper', 'urgent', 'purpose', 'need', 'word',
    'opportunity', 'relevance'];
  // What will not wait (Promotion's first tier), a favour asked, and a hurt while someone of the company is senseless.
  static readonly urgent: readonly Why[] = ['helpless', 'dark', 'answer', 'danger', 'warned', 'retreat', 'opened',
    'favour'];
  // The aim followed's own (LensKept.continuing): what it waits on, what it names, a way toward it.
  static readonly purpose: readonly Why[] = ['advance', 'named', 'toward', 'bound', 'kin', 'about'];
  static duty(x: Weighed, down = false): Duty {
    // Whoever the place is about, met for a need, is owed for it: a keeper's place gives way to marked acts.
    if (x.whys.includes('keeper') && !x.c.need) { return 'keeper'; }
    if (x.whys.some(w => this.urgent.includes(w)) || (down && x.whys.includes('hurt'))) { return 'urgent'; }
    if (x.whys.some(w => this.purpose.includes(w))) { return 'purpose'; }
    return x.c.need ? 'need' : x.whys.includes('anew') ? 'word' : x.marked || this.way(x.c) ? 'opportunity' : 'relevance';
  }
  static rank(d: Duty): number { return this.order.indexOf(d); }
  // The rows owed a place, in the order they are owed: the keeper; the first of each urgent subject; the first of the
  // purpose; the first of the opportunity. ranked: as Promotion ranks them, best first.
  static duties<T extends Weighed>(ranked: T[], down = false): T[] {
    const out: T[] = [], urgent = new Set<string>();
    for (const d of this.order.filter(o => o !== 'relevance')) {
      // The ways of one choice are led together or not at all (see Promotion.together): owed nothing alone.
      // Nor a way for no more than being untaken: beside an act it is no choice (Promotion.room; CL-25), and stays the
      // fill's to lead where there is room.
      for (const x of ranked.filter(y => !y.c.together && this.duty(y, down) === d && !this.idle(y))) {
        const subject = x.c.subject ?? x.c.choice;
        if (d === 'urgent' ? urgent.has(subject) : out.some(o => this.serves(o, d, down))) { continue; }
        urgent.add(subject); out.push(x);
      }
    }
    return out;
  }
  // Whether the four meet a duty already: a row of the same choice, or of the same subject for the keeper and the
  // urgent; for the purpose and the opportunity, any row of their duty.
  static met<T extends Weighed>(x: T, four: T[], down = false): boolean {
    const d = this.duty(x, down), subject = x.c.subject ?? x.c.choice;
    return four.some(f => f.c.choice === x.c.choice || ((d === 'keeper' || d === 'urgent')
      ? (f.c.subject ?? f.c.choice) === subject : this.serves(f, d, down)));
  }
  // The aim's step that feeds the company meets its need as well.
  private static serves(x: Weighed, d: Duty, down: boolean): boolean {
    return this.duty(x, down) === d || (d === 'need' && !!x.c.need);
  }
  // The four with every duty met that can be, in the duties' order: a duty missing takes a place left, else the place
  // of the last row owed less than it (never one of a choice's ways led together, which go together or not at all).
  // Never a second row of one subject or one way; the purpose and the opportunity by the best of theirs that is not.
  // The opportunity only ever in place of a row owed less: a place left is the fill's (three besides talk, CL-25).
  static meet<T extends Weighed>(four: T[], ranked: T[], at: { all: number; down?: boolean }):
    { four: T[]; conflict: T[] } {
    const down = !!at.down, duties = this.duties(ranked, down);
    // Whom the place is about, led for that alone, only by their duty, never by the fill's place left (see held); led
    // for the aim or a danger besides (the creditor's shop, the herbs the fever wants), as the fill led them.
    let out = four.filter(o => o.best !== 'keeper');
    for (const x of duties) {
      const d = this.duty(x, down);
      if (this.met(x, out, down)) { continue; }
      const y = ['purpose', 'need', 'word', 'opportunity'].includes(d)
        ? ranked.find(r => !r.c.together && !this.idle(r) && this.duty(r, down) === d && this.free(r, out))
        : this.free(x, out) ? x : undefined;
      if (!y) { continue; }
      // Theirs before a second one's here who would come along, though a place is left: an aim to take up has that one,
      // and had put the keeper out again.
      const apart = d === 'keeper' ? out.filter(o => !this.second(o, out)) : out;
      if (apart.length < out.length) { out = [...apart, y]; continue; }
      const before = d === 'keeper' ? ranked : ranked.filter(r => this.yields(y, r));
      if (out.length < at.all && d !== 'opportunity' && (out.length + 1 < at.all || !this.held(before, out))) {
        out = [...out, y]; continue;
      }
      const victim = d === 'keeper' ? this.yielding(out, down)
        : [...out].reverse().find(o => !o.c.together && !this.yields(y, o)
          && this.rank(this.duty(o, down)) > this.rank(d));
      if (victim) { out = out.map(o => o === victim ? y : o); }
    }
    return { four: out, conflict: this.unmet(duties, out, at) };
  }
  // Whether something new to say gives way to a row: said with no mark, to an act the page draws one on (the owner, 1
  // December: marked acts are preferred for the four; your cousin's word on Streamhold's green had put the dues-receipt
  // off it for ten turns of the warrior's walk) and to the player's own held aim; never to a way for no more than being
  // untaken, which nothing is drawn on, nor to a plain act. With a mark of its own it is one of the marked (OR-12411).
  private static yields(x: Weighed, to: Weighed): boolean {
    return this.duty(x) === 'word' && !x.drawn && (!!to.drawn || to.whys.includes('held'));
  }
  // The four with something new to say that yields so standing after every row it yields to and before the rest, for a
  // later step that puts the last out (the aim's gold come back: AimContinuity). first: what stands before any mark.
  static said<T extends Weighed>(four: T[], first: (x: T) => boolean): T[] {
    const word = four.find(x => this.duty(x) === 'word' && !x.drawn);
    if (!word) { return four; }
    const rest = four.filter(x => x !== word), to = rest.findLastIndex(x => first(x) || !!x.drawn) + 1;
    return [...rest.slice(0, to), word, ...rest.slice(to)];
  }
  // The row whom the place is about takes the place of (the lead's ruling, 3 December, beside the owner's of 1 December
  // that marked acts are preferred for the four): the way owed least, a place to go; else the unmarked row owed least;
  // never a marked act, so that where every other row is one, the keeper is said unmet (see Conflict).
  private static yielding<T extends Weighed>(four: T[], down: boolean): T | undefined {
    // Never what will not wait nor the aim's step, its way among them: the aim's gold, given up, had come back by the
    // aim's continuance and put out a marked act in its stead (Kynes's taproom, the census walks, 3 December).
    const open = four.filter(o => !o.c.together && this.rank(this.duty(o, down)) > this.rank('purpose'));
    return this.least(open.filter(o => this.way(o.c)), down) ?? this.least(open.filter(o => !o.marked), down);
  }
  // A marked row held out of the four (by the cap of three besides talk, by two ways): while one is, whom the place is
  // about takes no place left free that would make the four full, only a way's or a bare row's; a place that leaves
  // the four short of full is theirs (the lead's rulings, 3 December; OR-7362).
  static held<T extends Weighed>(ranked: T[], four: T[]): T | undefined {
    return ranked.find(r => r.marked && this.free(r, four) && !this.second(r, four));
  }
  // One of several here who would come along, another of them led: the shop is its keeper's before a second stranger's
  // for hire (two who stood in a first town's store had left the storekeeper under More ways, in two towns of five; the
  // lead, 27 December, OR-12852).
  private static second(x: Weighed, four: Weighed[]): boolean {
    const at = four.indexOf(x), before = at < 0 ? four : four.slice(0, at);
    return this.hired(x) && before.some(o => this.hired(o));
  }
  private static hired(x: Weighed): boolean { return x.best === 'companion' && x.c.kind === 'talk'; }
  // The row owed least, the last of those owed alike.
  private static least<T extends Weighed>(xs: T[], down: boolean): T | undefined {
    return xs.map((x, i) => ({ x, i })).sort((a, b) => this.rank(this.duty(b.x, down)) - this.rank(this.duty(a.x, down))
      || b.i - a.i)[0]?.x;
  }
  // The duties the four do not meet where they are full: owed more than four places hold (see Conflict).
  static unmet<T extends Weighed>(duties: T[], four: T[], at: { all: number; down?: boolean }): T[] {
    return duties.filter(x => !this.met(x, four, !!at.down)
      && (four.length >= at.all || this.duty(x, !!at.down) !== 'opportunity'));
  }
  private static free(x: Weighed, four: Weighed[]): boolean {
    const subject = x.c.subject ?? x.c.choice;
    return !four.some(f => f.c.choice === x.c.choice || (f.c.subject ?? f.c.choice) === subject
      || (!!x.c.exit && f.c.exit === x.c.exit));
  }
  // ranked: what was weighed, for the marked act a keeper's place was held for.
  static conflicts<T extends Weighed>(lost: T[], four: T[], at: { down?: boolean; ranked?: T[]; all?: number } = {}):
    Conflict[] {
    const down = !!at.down, held = at.ranked && four.length < (at.all ?? 4) && this.held(at.ranked, four);
    return lost.map(x => ({ duty: this.duty(x, down), choice: x.c.choice, label: x.c.label,
      ...this.duty(x, down) === 'keeper' && held ? { said: `a marked act held: ${held.c.label}` } : {},
      held: four.map(f => ({ choice: f.c.choice, duty: this.duty(f, down) })) }));
  }
  private static idle(x: Weighed): boolean { return x.whys.every(w => w === 'unvisited' || w === 'way'); }
  private static way(c: Candidate): boolean { return ['way', 'travel', 'step'].includes(c.kind); }
}
