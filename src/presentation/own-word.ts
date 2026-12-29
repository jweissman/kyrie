import type { Call, Operator, Predicate, World } from 'kyr-lang';
import { ModuleWriter } from 'kyr-lang';

// A line that is a hero's to say for who they are (the owner, 29 December, DR-550: "Why yes, my dear, I do give a
// damn [high verve]"): one whose condition asks that a word of theirs be high or low (care.kyr). A skill is tried and
// may fail; a word is a licence, so its line rolls nothing. Which word opens it is read from the line's own condition,
// never declared beside it, and stands on its row in the owner's form (Choice.follows). One not theirs is not shown
// (DR-523). Of those one person could be told at once the page keeps the one that is most the hero's, the word
// furthest from the middle: four rows are too few for more.
export interface OwnWord { end: 'high' | 'low'; word: string }
interface Said { action: Operator }
// The world, and who of the company is the one who plays (GroupingContext).
interface Hero { world?: World; you?: string }
export class OwnWords {
  static of(p: Predicate): OwnWord | undefined {
    if (p.kind === 'and') { return this.of(p.left) ?? this.of(p.right); }
    return p.kind === 'call' ? this.asked(p) : undefined;
  }
  private static asked({ name, args }: Call): OwnWord | undefined {
    const word = /^persona_(\w+)$/.exec(args[1] ?? '')?.[1];
    return word && (name === 'high' || name === 'low') ? { end: name, word } : undefined;
  }
  static said(action: Operator): string | undefined {
    const own = this.of(action.requires);
    return own && `${own.end} ${own.word}`;
  }
  // The rows with, of the lines a word opens to one person, the one that is most the hero's.
  static most<R extends Said>(rows: readonly R[], hero: Hero): readonly R[] {
    const best = new Map<string, { row: R; far: number }>(), opened = new Set<R>();
    for (const row of rows) {
      const own = row.action.speaker ? this.of(row.action.requires) : undefined;
      if (!own) { continue; }
      opened.add(row);
      const far = this.far(hero, own), held = best.get(row.action.speaker!);
      if (!held || far > held.far) { best.set(row.action.speaker!, { row, far }); }
    }
    return opened.size < 2 ? rows : rows.filter(r => !opened.has(r) || best.get(r.action.speaker!)!.row === r);
  }
  // How far a word of the hero's own is from the middle of its scale (1 to 6).
  private static far({ world, you }: Hero, { word }: OwnWord): number {
    return world && you ? Math.abs(world.number(ModuleWriter.call('persona', you, `persona_${word}`)) - 3.5) : 0;
  }
}
