import { SceneConditions } from './scene-conditions';
import { SceneHeads, type Head } from './scene-heads';
import type { Beat, ScenePage } from './scene-types';

type Guarded = Beat & { guards: readonly string[]; line: number };
// What an ENDING page tells besides its one passage (OR-12860): each of its guarded lines (`[when barnPaid(party)]
// *…*`), told after the rest where its guard holds as the ending is reached, the language's `also when`. They are
// written after the rest, as they are told. A CHAPTER has none: its lines are one passage.
export class SceneEndings {
  static parted(page: ScenePage, file: string): { rest: Beat[]; besides: Guarded[] } {
    const besides = page.kind === 'ENDING' ? page.beats.filter(this.guarded) : [];
    const told: Beat[] = page.beats.filter(b => b.kind === 'narration' || b.kind === 'plain' || b.kind === 'speech');
    const early = besides.find(b => told.indexOf(b) < told.length - besides.length);
    if (early) {
      const said = 'text' in early ? early.text : 'words' in early ? early.words : '';
      throw new Error(`${file}:${early.line}: ${said ? `${said}: ` : ''}a guarded line of an ending is told after the `
        + 'rest, where its guard holds: write it after them');
    }
    return { rest: page.beats.filter(b => !besides.some(x => x === b)), besides };
  }
  private static guarded(b: Beat): b is Guarded { return 'guards' in b && b.guards.length > 0; }
  // What a line's own guard asks, as one condition.
  static held(b: Guarded, file: string, conditions: (head: Head) => string[]): string {
    const head = SceneHeads.guards(b.guards, { when: [], once: false, after: [] }, file, b.line);
    return SceneConditions.join(conditions(head));
  }
}
