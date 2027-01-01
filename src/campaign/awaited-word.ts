import { type SemanticRecord, LineIndex, type World } from 'kyr-lang';

// Whoever's own matter wants only the last word of it, and waits for that before telling the company of anything else
// (OR-14233): a core of a situation is open once all it waits on is resolved (the rim found on the dish, the fine on
// the heifer told of), and who it is of has no other news till it is. Come back to the mill with the levy struck out of
// the long book, a company had been told by the miller of a crew digging into a king's howe. Walked away from
// (Situations.leaving) it is open still.
export class AwaitedWord {
  // What is heard of someone unasked (word.kyrt's rumours), but for what they keep till then.
  static kept<T extends { id: string }>(world: World, seen: readonly T[]): readonly T[] {
    if (!(world.module.semantic ?? []).some(r => r.input.kind === 'situation')) { return seen; }
    const lines = LineIndex.of(world.module.observations);
    return seen.filter(s => !lines.picked([s.id.split('@')[0]!]).some(o => o.aspect === 'hearsay' && o.anchor === 'near'
      && this.by(world, o.place)));
  }
  static by(world: World, who: string): boolean {
    return (world.module.semantic ?? []).some(r => this.open(world, r, who));
  }
  private static open(world: World, { input, requires, phases, names }: SemanticRecord, who: string): boolean {
    if (input.kind !== 'situation') { return false; }
    const { incidents } = input.spec;
    const met = new Set(incidents.filter((_, n) => world.test(requires[n]!)).map(i => i.id));
    const last = incidents.filter(i => i.core && i.after?.length && i.of.some(x => (names?.entities[x] ?? x) === who));
    const before = last.length ? phases.find(p => p.id === 'before') : undefined;
    return !(before && world.test(before.holds)) && last.some(i => !met.has(i.id) && i.after!.every(x => met.has(x)));
  }
}
