import { SceneNames } from './scene-names';
import { ScenePages, type PageWhere } from './scene-pages';
import type { ScenePage } from './scene-types';

// A set (OR-5840; doc/design/direction-2026-12-01-authoring.md): a place written as a page, its ways out and what is
// seen there, so that an adventure's sets are script and not fenced Kyr.
//   SET quay: the sloop-quay, room within maing at 1, 0 outdoors       Place quay "the sloop-quay" is room within …
//   EXIT west_plank: the gangway, steps to deck                        Passage west_plank "the gangway" is steps
//                                                                        between quay and deck.
//   EXIT dock_road: the road down, road to road taking 10 minutes      … between quay and road taking 10 minutes.
//   [when the ear is not known] *A tall man sits.*          Observe quay_scene at quay when … "A tall man sits.".
// What the place is after its name is Kyr's own words after `is`; a way's after its kind and where it goes, as Kyr's
// after `between`. What is seen is told as a SITUATION's prose is, a run at a time, each the place's sight
// (`<place>_scene`); a fence in it is Kyr in place.
export class SceneSets {
  static readonly exit = /^EXIT\s+(\w+)\s*:\s*("(?:[^"\\]|\\.)*"|[^,]+?)\s*,\s*(\w+)\s+to\s+([\w-]+)(.*)$/;
  static lower(page: ScenePage, at: PageWhere): void {
    const set = SceneNames.set(page.head), id = SceneNames.ident(page.id);
    if (!set || /\bwhen\b/.test(set.is)) {
      throw new Error(`${at.file}:${page.line}: SET ${page.id}: Name, <kind> [within <place>] [at x, y] … (a set holds `
        + 'always: what is seen there may be guarded, line by line)');
    }
    ScenePages.emit(at, page.line, `Place ${id} ${JSON.stringify(set.name)} is ${set.is.replace(/\.$/, '')}.`);
    const seen: ScenePage['beats'] = [];
    for (const b of page.beats) {
      const exit = b.kind === 'plain' && !b.guards.length ? this.exit.exec(b.text) : null;
      if (exit) { this.passage(exit, id, { at, line: b.line }); continue; }
      seen.push(b);
    }
    ScenePages.observes({ ...page, beats: seen }, { when: [], once: false, after: [], at: id },
      { ...at, page: `${id}_scene`, here: id });
  }
  private static passage(m: RegExpExecArray, from: string, by: { at: PageWhere; line: number }): void {
    const [, id, name, kind, to, rest] = m, place = by.at.names.place(to!);
    if (!place) { throw new Error(`${by.at.file}:${by.line}: EXIT ${id} to ${to}: no place the sets name`); }
    const named = name!.startsWith('"') ? name! : JSON.stringify(name!);
    ScenePages.emit(by.at, by.line, `Passage ${id} ${named} is ${kind} between ${from} and ${place}`
      + `${rest!.trim() ? ` ${rest!.trim().replace(/\.$/, '')}` : ''}.`);
  }
}
