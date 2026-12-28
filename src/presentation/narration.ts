
// Turning the lines a command produced into what a player reads: sentences start with a capital, one fight is told
// by its turning points rather than every blow, and what everyone gained is said once.
import type { Typed } from './line-moments';
import { CombatPresenter } from './combat-presenter';
import { Words } from './words';
import { FightEnd } from '../fight-end';
import type { BattleState, CombatEvent } from '../model';
import { SecondPerson } from 'kyr-lang';

// Experience gained as its line says it (CombatPresenter.gained): who, how much, and what for (": the fever, seen
// through", or nothing). Set on the line as it is made (Narration.gain), so that several who each gain the same are
// said once (shared) by what they gained, never by the line's words (OR-5203).
export interface Gained { who: string; amount: string; what: string }
// A line as it is tidied: its words, what kind of line it is, what it is (Typed) and what it gained, as it was made.
// harm: the line tells harm done (made from a damage event), handed on past the tidying where hurt is not; item: of a
// thing got, the thing (its event's: OR-8131).
export type Tidied = { text: string; kind?: string; gained?: Gained; harm?: true; item?: string } & Typed;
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
  // Who fell, and which foes got away, each once, at the first; several of one name counted, by the event (fell, fled),
  // never its words ("The beetle gets away." had been told twice over).
  private static fallen(lines: Tidied[]): Tidied[] {
    return this.counted(this.counted(lines, 'fell', 'fall'), 'fled', 'get away');
  }
  private static counted(lines: Tidied[], by: 'fell' | 'fled', what: string): Tidied[] {
    const all = new Map<string, number>(), said = new Set<string>();
    for (const l of lines) { if (l[by]) { all.set(l[by], (all.get(l[by]) ?? 0) + 1); } }
    return lines.flatMap(l => {
      const who = l[by];
      if (!who) { return [l]; }
      if (said.has(who)) { return []; }
      said.add(who);
      const k = all.get(who)!;
      return k === 1 ? [l] : [this.made(this.other(`${Words.upper(Words.many(k, Words.bare(who)))} ${what}.`,
        l.run ? { run: l.run } : {}))];
    });
  }
  // A fight won with every one of the other side fallen says it once, at its end (FightEnd.felled): "The revenant
  // falls." and "The fight is won over the revenant." said it twice, on a first hour's screen of two fights; and so do
  // several kinds, three at most ("Two gnolls fall. The cur falls. The fight is won over Gnoll and the rest.").
  // One who yielded or got away keeps the falls and the end apart. By the events (fell, won), never by their words.
  private static felled(lines: Owned[]): Owned[] {
    let out: Owned[] = [], falls: Owned[] = [];
    for (const l of lines) {
      if (l.fell && !l.ours) { falls.push(l); }
      const k = falls.length, kinds = this.kinds(falls);
      if (l.won && k && k === l.won.over && kinds.length <= 3) {
        const told = new Set(falls);
        out = out.filter(o => !told.has(o));
        out.push({ ...l, text: FightEnd.felled(Words.listed(kinds), k > 1, l.won) });
      } else { out.push(l); }
      if (l.concluded) { falls = []; }
    }
    return out;
  }
  // Who fell, each kind once and counted, in the order they fell: "two gnolls", "the cur".
  private static kinds(falls: Owned[]): string[] {
    const all = new Map<string, number>();
    for (const f of falls) { all.set(f.fell!, (all.get(f.fell!) ?? 0) + 1); }
    return [...all].map(([who, k]) => k > 1 ? Words.many(k, Words.bare(who)) : who.replace(/^an? /i, 'the '));
  }
  // The words alone, tidied (a fight's page, the story's entry, which give no kinds): see told.
  // Each line once; but a fight's blows told alike are each a blow (two of a kind said by their kind, OR-7456): never
  // one dropped for another's words, so the blow that felled is told (the end is said once all the same).
  // A line said twice is said once, by its words the same. And a condition begun by using up a thing (used) that
  // another line names (names: the act's own telling) is told by that line already: an act's own telling and its
  // light's beginning ("Odo lights your torch." and "Odo lights a torch.": one torch lit, OR-8400), by what each is,
  // never by their words compared in other articles (OR-5203). A fight's blows are each their own. How a fight ended
  // is said once for each fight, by its end (bout): the second of two fights won in one command ends "The fight is
  // won." too (OR-8701).
  static once<L extends { text: string; kind: string } & Typed>(lines: L[]): L[] {
    const keys = lines.map(l => l.utterance !== undefined ? `part:${l.utterance}`
      : `words:${l.text}${l.concluded && l.bout !== undefined ? `#${l.bout}` : ''}`);
    return lines.filter((l, i) => ((l.kind === 'fight' && !l.concluded) || keys.indexOf(keys[i]!) === i)
      && !(l.used && lines.some(o => o !== l && o.names?.includes(l.used!))));
  }
  static tidy(lines: Tidied[], blows = 0): string[] { return this.told(lines, blows).map(l => l.text); }
  // Experience gained, as its event says it and its line tells it (CombatPresenter.experience), never by the line's
  // words (OR-5203).
  static gain(e: CombatEvent, state: BattleState): { gained?: Gained } {
    if (e.type !== 'gain') { return {}; }
    const who = SecondPerson.who(CombatPresenter.called(state, e.target));
    const gained = CombatPresenter.experience(e, who);
    return gained ? { gained } : {};
  }
  // Coming somewhere, the place is told first and then what happened in it, as the stage sets it; the journeys had
  // told a rule's remark on the handprints before the place that showed them (Half the Hive's friction 16, HTH-16).
  // Hurt on the way in (a trap's blade), what happened comes before the place, whose telling says what it left (play
  // 9 read "The hidden switch has gone off, and is spent." before "A scything blade swings through the air."): known
  // by a line made from a damage event (harm), never by "takes N damage" in its words (OR-5203).
  static placeFirst(moved: boolean | undefined, lines: readonly { harm?: true }[]): boolean {
    return !!moved && !lines.some(l => l.harm);
  }
  // A fight is told by its turning points; what is kept besides (kept: what a rule said as it ended) is kept whole.
  private static told(lines: Tidied[], blows = 0, kept: (l: Tidied) => boolean = Narration.none): Tidied[] {
    // One of the company's blows told with what they have left; a foe's with nothing counted (its dice are the
    // chronicle's alone: the owner, 7 November). own: each line still as it was made, its words only set so.
    let clean: Owned[] = lines.map(l => this.retold(l));
    // How the fight ended is said once, by the fight's first line of its end; a later one says only who it left down
    // (down), never matched by its words. Of several fights in one command, each fight's, by its end (bout: OR-8701).
    const ends = new Map<number | undefined, number>();
    clean.forEach((l, i) => { if (l.concluded && !ends.has(l.bout)) { ends.set(l.bout, i); } });
    clean = clean.flatMap((l, i) => !l.concluded || ends.get(l.bout) === i ? [l]
      : l.fates ? [this.other(l.fates, { kind: 'fight' })] : l.down?.length ? [this.other(this.downed(l.down), { down: l.down })] : []);
    // "Wenna is down" after "Wenna falls" says it twice: who fell, by the fall's event (fell), and who is down after
    // the fight, by the company's state (down), never by the words of either.
    const fell = new Set(clean.flatMap(l => l.fell ? [l.fell] : []));
    clean = clean.filter(l => l.concluded || !l.down?.length || !l.down.every(n => fell.has(n)));
    clean = this.shared(clean);
    // "Elen takes the silver from the chest." or "Nera hands Torch to Elen." says it already: "Elen gains 1 Torch." (or
    // "Elen takes the silver.") adds nothing.
    // The thing got is the line's own (got, and its thing: item, from its event), said already by a line that names
    // it (names: the act's own telling, by the things its author's words refer to), never matched in either's words
    // (OR-5203). Not by an engine update, which leaves the flow for the log: the act is the flow's (the owner, 29
    // November).
    clean = clean.filter(l => {
      const thing = l.got && l.item;
      return !thing || !clean.some(o => o !== l && !o.update && o.names?.includes(thing));
    });
    // A fight was told blow by blow as it happened; afterwards only how it turned out is told again, and the blow
    // that felled each of the company who fell, struck as the fight's own page closed (OR-8564: a foe's felling blow
    // had been told too, so that a fight of two wisps came back as seven lines; a foe's fall says it).
    if (!blows || clean.length <= 6) { return clean.map(l => this.made(l)); }
    // The turning points (Typed: turning), who is down, who fell (foes alike counted: Narration.fallen), and the blow
    // that felled one of the company (the next line their fall, or the one after it their fall of whom this one hit):
    // by each line's event, never its words. A line made from no event of the fight (what came at the company, a
    // rule's words) is no blow, and is told.
    return this.fallen(this.felled(clean.filter((l, i) => !l.from || l.turning || l.concluded || !!l.down?.length
      || (l.own && kept(l)) || !!clean[i + 1]?.ours
      || (!!clean[i + 2]?.ours && !!l.hit && l.hit === clean[i + 1]?.hurt)))
      // Its dice the chronicle's alone, said without them as its event says it (bare: see retold), never cut out of its
      // words (OR-5203).
      // The fight told in one paragraph (ToldLines.paragraphs), and not a rule's words among it.
      .map(l => ({ ...this.made(l.bare === undefined ? l : this.other(l.bare)), ...kept(l) ? {} : { run: 'fight' } })));
  }
  // Who a fight left down, as its end says them ("Wenna is down.", "Wenna and Bran are down.").
  static downed(down: string[]): string {
    return `${this.sentence(Words.listed(down))} ${down.length === 1 && down[0] !== 'you' ? 'is' : 'are'} down.`;
  }
  // A line as it is made again: in its sentence's case, its counts and dice as the telling says them (see told). Its
  // who set so too where only its case changed; where its words changed, it is no longer what it was.
  // Its words as the telling says them, from its event (Typed's retold, CombatPresenter.retold), where they are still
  // the words it was made with; never rewritten from its words (OR-5203).
  // And, where its words are still those it was made with, its words without its dice (undiced: bare), as a fight
  // condensed says it.
  private static retold(l: Tidied): Owned {
    const out = this.recased(l), dice = l.undiced;
    return dice && dice.made === l.text && out.text === this.sentence(l.text)
      ? { ...out, bare: this.sentence(dice.to) } : out;
  }
  private static recased(l: Tidied): Owned {
    const text = this.sentence(l.retold && l.retold.made === l.text ? l.retold.to : l.text);
    if (text === l.text) { return { ...l, own: true }; }
    const { roll, ended, levelled, gained, ...rest } = l;
    if (text !== this.sentence(l.text)) { return { ...rest, text, own: true }; }
    return { ...rest, text, own: true, ...roll ? { roll: this.up(roll) } : {},
      ...ended ? { ended: this.up(ended) } : {}, ...levelled ? { levelled: this.up(levelled) } : {},
      ...gained ? { gained: this.up(gained) } : {} };
  }
  // A line made of others, or tidied into other words: an event, and nothing else of what it was.
  private static other(text: string, also: Partial<Tidied> = {}): Owned { return { kind: 'event', text, ...also }; }
  // What a line was to its fight's condensing (from, turning, hit, hurt), and what its words name or its condition was
  // begun by (names, used), are the tidying's alone, not handed on.
  private static made(l: Owned): Tidied {
    const out = { ...l, ...l.hurt ? { harm: true as const } : {} };
    delete out.own; delete out.from; delete out.turning; delete out.hit; delete out.hurt; delete out.retold;
    delete out.ours; delete out.undiced; delete out.bare; delete out.bout; delete out.names; delete out.used;
    delete out.won;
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
  static sentence(line: string): string { return line.charAt(0).toUpperCase() + line.slice(1); }
  private static up<T extends { who: string }>(x: T): T { return { ...x, who: this.sentence(x.who) }; }

  // "Elen gains 10 experience. Bran gains 10 experience." → "Elen and Bran each gain 10 experience." (and the same for
  // experience for something seen through: "…each gain 300 experience: the fever, seen through."): by what each
  // gained, as it was made (Gained), never by the words.
  // Who each gained it are kept as they are said together (names), never split back out of the words that say them.
  private static shared(lines: Owned[]): Owned[] {
    const out: Owned[] = [];
    let names: string[] = [];
    for (const line of lines) {
      const m = line.gained, prior = m ? out.at(-1)?.gained : undefined;
      if (m && prior && prior.amount === m.amount && prior.what === m.what && out.at(-1)!.bout === line.bout) {
        // A name was capitalised as the start of its own sentence ("The Ninth Assessor gains…"); inside a list it is
        // not.
        names = [...names, m.who.replace(/^(The|A|An) |^You$/, w => w.toLowerCase())];
        const was = out.at(-1)!.ended, who = this.sentence(`${names.slice(0, -1).join(', ')} and ${names.at(-1)}`);
        out[out.length - 1] = this.other(`${who} each gain ${m.amount} experience${m.what}.`,
          { gained: { ...m, who }, update: true, ...line.bout === undefined ? {} : { bout: line.bout },
            ...was && line.ended ? { ended: { ...was, who, gain: 'each gain' } } : {} });
      } else { out.push(line); names = m ? [m.who] : []; }
    }
    return out;
  }
}
// A line as it is tidied, and whether it is still the line it was made as (see told).
// bare: its words without its dice, as a fight condensed says it (see retold).
type Owned = Tidied & { own?: boolean; bare?: string };
