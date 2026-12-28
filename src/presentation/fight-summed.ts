import type { Owned, Tidied } from './narration';
import { FightEnd } from '../fight-end';
import { Words } from './words';

// A fight told by its turning points (Narration), summed: who fell and who got away, each once and counted by kind, and
// what it cost the company. By the events each line was made from (fell, fled, won, left), never by their words ("The
// beetle gets away." had been told twice over).
export class FightSummed {
  // The lines of a fight that tell it (keep, its turning points), each made as the telling has it.
  static of(lines: readonly Owned[], keep: (l: Owned, i: number) => boolean, made: (l: Owned) => Tidied): Tidied[] {
    const told = this.felled(this.cost(lines).filter(keep)).map(l => {
      const line = made(l);
      return l.cost ? { ...line, text: `${line.text} ${l.cost}` } : line;
    });
    return this.counted(told, this.alike(lines));
  }
  // Who fell, and which foes got away, each once, at the first; several of one name counted. One that fell and one that
  // fled, alike, are one and one: "The centipede gets away. The fight is won: the centipede has fallen." had told of
  // two as of one (alike; OR-13155).
  private static counted(lines: readonly Tidied[], alike: ReadonlySet<string>): Tidied[] {
    return this.each(this.each(lines, { by: 'fell', does: ['falls', 'fall'], alike }),
      { by: 'fled', does: ['gets away', 'get away'], alike });
  }
  private static each(lines: readonly Tidied[], { by, does, alike }: { by: 'fell' | 'fled';
    does: [one: string, several: string]; alike: ReadonlySet<string> }): Tidied[] {
    const all = new Map<string, number>(), said = new Set<string>();
    for (const l of lines) { if (l[by]) { all.set(l[by], (all.get(l[by]) ?? 0) + 1); } }
    return lines.flatMap(l => {
      const who = l[by];
      if (!who) { return [l]; }
      if (said.has(who)) { return []; }
      said.add(who);
      const k = all.get(who)!, many = `${Words.upper(Words.many(k, Words.bare(who)))} ${does[k === 1 ? 0 : 1]}.`;
      return k === 1 && !alike.has(who) ? [l] : [{ kind: 'event', text: many, ...l.run ? { run: l.run } : {} }];
    });
  }
  // Whom a fight's lines name both as fallen and as got away.
  private static alike(lines: readonly Tidied[]): ReadonlySet<string> {
    const fell = new Set(lines.flatMap(l => l.fell && !l.ours ? [l.fell] : []));
    return new Set(lines.flatMap(l => l.fled && fell.has(l.fled) ? [l.fled] : []));
  }
  // A fight won with every one of the other side fallen says it once, at its end (FightEnd.felled): "The revenant
  // falls." and "The fight is won over the revenant." said it twice, on a first hour's screen of two fights; and so do
  // several kinds, three at most ("Two gnolls fall. The cur falls. The fight is won over Gnoll and the rest."). Of
  // those that stood, where one like them got away ("the other has fallen"). One who yielded keeps the falls and the
  // end apart.
  private static felled(lines: readonly Owned[]): Owned[] {
    const fled = new Set(lines.flatMap(l => l.fled ? [l.fled] : []));
    let out: Owned[] = [], falls: Owned[] = [];
    for (const l of lines) {
      if (l.fell && !l.ours) { falls.push(l); }
      const k = falls.length, kinds = this.kinds(falls, fled);
      if (l.won && k && k === l.won.over && kinds.length <= 3) {
        const told = new Set(falls);
        out = out.filter(o => !told.has(o));
        out.push({ ...l, text: FightEnd.felled(Words.listed(kinds), k > 1, l.won) });
      } else { out.push(l); }
      if (l.concluded) { falls = []; }
    }
    return out;
  }
  // Who fell, each kind once and counted, in the order they fell: "two gnolls", "the cur"; "the other" where one like
  // them got away.
  private static kinds(falls: readonly Owned[], fled: ReadonlySet<string>): string[] {
    const all = new Map<string, number>();
    for (const f of falls) { all.set(f.fell!, (all.get(f.fell!) ?? 0) + 1); }
    return [...all].map(([who, k]) => {
      const many = Words.many(k, Words.bare(who));
      if (!fled.has(who)) { return k > 1 ? many : who.replace(/^an? /i, 'the '); }
      return k > 1 ? `the other ${many}` : all.size > 1 ? `the other ${Words.bare(who)}` : 'the other';
    });
  }
  // What each fight cost the company, at its end, its blows not told: whoever is worse for it and still up, by how much
  // and what they have left. Who fell in it is said apart.
  private static cost(lines: readonly Owned[]): Owned[] {
    let hurt = new Map<string, { lost: number; hp: number; down?: true }>();
    return lines.map(l => {
      if (l.left) {
        const { who, lost, hp } = l.left, was = hurt.get(who);
        hurt.set(who, { lost: (was?.lost ?? 0) + lost, hp, ...hp <= 0 || was?.down ? { down: true } : {} });
      }
      if (l.from !== 'end') { return l; }
      const worse = [...hurt].filter(([, h]) => h.lost > 0 && !h.down);
      hurt = new Map();
      return worse.length ? { ...l, cost: `It cost ${Words.listed(worse.map(([who, { lost, hp }], i) =>
        `${who} ${lost}${i ? '' : ' HP'} (${hp} left)`))}.` } : l;
    });
  }
}
