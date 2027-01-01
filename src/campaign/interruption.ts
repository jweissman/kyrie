import { EntityIndex, type Operator, type Predicate, type World, ModuleWriter, KyrObservations, Transitions } from 'kyr-lang';
import { Nearby } from './nearby';
import { Happenings, type Happening } from './happening';

// What broke an act off, as it is told, and the perception whose words those are, where they are one's (its id).
export interface BrokenBy { text: string; quotes?: string }
export interface Watch {
  predicate?: Predicate; held: boolean; present: Set<string>; heard: number; started: number;
  // For a watchful activity: what the company saw where it is as it began, by observation.
  seen?: string[];
  // What was seen where it is as any activity began: whoever comes is told as they are then seen.
  looked: string[];
  // Who let the company be where it is as it began.
  easy: string[];
  // Whether the company was in the dark as it began: a light can only give out on one that had it.
  dark?: boolean;
  // Whether the company sleeps while it lasts (its transition's Meanwhile), and wakes only for what must be answered.
  asleep?: true;
}
// An activity the company can be interrupted in (a wait, a rest, a rite) passes a watch at a time. It stops when its
// interruption comes to hold having not held when it began (someone arrives), or when something happens that the
// company perceives where it is, but somebody's going about their day (Happenings.passes); a watchful one also when
// anyone comes or goes, or what is seen there changes. What stopped it is told. One it sleeps through is broken by
// what must be answered alone (Happenings.wakes): whatever else is said while it sleeps waits for the morning, and is
// told as it wakes (OR-12523).
export class Interruption {
  // Whether an act may be broken off as it runs: its transition's watch says what may (Transitions.watch).
  static breaks(action: Operator): boolean { return !!Transitions.watch(action)?.until; }
  static begin(world: World, action: Operator, player: string | undefined, elapsed: number): Watch | undefined {
    // The watch is its transition's (Transitions.watch): what may break it off, and whether it is watchful.
    const kept = Transitions.watch(action), until = kept?.until;
    if (!(until || kept?.watchful) || !player) { return undefined; }
    return { ...until ? { predicate: until } : {},
      held: !!until && world.test(until), present: this.present(world, player), heard: 0,
      started: elapsed, looked: this.lines(world, player).map(o => o.id),
      easy: this.easy(world, player), dark: this.dark(world, player),
      ...kept?.meanwhile?.some(call => call.name === 'asleep') ? { asleep: true as const } : {},
      ...kept?.watchful ? { seen: this.lines(world, player).map(o => o.id) } : {} };
  }
  // Why the activity stops after this watch, if it does.
  static check(watch: Watch, world: World, player: string, happenings: Happening[]): BrokenBy | undefined {
    const heard = happenings.slice(watch.heard).findLast(h => (watch.asleep ? Happenings.wakes(h)
      : !!watch.seen || !Happenings.passes(h)));
    if (heard) { return Interruption.quoting(heard); }
    const text = this.changes(watch, world, player);
    return text === undefined ? undefined : { text };
  }
  static quoting(told: { id: string; text: string }): BrokenBy { return { text: told.text, quotes: told.id }; }
  private static changes(watch: Watch, world: World, player: string): string | undefined {
    const changed = watch.seen && this.changed(watch, world, player);
    if (changed) { return changed; }
    if (!watch.predicate || watch.held || !world.test(watch.predicate)) { return undefined; }
    // The light gone is said as itself, not as something changing; but only where there was a light to go. A watch
    // kept in the dark broken off by what came to it had been told as a light giving out (Half the Hive's friction 15,
    // HTH-15): what came is told instead, as it is seen or heard there.
    if (!watch.dark && this.dark(world, player)) {
      return this.unlit;
    }
    // In the dark, what came is what is heard of it, not its name.
    const names = [...this.present(world, player)].filter(id => !watch.present.has(id));
    const heard = this.lines(world, player).find(o => !watch.looked.includes(o.id))?.text;
    if (heard && watch.dark) { return heard; }
    if (names.length) { return this.arrival(world, player, names, watch.looked); }
    // One who was here already, and let the company be for a time that is up (Kell, once his captain's word was).
    const easy = this.easy(world, player), turned = watch.easy.find(id => !easy.includes(id) && watch.present.has(id));
    return heard ?? (turned ? `${this.bare(world, turned)} will let you be no longer.` : 'Something changes where you are.');
  }
  private static easy(world: World, player: string): string[] {
    return world.relates('tolerates')
      ? world.related('tolerates').filter(r => r.args[1] === player).map(r => r.args[0]!) : [];
  }
  // The ids and words of what the company perceives where it stands, by the language's reader (KyrObservations).
  private static lines(world: World, player: string) {
    return Nearby.seen(world, player, false);
  }
  // Whether the company is in the dark where it stands (benighted): what is seen there, or seen to happen, is not told.
  static dark(world: World, player: string | undefined): boolean {
    if (!player) { return false; }
    return world.module.queries.some(q => q.name === 'benighted') && world.test(ModuleWriter.call('benighted', player));
  }
  // Someone has come or gone, or something seen here is new: what it is, as it is seen.
  private static changed(watch: Watch, world: World, player: string): string | undefined {
    const present = this.present(world, player);
    const came = [...present].filter(id => !watch.present.has(id));
    const went = [...watch.present].filter(id => !present.has(id));
    if (came.length) { return this.arrival(world, player, came, watch.looked); }
    if (went.length) { return this.moved(world, went, 'goes'); }
    return this.lines(world, player).find(o => !watch.seen!.includes(o.id))?.text;
  }
  // Who has come, as they are seen coming (the Mower walking the crest, stooping), where something new here is about
  // them (by the observation's own subject, never by finding their name in its words: the architecture review's P0);
  // else by name without the role: "The Mower comes where you are."
  private static arrival(world: World, player: string, ids: string[], looked: string[]): string {
    const seen = this.lines(world, player)
      .find(o => !looked.includes(o.id) && !!o.about && ids.includes(o.about));
    return seen?.text ?? this.moved(world, ids, 'comes');
  }
  private static bare(world: World, id: string): string {
    return (world.module.entities.find(e => e.id === id)?.name ?? id).split(', ')[0]!;
  }
  private static moved(world: World, ids: string[], verb: 'comes' | 'goes'): string {
    const who = ids.map(id => this.bare(world, id)).join(' and ');
    const plural = ids.length > 1, said = verb === 'comes' ? `${plural ? 'come' : 'comes'} where you are`
      : `${plural ? 'go' : 'goes'} away`;
    return `${who.charAt(0).toUpperCase()}${who.slice(1)} ${said}.`;
  }
  // A rest broken off says so before what broke it, for what it did not mend (careful-reader-v3-4, P104: broken by the
  // hanging, a rest had left one hit point and no word why).
  static readonly unrested = 'Your rest is broken.';
  // And so does a search: a room gone over in front of somebody who warned the company off had told the warning alone,
  // and they were taken for what was found (OR-14243).
  // But for the light gone, which says by itself that there is no going on.
  static cutShort(action: Operator, why: string): string {
    return this.rests(action) ? `${this.unrested} ${why}`
      : this.searches(action) && why !== this.unlit ? `Your search is broken off. ${why}` : why;
  }
  private static readonly unlit = 'Your light gives out, and there is no going on with it in the dark.';
  private static searches(action: Operator): boolean { return action.resolve?.name === 'rummage'; }
  // Whether an act is a rest, which mends nothing where it is broken off, whenever its price was paid.
  static rests(action: Operator): boolean { return action.resolve?.name === 'recover'; }
  // What broke off a long activity is what is told; the time it ran is the clock's to say.
  static told(_watch: Watch, why: BrokenBy, _elapsed: number): BrokenBy { return why; }
  // The other groups where the company is.
  private static present(world: World, player: string): Set<string> {
    const here = world.one('at', player), { byId } = EntityIndex.of(world.module.entities);
    // Only those the company notices: Sister Ysolde, unseen, was said to come where it was (the review's A6).
    // Of those that stand there alone: every fact of the world had been listed for it, twice each watch that passed, a
    // third of what a wait took.
    return new Set((here ? world.relatedTo('at', here) : []).filter(r => r.args[0] !== player
      && byId.get(r.args[0]!)?.type === 'group' && KyrObservations.noticed(world, r.args[0]!, player)).map(r => r.args[0]!));
  }
}
