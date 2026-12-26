import type { Promoted, Why } from './glance-types';
import type { Candidate } from './promotion';

// Of the acts the resting scene led with, those a lens keeps in sight above it where it draws them nowhere (OR-240,
// OR-10270): a lens only filters rows, and never leaves the company without the way on (AGENTS.md: "Lenses only
// filter rows; they never change the world"). Kept, in the order the four drew them, three at most, so that the lens
// keeps a place of its own:
// - what will not wait (a danger, the dark, an answer owed, a way the last act opened: tier 0);
// - what carries the aim followed on (its gold, its step: continuing);
// - the scene's own act (why own: "Sit in the straw and wait", "Climb out past Morrow's rider", the pit's only acts,
//   had gone with the Wait lens; careful-reader-v3-6, P86, P91-P92);
// - what the last act opened where the company stayed, what its telling just pointed to (Candidate.opened), and a way
//   the lines told name (Candidate.pointed);
// - and a way out of the scene, the first the four led with, where the lens draws no way of its own (the shrine of
//   Arawn, a bed for one at 1 of 12, had gone with the Talk lens: P105), given a place among the three wherever the
//   rest would fill them (Morrow's yard: two words to him and the attack, the steps down behind).
// A row drawn by its opener or its command is drawn.
export class LensKept {
  static readonly most = 3;
  static readonly continuing: readonly Why[] = ['advance', 'named', 'toward', 'bound', 'kin', 'about'];
  private static readonly ways: ReadonlySet<Candidate['kind']> = new Set(['way', 'step', 'travel']);
  // led: the scene's four, as drawn; drawn: every act the lens draws; cands: every candidate, by its choice.
  static of(led: readonly Promoted[], drawn: readonly { choice: string; command?: string }[],
    cands: ReadonlyMap<string, Candidate>): Promoted[] {
    const ids = new Set(drawn.flatMap(a => [a.choice, ...a.command ? [a.command] : []]));
    const undrawn = led.filter(a => !ids.has(a.choice) && !(a.command && ids.has(a.command))
      && !(a.for && ids.has(a.for)));
    // A way of the lens's own at a hazard's risk stands for no way led with that has none (OR-10554: "To the air
    // shaft — risk the humming thing" had stood for "To the old stope").
    // So the way kept is one with none where the four led with any: the far bank at the Fishwater's risk had been kept,
    // and the lower bank's way, dry, was on no row under the people's lens or the time's (OR-11665).
    const ways = undrawn.filter(a => this.way(a, cands)), way = ways.find(a => !this.risked(a, cands)) ?? ways[0];
    const out = drawn.some(a => this.way(a, cands) && (!way || this.risked(way, cands) || !this.risked(a, cands)))
      ? undefined : way;
    const kept = undrawn.filter(a => a !== out && this.keeps(a, cands.get(a.choice)));
    // The way out has a place among them, the last where they are more: the rest stand above it in the four's order.
    const room = this.most - (out ? 1 : 0), chosen = new Set([...kept.slice(0, room), ...out ? [out] : []]);
    return undrawn.filter(a => chosen.has(a));
  }
  // A way's going, never an act done at it that moves no one: the things lens's "Draw out what is in the foot of the
  // stair" had stood for its way out, and the barrow's "To the cross-chamber" was on no row of it (s0's thief, the told
  // walk of 26 December).
  // A way gone by at a hazard's risk is a going (risk: "To the cross-chamber — risk the magical rune", s0's prince's
  // mage, whose people's lens had drawn nothing at all).
  private static readonly going: ReadonlySet<string> = new Set(['go', 'risk']);
  private static risked(a: { choice: string }, cands: ReadonlyMap<string, Candidate>): boolean {
    return cands.get(a.choice)?.does === 'risk';
  }
  private static way(a: { choice: string }, cands: ReadonlyMap<string, Candidate>): boolean {
    const c = cands.get(a.choice);
    return !!c && this.ways.has(c.kind) && (!c.exit || c.choice === c.exit || c.kind === 'travel'
      || this.going.has(c.does ?? ''));
  }
  private static keeps(a: Promoted, c: Candidate | undefined): boolean {
    return !!a.continues || a.tier === 0 || this.continuing.includes(a.why) || a.why === 'own' || !!c?.pointed
      || !!c?.opened;
  }
}
