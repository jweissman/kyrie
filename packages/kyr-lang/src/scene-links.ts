import type { Change } from './module';
import { ModuleSource } from './module-source';
import { SceneConditions } from './scene-conditions';
import { SceneHeads } from './scene-heads';
import { SceneNames } from './scene-names';
import type { PageWhere } from './scene-pages';
import type { ScenePage } from './scene-types';
import { WordedFacts } from './worded-facts';

// Where a line of a script leads (`-> the pit, lit`, `-> next`, `-> back`, `-> again`), and what the link writes: the
// page's `_open` flag, which its own choices wait on, or nothing at all, where the page's head says when it stands
// (`SCENE THE PIT, LIT at pit when the pit is lit`). A condition is a question. The page stands when the pit is lit,
// whatever leads there; that the pit is lit is said at the choice that lights it, `(the pit is lit) -> the pit, lit`
// (DR-410, OR-11258: a link had written whatever its page's condition took to be true, so that a word changed in the
// glossary changed what a choice far from it did).
//   A page a choice may leave shut: one whose condition is not known to hold once the choice is made, by what holds
// where it is offered and what it does. Named with the facts missing, for the lint to say at the choice's line.
export interface ShutPage { file: string; line: number; to: string; when: string; missing: string[] }
export class SceneLinks {
  // A page's name as Kyr, less its own module's (`wayworn-cult.ledger-shown`).
  static flag(id: string, front: Record<string, string>): string {
    const mine = (front.module ?? front.id ?? '').split('.')[0]!;
    return SceneNames.ident(id.startsWith(`${mine}.`) ? id.slice(mine.length + 1) : id);
  }
  // Each page's condition as its head says it (`… when the pit is lit`).
  static heads(pages: readonly ScenePage[]): Map<string, string> {
    return new Map(pages.flatMap(p => {
      const when = /(?:^|\s)when\s+(.*)$/.exec(p.head)?.[1];
      return when ? [[SceneNames.ident(p.id), when.trim()] as const] : [];
    }));
  }
  // `next`: the page after this one in its file (SceneLowering's pages, by order).
  static next(link: string, at: PageWhere): string {
    if (link !== 'next') { return link; }
    const after = at.order?.[at.order.indexOf(at.page) + 1];
    if (!after) { throw new Error(`${at.file}: -> next on ${at.page}, the last page of its file`); }
    return after;
  }
  // The page a link leads to; none for `again` and `back`, which change nothing.
  private static page(link: string | undefined, at: PageWhere): string | undefined {
    return !link || link === 'again' || link === 'back' ? undefined : this.flag(this.next(link, at), at.front);
  }
  // What a link writes: a page opened, where no condition of its own says when it stands.
  static writes(link: string | undefined, at: PageWhere, who: string): string[] {
    const to = this.page(link, at);
    return !to || at.heads?.has(to) ? [] : [`Assert ${to}_open(${who}).`];
  }
  // Keeps a page the choice at this line may leave shut. held: what holds where the choice is offered. made: what it
  // does; none, where its words are not all changes, and nothing is said of it.
  static shut(link: string | undefined, at: PageWhere,
    by: { line: number; who: string; held: readonly string[]; made?: readonly Change[] }): void {
    const to = this.page(link, at), when = to && at.heads?.get(to);
    // Once a line: a choice that spends a counter is a row for each left.
    if (!when || !by.made || at.shut.some(s => s.file === at.file && s.line === by.line && s.to === link)) { return; }
    const after = /^after\s+([\w.-]+)$/.exec(when), asked = SceneConditions.piece(after
      ? `${this.flag(after[1]!, at.front)}_done(${by.who})`
      : SceneHeads.said(when, at.file, by.line).replace(/\byou\b/g, by.who));
    const missing = new WordedFacts(SceneConditions.read(by.held)).after(by.made).missing(asked);
    if (missing.length) {
      at.shut.push({ file: at.file, line: by.line, to: link!, when,
        missing: missing.map(p => ModuleSource.condition(p)) });
    }
  }
}
