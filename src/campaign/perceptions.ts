import { Nearby } from './nearby';
import { LineIndex, EntityIndex, ObservationText, ModuleWriter, type Module, type World, KyrObservations, Delta,
  type Changed, type Entity, type WorldDelta, type Observation, type WorldRule } from 'kyr-lang';
import type { CampaignEvent } from '../record/command-event';
import { CampaignTick, type Happening, type TickHost } from './campaign-tick';

// What the player's company perceives after a command: what happened near it, what its place is now like, and
// what it learned by this command (a fact already known is not discovered again).
export class Perceptions {
  // Seeing is knowing: each perceived observation that teaches a fact the company did not know is committed as known
  // and witnessed, and told as a discovery; what a reading teaches is known as read, the writing's account of it.
  static witness(module: Module, world: World, player: string | undefined, seen: CampaignEvent['perceptions']) {
    if (!player || !seen) { return { changes: [], told: [], noted: [] }; }
    // One near a variable is seen as an instance (glow@iron_lamp): it teaches what its declaration does (audit, F5).
    const ids = new Set(seen.filter(p => p.kind === 'observation').map(p => p.id.split('@')[0]!));
    const heard = new Set(seen.filter(p => p.kind === 'event').map(p => p.id.split('@')[0]!));
    const observed = LineIndex.of(module.observations).picked(ids).filter(o => o.teaches),
      said = LineIndex.of(module.rules).picked(heard).filter(r => r.teaches);
    const [news, told] = [this.unknown(world, player, observed), this.unknown(world, player, said)];
    const facts = [...new Set([...news, ...told].map(o => o.teaches!))];
    const how = this.how(module, news, told);
    return { changes: facts.flatMap(f => [{ kind: 'assert' as const, call: ModuleWriter.call('knows', player, f) },
      ...how.from.has(f) ? [{ kind: 'assert' as const, call: ModuleWriter.call('toldBy', player, how.from.get(f)!, f) }]
        : how.heard.has(f) ? []
        : [{ kind: 'assert' as const, call: ModuleWriter.call(how.read.has(f) ? 'readIn' : 'witnessed', player, f) }]]),
    told: facts.map(f => ({ id: f, kind: 'discovery' as const,
      text: ObservationText.render(EntityIndex.of(module.entities).byId.get(f)!.name, world) })),
    // How the event's changes record it, so the journal can say when it was seen.
    noted: facts.map(f => ({ sign: '+' as const, name: 'knows', args: [player, f] })) };
  }
  // What of these teaches something the company does not know yet.
  private static unknown<T extends { teaches?: string }>(world: World, player: string, lines: T[]): T[] {
    return lines.filter(x => !world.test(ModuleWriter.call('knows', player, x.teaches!)));
  }
  // How each fact taught was come by, where it was not seen. Read, from a writing. Heard from someone: talk overheard
  // where someone keeps travellers (the brothers gone up the hill), heard there; words said by someone (an Event's
  // `said by`: Morrow's threat through the grate), heard from them. Heard and from no one: a sound, which is known
  // and never witnessed where nothing seen taught it too (a whisper in the dark, Wenna's "Morrow hangs my father at
  // noon", had been "seen for yourself": careful-reader-v3-2, OR-10046).
  private static how(module: Module, observed: Observation[], said: WorldRule[])
    : { read: Set<string>; from: Map<string, string>; heard: Set<string> } {
    const read = new Set(module.relations.some(r => r.name === 'readIn')
      ? observed.filter(o => o.aspect === 'reading').map(o => o.teaches!) : []);
    const told = module.relations.some(r => r.name === 'toldBy');
    // A sound of someone (`as sound of wenna`) is their word: "Morrow hangs my father at noon", heard in the dark.
    const from = new Map(told ? [...said.flatMap(r => r.by ? [[r.teaches!, r.by] as const] : []),
      ...observed.filter(o => o.aspect === 'sound' && o.about && !o.about.startsWith('?')).map(o => [o.teaches!, o.about!] as const),
      ...observed.filter(o => o.aspect === 'hearsay').map(o => [o.teaches!, o.place] as const)] : []);
    // Nor is what a rule says somebody has told (voiced: a trouble brought up by whoever knows of it).
    const seen = new Set([...observed.filter(o => o.aspect !== 'sound'), ...said.filter(r => !this.voiced(r))].map(o => o.teaches!));
    return { read, from, heard: new Set([...observed.filter(o => o.aspect === 'sound'), ...said.filter(r => !r.by && this.voiced(r))]
      .map(o => o.teaches!).filter(f => !seen.has(f))) };
  }
  // Whether somebody has told the company something unasked (word.kyrt's rumours) among what it perceived.
  private static newsIn(module: Module, perceived: CampaignEvent['perceptions']): boolean {
    const told = LineIndex.of(module.observations);
    return !!perceived?.some(p => p.kind === 'observation' && told.picked([p.id.split('@')[0]!])
      .some(o => o.aspect === 'hearsay' && o.anchor === 'near'));
  }
  // Whether what a rule says is somebody's word: said by them, or written by the rule itself as told.
  private static voiced(r: WorldRule): boolean {
    return !!r.by || r.effects.some(e => e.call.name === 'toldBy' && e.call.args[2] === r.teaches);
  }
  // What the company perceives after a command, and learns by it, settled: what it learns may show it more (once
  // the cart is found, the brother kneeling by it), and the world's rules answer it (a conclusion drawn from what was
  // read, an ending on that: see CampaignTick.answer); all that is seen, learned and answered in the same moment, a few
  // times over at most. Each thing perceived is told once; what is learned, and what the rules then do, is committed
  // to the host, and noted among the command's changes; answered says whether the rules did anything.
  // parting: what somebody it was talking with said as it walked off from them (TalkOver), told after the rest, unless
  // somebody where it has come to has news for it too: one of them an act, and theirs keeps.
  static settle(host: TickHost, seen: { before: World; after: World; happenings: Happening[]; first?: boolean;
    parting?: NonNullable<CampaignEvent['perceptions']> }):
    { perceptions: CampaignEvent['perceptions']; noted: WorldDelta; answered: boolean } {
    // Its module read as it stands (host.module): the rules' answer may bring something into the world.
    const player = host.playerActor;
    // What a life's first page showed is known from it, though its first act has changed what stands there: Wenna's
    // word in the dark, told over the first match, had been "seen for yourself" by the light of the second (OR-10877).
    // Answered with what the act itself taught (since), so that a milestone it earns is told with it (OR-8577).
    let since = host.world;
    const opened = seen.first ? this.witness(host.module, seen.before, player,
      this.after(host.module, { before: seen.before, after: seen.before, player, happenings: [] })) : undefined;
    if (opened?.changes.length) { host.commitWorld(host.world.apply(opened.changes)); }
    let world = host.world, perceived = this.after(host.module, { ...seen, player }), answered = false;
    if (seen.parting?.length && !this.newsIn(host.module, perceived)) {
      perceived = [...perceived ?? [], ...seen.parting];
    }
    const all = [...opened?.told ?? [], ...perceived ?? []], noted: Changed[] = [...opened?.noted ?? []];
    let came: readonly Entity[] = [];
    for (let pass = 0; perceived && pass < 3; pass++) {
      const learned = this.witness(host.module, world, player, perceived);
      if (!learned.changes.length && host.world === since) { break; }
      host.commitWorld(host.world.apply(learned.changes));
      noted.push(...learned.noted);
      all.push(...learned.told);
      const known = host.world, said = CampaignTick.answer(host, since);
      if (host.world !== known) {
        answered = true; host.refreshProjection();
        const { changes, introduced } = host.world.delta(known);
        noted.push(...changes); came = came.concat(introduced ?? []);
      }
      world = since = host.world;
      perceived = this.after(host.module, { ...seen, player, after: world, happenings: said });
      all.push(...(perceived ?? []).filter(p => !all.some(a => a.kind === p.kind && a.id === p.id)));
    }
    // What is learned is told as the company knows it at the end of the moment: word of the hobs' hold, with the
    // name the same word gave the place, not what it looks like to a stranger (see KitWord).
    const told = all.map(p => p.kind === 'discovery'
      ? { ...p, text: ObservationText.render(EntityIndex.of(host.module.entities).byId.get(p.id)!.name, world) } : p);
    return { perceptions: told.length || perceived ? told.filter((p, i) => told.findIndex(a => a.kind === p.kind
      && a.id === p.id) === i) : undefined, noted: Delta.made(noted, came), answered };
  }
  static after(module: Module, seen: { before: World; after: World; player: string | undefined;
    happenings: Happening[] }): CampaignEvent['perceptions'] {
    const { before, after, player, happenings } = seen;
    if (!player || !(module.observations?.length || happenings.length)
      || !after.test(ModuleWriter.call('able', player))) { return undefined; }
    // In the dark without a light, what a place looks like goes unseen (and what it would teach, unlearned); what is
    // heard or felt there is perceived, and teaches (The House That Grows' 14: told, and its lesson not learned).
    const dark = module.queries.some(q => q.name === 'benighted') && after.test(ModuleWriter.call('benighted', player));
    return [...happenings,
      ...KyrObservations.read(after, player, dark, Nearby).map(o => ({ ...o, kind: 'observation' as const })),
      ...after.related('knows', player).filter(r =>
         !before.test(ModuleWriter.call('knows', player, r.args[1]!))).map(r => ({
        id: r.args[1]!, text: ObservationText.render(EntityIndex.of(module.entities).byId.get(r.args[1]!)!.name, after),
        kind: 'discovery' as const }))];
  }
}
