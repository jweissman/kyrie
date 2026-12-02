import type { ExchangeLine } from './narrator';
import type { Typed } from './line-moments';
import { ScreenEconomy } from './screen-economy';

// Turning the lines a command produced into what a player reads: sentences start with a capital, one fight is told
// by its turning points rather than every blow, and what everyone gained is said once.
export class Narration {
  // Tidied lines keep the kind of the line they were made from ("Wenna takes 7 slashing damage (8 HP left)" is
  // the event it was); one made of several (two who each gain experience) is an event.
  // moments: what the engine said each line is, by the line (LineMoments.told), kept by the line as tidied: one only
  // set in a sentence's case as its own (its who so too), one made of several (two who each gain experience for one
  // thing seen through) as what they were together; one tidied into other words is no longer that line.
  static tidied(lines: ExchangeLine[], fight: boolean, moments: Map<string, Typed> = new Map()): ExchangeLine[] {
    const made = lines.map(l => ({ l, text: this.tidy([l.text])[0] }));
    for (const m of made) { this.cased(moments, m.l.text, m.text!); }
    // Only the blows are condensed: what a rule said as the fight ended (a captor's, a band's plea) had been taken for
    // a blow and dropped (Gosse's Company's GOS-13: the company thrown in the river, and never told so).
    const kept = new Set(made.filter(m => m.l.kind !== 'fight').map(m => m.text!));
    return this.tidy(lines.map(l => l.text), fight ? lines.length : 0, kept, moments)
      .map(text => ({ ...made.find(m => m.text === text)?.l ?? { kind: 'event' as const }, text }));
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
  // A fight is told by its turning points; what is kept besides (what a rule said as it ended) is kept whole.
  static tidy(lines: string[], blows = 0, kept: ReadonlySet<string> = new Set(),
    moments: Map<string, Typed> = new Map()): string[] {
    // One of the company's blows told with what they have left; a foe's with nothing counted (its dice are the
    // chronicle's alone: the owner, 7 November).
    let clean = lines.map(l => this.sentence(l.replace(/ \((\d+) HP; [^)]*\)/, ' ($1 HP left)').replace(/ \(roll [^)]*\)/, '')
      .replace(/(passes|fails) the (\w+) save \([^)]*\)/, (_m, verb: string, stat: string) =>
        `${verb === 'passes' ? 'resists' : 'fails to resist'} (${stat})`)));
    // How the fight ended is said once, by the fight; who is down after it is still said.
    const end = clean.find(l => this.ends.test(l));
    if (end) {
      clean = clean.map(l => l !== end && l.startsWith(end) ? l.slice(end.length).trim() : l).filter(Boolean);
    }
    // "Wenna is down" after "Wenna falls" says it twice.
    clean = clean.filter(l => {
      const down = /^(.+) (?:is|are) down\.$/.exec(l)?.[1]?.split(/, | and /);
      return !down || !down.every(n => clean.includes(`${n} falls.`));
    });
    clean = this.shared(clean, moments);
    // "Elen takes the silver from the chest." or "Nera hands Torch to Elen." says it already: "Elen gains 1 Torch." (or
    // "Elen takes the silver.") adds nothing.
    clean = clean.filter(l => {
      const m = /^(.+) (?:gains 1|takes) (.+)\.$/.exec(l);
      // Not by an engine update ("Odile gains 15 experience: found an antique compass."), which leaves the flow for the
      // log: the act is the flow's (the owner, 29 November).
      return !m || !clean.some(o => o !== l && !ScreenEconomy.update(o) && o.includes(m[1]!) && o.includes(m[2]!));
    });
    // A fight was told blow by blow as it happened; afterwards only how it turned out is told again, and the blow
    // that felled each who fell, since the last of them was struck as the fight's own page closed.
    if (!blows || clean.length <= 6) { return clean; }
    const told = new RegExp('falls|fight is (won|lost)|clear of the fight|neither side|ground is yours|experience|dies'
      + '|reaches level|flees|gets away|(is|are) down|at you|yields?\\.$');
    return clean.filter((l, i) => told.test(l) || kept.has(l) || this.fell(clean, i + 1)
      || (this.fell(clean, i + 2) && this.struck(l, clean[i + 1]))).map(l => l.replace(/ \((?:d20 |rolled \d)[^)]*\)/, ''));
  }
  private static fell(lines: string[], i: number): boolean { return / falls\.$/.test(lines[i] ?? ''); }
  // The strike the damage after it came from: one that hits whoever takes it ("Rharash hits the mud." before "The mud
  // takes 11 slashing damage"), not whatever else happened just before.
  private static struck(line: string, damage: string | undefined): boolean {
    const target = / takes \d+ /.test(damage ?? '') ? damage!.split(' takes ')[0]! : '';
    return !!target && line.toLowerCase().includes(`hits ${target.toLowerCase()}`);
  }
  static sentence(line: string): string { return line.charAt(0).toUpperCase() + line.slice(1); }
  // A line's moment kept for it as tidied: where tidying only set its case, its who set so too.
  private static cased(moments: Map<string, Typed>, was: string, now: string): void {
    const m = moments.get(was);
    if (!m || was === now || now !== this.sentence(was)) { return; }
    moments.set(now, { ...m.roll ? { roll: this.up(m.roll) } : {}, ...m.ended ? { ended: this.up(m.ended) } : {},
      ...m.levelled ? { levelled: this.up(m.levelled) } : {} });
  }
  private static up<T extends { who: string }>(x: T): T { return { ...x, who: this.sentence(x.who) }; }

  // "Elen gains 10 experience. Bran gains 10 experience." → "Elen and Bran each gain 10 experience." (and the same for
  // experience for something seen through: "…each gain 300 experience: the fever, seen through.")
  static shared(lines: string[], moments: Map<string, Typed> = new Map()): string[] {
    const out: string[] = [];
    for (const line of lines) {
      const m = /^(.+) gains (\d+) experience(: [^.]+)?\.$/.exec(line);
      const prior = m && out.length ? /^(.+?) (?:each gain|gains) (\d+) experience(: [^.]+)?\.$/.exec(out.at(-1)!)
        : null;
      if (m && prior && prior[2] === m[2] && prior[3] === m[3]) {
        // A name was capitalised as the start of its own sentence ("The Ninth Assessor gains…"); inside a list it is
        // not.
        const names = [...prior[1]!.split(/, | and /), m[1]!]
          .map((n, i) => i ? n.replace(/^(The|A|An) /, w => w.toLowerCase()) : n);
        const was = moments.get(out.at(-1)!)?.ended, who = `${names.slice(0, -1).join(', ')} and ${names.at(-1)}`;
        out[out.length - 1] = `${who} each gain ${m[2]} experience${m[3] ?? ''}.`;
        if (was && moments.get(line)?.ended) {
          moments.set(out.at(-1)!, { ended: { ...was, who, gain: 'each gain' } });
        }
      } else { out.push(line); }
    }
    return out;
  }
}
