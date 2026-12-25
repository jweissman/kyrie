import { DeclaredLines, SceneLowering, type SceneText } from 'kyr-lang';
import { SceneTexts } from '../../src/cli/scene-texts';

// The stable ids of a module's declarations (OR-7875): what saves, replays, kept traces and the register key on. A
// raise to scene scripts keeps every one; the raiser fails where the lowered scripts and the Kyr left beside them
// declare another set than the Kyr it raised, and test/small/scene-raise-ids holds the raised adventures to theirs.
export class RaisedIds {
  private static readonly head = new RegExp(String.raw`^ {2,}(Topic|Action|Observe|Rule|Ending|Chapter|Person|Thing`
    + String.raw`|Place|Discovery|Milestone|Promise|Measure|Entity|Relation|Query|Kind|Passage) (\w+)`, 'gm');
  // Relations stand several to a line.
  private static readonly relations = /\bRelation (\w+)\(/g;
  // Each declaration as `Keyword id`.
  static of(kyr: string): Set<string> {
    return new Set([...[...kyr.matchAll(this.head)].map(m => `${m[1]} ${m[2]}`),
      ...[...kyr.matchAll(this.relations)].map(m => `Relation ${m[1]}`)]);
  }
  // The ids of Kyr and scripts together, the scripts lowered at once, as the module is read.
  static lowered(kyr: readonly string[], scenes: readonly SceneText[], root: string): Set<string> {
    const low = scenes.length
      ? SceneLowering.texts(scenes, SceneTexts.phrases(root), SceneTexts.links(root, scenes))
        .map(m => DeclaredLines.text(m.kyr)) : [];
    return this.of([...kyr, ...low].join('\n'));
  }
  // What one set has and the other lacks, each way.
  static diff(was: ReadonlySet<string>, now: ReadonlySet<string>): { lost: string[]; gained: string[] } {
    return { lost: [...was].filter(x => !now.has(x)).sort(), gained: [...now].filter(x => !was.has(x)).sort() };
  }
}
