import { Fold, type Leaf } from '../../src/presentation/fold';
import type { Frame } from '../../src/creation/protocol';
import type { PlaySession } from '../../src/session/play-session';
import { SceneModel } from '../../src/presentation/scene';
import { PlayerFrame } from '../../src/presentation/player-frame';
import { Undertakings } from '../../src/presentation/undertakings';
import { Glanced } from './glanced';
import { MarkTruth } from './mark-truth';

// The trust contracts read at a turn, as the page draws them (AGENTS.md: a pip has a witness, a lens's contents
// inherit its mark, the gold stays continuous to its destination; the owner, 29 November, night: "clear rewards not
// being marked, or marked in their conversation but the conversation not being so marked … 'misleading' gold marks,
// ie gold keeps telling me to return to the barrow but nothing is gold there anymore"). Three breaches, each said by
// the turn:
//   nested:  a talk's row at the place drawn plain (or without the gold) while its drawer is marked (or gold);
//   reward:  a row that pays the company coin, at the place or in a talk, drawn with no mark at all;
//   gold:    a gold row with no aim followed to say why, or one whose continuance names no row of the four.
export class TrustCensus {
  static of(session: PlaySession, turn: string): string[] {
    const g = Glanced.of(session), frame = g.frame();
    return [...this.nested(frame), ...this.rewards(session, frame), ...this.gold(session, frame)]
      .map(b => `${turn}: ${b}`);
  }
  // What a set of leaves is drawn as: its tone, or none.
  static tone(leaves: readonly Leaf[] | undefined, gilded = true): string | undefined {
    return leaves?.length ? Fold.mark(leaves, gilded)?.tone : undefined;
  }
  private static marks(frame: Frame): NonNullable<Frame['question']>['marks'] {
    return frame.question?.marks;
  }
  // A talk's row at the place against its drawer's pages.
  static nested(frame: Frame): string[] {
    const marks = this.marks(frame), out: string[] = [];
    if (!marks) { return out; }
    for (const sub of SceneModel.build(frame.screen).subjects.filter(x => x.kind === 'person')) {
      const id = `${sub.id}#talk`, row = this.tone(marks.led[id] ?? marks.rows[id] ?? marks.within[id]);
      const likeness = this.tone(Fold.subject(frame.leaf.glance, sub.id));
      const drawn = new Set(MarkTruth.pages(frame, sub.id).flatMap(p => [...p.rows]));
      // One tone a row (the chief, by the one precedence): breached where the drawer is marked and the row and the
      // likeness are plain, or the drawer holds the aim's gold and neither is gold.
      const marked = [...drawn].filter(t => t !== 'neutral'), held = [row, likeness].filter(Boolean);
      if ((marked.length && !held.length) || (drawn.has('gold') && !held.includes('gold'))) { out.push(`nested: ${sub.name}: drawer ${[...drawn].join('+')}, row ${row ?? 'plain'}, likeness ${likeness ?? 'plain'}`); }
    }
    return out;
  }
  // A row that pays (its act raises the company's coin) and is drawn plain.
  static rewards(session: PlaySession, frame: Frame): string[] {
    const marks = this.marks(frame), out: string[] = [];
    if (!marks) { return out; }
    const leaves = { ...marks.within, ...marks.rows, ...marks.led, ...marks.replies };
    for (const r of PlayerFrame.of(session.campaign).rows) {
      const pays = (r.action.success ?? []).some(c => c.kind === 'increase' && c.call?.name === 'quantity'
        && /gold/.test(JSON.stringify(c.call.args)) && ['actor', 'party'].includes(c.call.args[0] ?? ''));
      // (A sale is a trade of what the company has, never a reward: drawn plain by design. So is a day worked for a
      // day's wage, which whoever has a born crafter along is offered at every shop, every day: OR-14254.)
      if (!pays || r.action.movement || /^(sell|work_trade)/.test(r.action.schema ?? r.action.id)) { continue; }
      const id = r.choice.id, drawn = this.tone(leaves[id], false);
      if (id in leaves && !drawn) { out.push(`reward: ${(r.choice as { name?: string }).name ?? id} drawn plain`); }
    }
    return out;
  }
  // Gold only with an aim followed to say why, and the continuance's witness among what is offered.
  static gold(session: PlaySession, frame: Frame): string[] {
    const marks = this.marks(frame), g = frame.leaf.glance, out: string[] = [];
    if (!marks || !g) { return out; }
    const gold = Object.entries(marks.led).filter(([, l]) => this.tone(l) === 'gold').map(([id]) => id);
    if (!gold.length) { return out; }
    const aim = Undertakings.followed(session.campaign);
    if (!aim) { out.push(`gold: ${gold.join(', ')} with no aim followed`); return out; }
    const witness = g.continuance && 'witness' in g.continuance ? g.continuance.witness : undefined;
    if (!witness || !gold.includes(witness)) {
      out.push(`gold: ${gold.join(', ')} for "${aim.text}", the continuance ${JSON.stringify(g.continuance ?? null)}`);
    }
    return out;
  }
}
