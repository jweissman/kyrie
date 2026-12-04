
// Turning the lines a command produced into what a player reads: sentences start with a capital, one fight is told
// by its turning points rather than every blow, and what everyone gained is said once.
import type { Typed } from './line-moments';
import { ScreenEconomy } from './screen-economy';
import type { BattleState, CombatEvent } from '../model';

// Experience gained as its line says it (CombatPresenter.gained): who, how much, and what for (": the fever, seen
// through", or nothing). Set on the line as it is made (Narration.gain), so that several who each gain the same are
// said once (shared) by what they gained, never by the line's words (OR-5203).
export interface Gained { who: string; amount: string; what: string }
// A line as it is tidied: its words, what kind of line it is, what it is (Typed) and what it gained, as it was made.
export type Tidied = { text: string; kind?: string; gained?: Gained } & Typed;
// Turning the lines a command produced into what a player reads: sentences start with a capital, one fight is told
// by its turning points rather than every blow, and what everyone gained is said once.
export class Narration {
  // Tidied lines keep the kind of the line they were made from ("Wenna takes 7 slashing damage (8 HP left)" is
  // the event it was), and what it is (a roll, a level), its who in its sentence's case; one made of several (two who
  // each gain experience) is an event, and what they gained together; one tidied into other words is an event, and no
  // longer what it was. Only the blows are condensed: what a rule said as the fight ended (a captor's, a band's plea)
  // had been taken for a blow and dropped (Gosse's Company's GOS-13: the company thrown in the river, and never told
  // so).
  static tidied<L extends Tidied & { kind: string }>(lines: L[], fight: boolean): L[] {
    return this.told(lines, fight ? lines.length : 0, l => l.kind !== 'fight') as L[];
  }
  // The words alone, tidied (a fight's page, the story's entry, which give no kinds): see told.
  // Each line once; but a fight's blows told alike are each a blow (two of a kind said by their kind, OR-7456): never
  // one dropped for another's words, so the blow that felled is told (the end is said once all the same).
  static once<L extends { text: string; kind: string }>(lines: L[]): L[] {
    return lines.filter((l, i) => (l.kind === 'fight' && !this.ends.test(l.text))
      || lines.findIndex(o => o.text === l.text) === i);
  }
  static tidy(lines: Tidied[], blows = 0): string[] { return this.told(lines, blows).map(l => l.text); }
  // Experience gained, as its event says it, where its line says it so (CombatPresenter.format: the line it is told
  // in, given by what tells it).
  static gain(e: CombatEvent, state: BattleState, text: string): { gained?: Gained } {
    if (e.type !== 'gain' || e.amount === undefined || !/^experience(: [^.]+)?$/.test(e.detail)) { return {}; }
    const who = [...state.combatants, ...state.departed ?? []].find(f => f.id === e.target)?.name ?? e.target;
    const gained = { who, amount: String(e.amount), what: e.detail.slice('experience'.length) };
    return who && text === `${who} gains ${gained.amount} experience${gained.what}.` ? { gained } : {};
  }
  // Hurt on the way in (a trap's blade), what happened comes before the place, whose telling says what it left (play
  // 9 read "The hidden switch has gone off, and is spent." before "A scything blade swings through the air.").
  static readonly harm = /\btakes? \d+ [a-z]+ damage\b/;
  // Coming somewhere, the place is told first and then what happened in it, as the stage sets it; the journeys had
  // told a rule's remark on the handprints before the place that showed them (Half the Hive's friction 16, HTH-16).
  static placeFirst(moved: boolean | undefined, lines: { text: string }[]): boolean {
    return !!moved && !lines.some(l => this.harm.test(l.text));
  }
  // How a fight ended, as the fight says it.
  static readonly ends = new RegExp('^(The fight is (won|lost)|You are clear of the fight|You are beaten, and yield'
    + '|The fight ends with neither side the better)\\.$');
  // A fight is told by its turning points; what is kept besides (kept: what a rule said as it ended) is kept whole.
  private static told(lines: Tidied[], blows = 0, kept: (l: Tidied) => boolean = Narration.none): Tidied[] {
    // One of the company's blows told with what they have left; a foe's with nothing counted (its dice are the
    // chronicle's alone: the owner, 7 November). own: each line still as it was made, its words only set so.
    let clean: Owned[] = lines.map(l => this.retold(l));
    // How the fight ended is said once, by the fight; who is down after it is still said.
    const end = clean.find(l => this.ends.test(l.text))?.text;
    if (end) {
      clean = clean.map(l => l.text !== end && l.text.startsWith(end) ? this.other(l.text.slice(end.length).trim()) : l)
        .filter(l => l.text);
    }
    // "Wenna is down" after "Wenna falls" says it twice.
    const texts = clean.map(l => l.text);
    clean = clean.filter(l => {
      const down = /^(.+) (?:is|are) down\.$/.exec(l.text)?.[1]?.split(/, | and /);
      return !down || !down.every(n => texts.includes(`${n} falls.`));
    });
    clean = this.shared(clean);
    // "Elen takes the silver from the chest." or "Nera hands Torch to Elen." says it already: "Elen gains 1 Torch." (or
    // "Elen takes the silver.") adds nothing.
    clean = clean.filter(l => {
      const m = /^(.+) (?:gains 1|takes) (.+)\.$/.exec(l.text);
      // Not by an engine update ("Odile gains 15 experience: found an antique compass."), which leaves the flow for the
      // log: the act is the flow's (the owner, 29 November).
      return !m || !clean.some(o => o.text !== l.text && !ScreenEconomy.update(o.text) && o.text.includes(m[1]!)
        && o.text.includes(m[2]!));
    });
    // A fight was told blow by blow as it happened; afterwards only how it turned out is told again, and the blow
    // that felled each who fell, since the last of them was struck as the fight's own page closed.
    if (!blows || clean.length <= 6) { return clean.map(l => this.made(l)); }
    const told = new RegExp('falls|fight is (won|lost)|clear of the fight|neither side|ground is yours|experience|dies'
      + '|reaches level|flees|gets away|(is|are) down|at you|yields?\\.$'), all = clean.map(l => l.text);
    return clean.filter((l, i) => told.test(l.text) || (l.own && kept(l)) || this.fell(all, i + 1)
      || (this.fell(all, i + 2) && this.struck(l.text, all[i + 1]))).map(l => {
      const text = l.text.replace(/ \((?:d20 |rolled \d)[^)]*\)/, '');
      return this.made(text === l.text ? l : this.other(text));
    });
  }
  // A line as it is made again: in its sentence's case, its counts and dice as the telling says them (see told). Its
  // who set so too where only its case changed; where its words changed, it is no longer what it was.
  private static retold(l: Tidied): Owned {
    const text = this.sentence(l.text.replace(/ \((\d+) HP; [^)]*\)/, ' ($1 HP left)').replace(/ \(roll [^)]*\)/, '')
      .replace(/(passes|fails) the (\w+) save \([^)]*\)/, (_m, verb: string, stat: string) =>
        `${verb === 'passes' ? 'resists' : 'fails to resist'} (${stat})`));
    if (text === l.text) { return { ...l, own: true }; }
    const { roll, ended, levelled, gained, ...rest } = l;
    if (text !== this.sentence(l.text)) { return { ...rest, text, own: true }; }
    return { ...rest, text, own: true, ...roll ? { roll: this.up(roll) } : {},
      ...ended ? { ended: this.up(ended) } : {}, ...levelled ? { levelled: this.up(levelled) } : {},
      ...gained ? { gained: this.up(gained) } : {} };
  }
  // A line made of others, or tidied into other words: an event, and nothing else of what it was.
  private static other(text: string, also: Partial<Tidied> = {}): Owned { return { kind: 'event', text, ...also }; }
  private static made(l: Owned): Tidied {
    const out = { ...l };
    delete out.own;
    return out;
  }
  private static none(this: void): boolean { return false; }
  // A line as it is said: what it gained the tidying's, never told; turned into other words (to the one who plays it,
  // "You gain …"), no longer what it was (its who no longer the line's).
  static said<L extends Tidied>(l: L, text = l.text): L {
    const out = { ...l, text };
    delete out.gained;
    if (text !== l.text) { delete out.roll; delete out.ended; delete out.levelled; }
    return out;
  }
  private static fell(lines: string[], i: number): boolean { return / falls\.$/.test(lines[i] ?? ''); }
  // The strike the damage after it came from: one that hits whoever takes it ("Rharash hits the mud." before "The mud
  // takes 11 slashing damage"), not whatever else happened just before.
  private static struck(line: string, damage: string | undefined): boolean {
    const target = / takes \d+ /.test(damage ?? '') ? damage!.split(' takes ')[0]! : '';
    return !!target && line.toLowerCase().includes(`hits ${target.toLowerCase()}`);
  }
  static sentence(line: string): string { return line.charAt(0).toUpperCase() + line.slice(1); }
  private static up<T extends { who: string }>(x: T): T { return { ...x, who: this.sentence(x.who) }; }

  // "Elen gains 10 experience. Bran gains 10 experience." → "Elen and Bran each gain 10 experience." (and the same for
  // experience for something seen through: "…each gain 300 experience: the fever, seen through."): by what each
  // gained, as it was made (Gained), never by the words.
  private static shared(lines: Owned[]): Owned[] {
    const out: Owned[] = [];
    for (const line of lines) {
      const m = line.gained, prior = m ? out.at(-1)?.gained : undefined;
      if (m && prior && prior.amount === m.amount && prior.what === m.what) {
        // A name was capitalised as the start of its own sentence ("The Ninth Assessor gains…"); inside a list it is
        // not.
        const names = [...prior.who.split(/, | and /), m.who]
          .map((n, i) => i ? n.replace(/^(The|A|An) /, w => w.toLowerCase()) : n);
        const was = out.at(-1)!.ended, who = `${names.slice(0, -1).join(', ')} and ${names.at(-1)}`;
        out[out.length - 1] = this.other(`${who} each gain ${m.amount} experience${m.what}.`,
          { gained: { ...m, who }, ...was && line.ended ? { ended: { ...was, who, gain: 'each gain' } } : {} });
      } else { out.push(line); }
    }
    return out;
  }
}
// A line as it is tidied, and whether it is still the line it was made as (see told).
type Owned = Tidied & { own?: boolean };
