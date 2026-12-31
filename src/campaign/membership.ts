import type { CreatureStore } from '../creature-store';
import { EntityIndex, LineIndex, ModuleWriter, type Module, type Operator, type World } from 'kyr-lang';
import type { CampaignActor } from './definition';
import { Items } from './items';

export interface LiveCache { base: CampaignActor[]; key: string; actors: CampaignActor[] }
interface Current { partyIds: string[]; inhabitants: Record<string, string[]>; enlisted?: Record<string, string>;
  released?: string[]; purses?: Record<string, number>; brought?: Record<string, string[]> }

// Who is in each group as play goes on. A campaign's actors are fixed when it loads; someone who joins the company
// moves their creatures into it, and their own group is left empty. Until anyone joins, the actors are the
// definition's own, so nothing that caches on them is disturbed.
export class Membership {
  // The one who plays, as the world has them: whose body the company's first is.
  static you(of: { module: Pick<Module, 'entities'>; partyIds?: readonly string[] }): string | undefined {
    const first = of.partyIds?.[0];
    return first === undefined ? undefined : EntityIndex.of(of.module.entities).bodied(first)?.id;
  }
  // The members who represent a group, including those currently with the company.
  static references(world: World, group: string): string[] {
    return [...world.relatedTo('memberOf', group), ...world.relatedTo('joinedAs', group)].map(f => f.args[0]!);
  }
  // The pronouns somebody goes by: their own, or, one of the company, those of whoever they were before they joined it.
  static pronouns(world: World, who: string): string | undefined {
    const joined = world.relates('joinedAs') ? world.one('joinedAs', who) : undefined;
    return (world.one('pronouns', who) ?? (joined && world.one('pronouns', joined)))?.replace(/^pron_/, '');
  }
  // The state as a command's checkpoint keeps it, apart from its world: copied, but for the lists of who is in each
  // group, which are replaced whenever who is in it changes (as here), never changed where they lie, so only their
  // record is copied. Copied whole, they were most of a checkpoint, some 0.26 ms an act (OR-9142). So with what the
  // country holds back and what waits to be staged (PendingPlacements, AwaitedStagings): each a list put in place of
  // the last, of entries nobody changes, 330,000 letters of them in a new life, copied for every act (OR-13587).
  static kept<T extends {
    inhabitants: Record<string, string[]>; world?: unknown; held?: readonly unknown[]; awaited?: readonly unknown[];
  }>(current: T): T {
    const { held, awaited } = current;
    const copy = structuredClone({ ...current, world: undefined, inhabitants: {}, ...held ? { held: [] } : {},
      ...awaited ? { awaited: [] } : {} }) as T;
    copy.inhabitants = { ...current.inhabitants };
    if (held) { copy.held = held; }
    if (awaited) { copy.awaited = awaited; }
    return copy;
  }
  static live(base: CampaignActor[], current: Current,
    cache?: LiveCache): { actors: CampaignActor[]; cache?: LiveCache } {
    const enlisted = current.enlisted ?? {};
    if (!Object.keys(enlisted).length && !current.released?.length) { return { actors: base }; }
    const key = current.partyIds.join();
    if (cache?.base === base && cache.key === key) { return { actors: cache.actors, cache }; }
    const actors = base.map(a => a.player ? { ...a, members: [...current.partyIds] }
      : enlisted[a.id] ? { ...a, members: [] } : Membership.left(a, current));
    return { actors, cache: { base, key, actors } };
  }
  // A group someone has left is who is in it now: a recruit gone home without one of theirs laid to rest on the way
  // (the architecture review's A22: the group still counted the one buried).
  private static left(a: CampaignActor, current: Current): CampaignActor {
    const now = current.inhabitants[a.id];
    return now && now.join() !== a.members.join() ? { ...a, members: [...now] } : a;
  }
  // What a command that changes the company resolves to: someone joins it (enlist), or one laid to rest leaves it
  // (inter).
  static resolves(resolve: { name: string }): boolean { return resolve.name === 'enlist' || resolve.name === 'inter'; }
  static resolve(at: Parameters<typeof Membership.enlist>[0], resolve: { name: string; args: string[] }): World {
    return resolve.name === 'enlist' ? this.enlist(at, resolve.args[0]!, resolve.args[1]!)
      : this.release(at, resolve.args[0]!);
  }
  // Someone joins the company: their creatures are the company's from now on, and no longer their group's members.
  // What they had of their own stays theirs, not the company's to spend (the company's coin is its members' purses
  // together: The Road the Star Came Down's silver went from 60 to 66 on hiring Teshen for 2): it is put by (purses)
  // while they are with the company, and is theirs again when they leave it (it was simply gone: the architecture
  // review's A22).
  static enlist(at: { current: Current; company?: string; module: Module; world: World; creatures?: CreatureStore },
    recruit: string, company: string): World {
    const { current } = at, members = current.inhabitants[recruit] ?? [];
    if (!members.length || company !== at.company) { throw new Error(`${recruit} cannot join ${company}`); }
    const lease = at.creatures?.acquire(members);
    try {
      for (const c of lease?.creatures.filter(x => x.state.gold > 0) ?? []) {
        current.purses = { ...current.purses, [c.id]: (current.purses?.[c.id] ?? 0) + c.state.gold };
        c.state.gold = 0;
      }
      // Called on again from where they waited, they have what they came with first, and the company's things still.
      for (const c of lease?.creatures.filter(x => !current.brought?.[x.id]) ?? []) {
        current.brought = { ...current.brought, [c.id]: (c.state.inventory ?? []).map(i => i.id) };
      }
      lease?.commit(lease.creatures);
    } finally { lease?.release(); }
    current.partyIds.push(...members);
    current.inhabitants[company] = [...current.partyIds];
    current.inhabitants[recruit] = [];
    current.enlisted = { ...current.enlisted, [recruit]: company };
    const world = Membership.sized(at.world, current, company);
    // Their creatures are no longer their group's members; who they now are among the company's is kept.
    const references = members.flatMap(id => at.module.entities.filter(e => e.creatureId === id).map(e => e.id));
    return world.apply(references.flatMap(r => [
      { kind: 'retract' as const, call: ModuleWriter.call('memberOf', r, recruit) },
      { kind: 'assert' as const, call: ModuleWriter.call('joinedAs', r, recruit) }]));
  }
  // Someone who joined the company and no longer travels with it (an author's rule sends them home; the company lets
  // them stay behind) leaves it: their bodies are their own group's again, as before they joined, and they are where
  // they were sent, or where the company is (the audit's F4: they stayed in the company). One laid to rest (inter) has
  // left already.
  static depart(at: { current: Current; company: string | undefined; module: Module; world: World;
    creatures?: CreatureStore }): World | undefined {
    const { current, company, module } = at;
    let world = at.world;
    if (!company) { return undefined; }
    const gone = Object.keys(current.enlisted ?? {}).filter(r => current.enlisted![r] === company
      && !world.test(ModuleWriter.call('travelsWith', r, company)));
    if (!gone.length) { return undefined; }
    for (const recruit of gone) {
      const refs = world.related('joinedAs').filter(f => f.args[1] === recruit).map(f => f.args[0]!);
      const bodies = refs.map(r => module.entities.find(e => e.id === r)?.creatureId)
        .filter((id): id is string => !!id && current.partyIds.includes(id));
      if (!bodies.length) { continue; }
      current.partyIds = current.partyIds.filter(id => !bodies.includes(id));
      current.inhabitants[company] = [...current.partyIds];
      current.inhabitants[recruit] = bodies;
      current.enlisted = Object.fromEntries(Object.entries(current.enlisted!).filter(([r]) => r !== recruit));
      if (!this.waits(world, recruit, company)) { Membership.settled(current, bodies, at.creatures); }
      Membership.repay(current, bodies, at.creatures);
      const here = world.one('at', recruit) ? undefined : world.one('at', company);
      world = world.apply([...refs.flatMap(r => [{ kind: 'retract' as const, call: ModuleWriter.call('joinedAs', r, recruit) },
        { kind: 'retract' as const, call: ModuleWriter.call('memberOf', r, company) },
        { kind: 'assert' as const, call: ModuleWriter.call('memberOf', r, recruit) }]),
        ...here ? [{ kind: 'assert' as const, call: ModuleWriter.call('at', recruit, here) }] : []]);
    }
    return Membership.sized(world, current, company);
  }
  // The company is the one who plays and at most three companions (the owner's ruling, 5 December): full, it can take
  // no one more, and a recruit's offer says so (FullReading) rather than dropping anyone.
  static readonly most = 4;
  static sized(world: World, current: Current, company: string): World {
    if (!world.module.relations.some(r => r.name === 'companyFull')) { return world; }
    const call = ModuleWriter.call('companyFull', company), full = current.partyIds.length >= Membership.most;
    return full === world.test(call) ? world : world.apply([{ kind: full ? 'assert' : 'retract', call }]);
  }
  // What joins someone the company has no room for (OR-8095, the owner, 9 December: "I don't feel like the party limit
  // is strictly enforced"): a band of two asked to join a company of three had made it five, companyFull being only
  // whether one more may come. Each command that joins a group is offered only where all of it fits; one that does not
  // is drawn and says so (crowded), never taken.
  static fits(o: Pick<Operator, 'resolve'>, current: Pick<Current, 'partyIds' | 'inhabitants'>): boolean {
    if (o.resolve?.name !== 'enlist') { return true; }
    const joining = Math.max(1, current.inhabitants[o.resolve.args[0]!]?.length ?? 1);
    return current.partyIds.length + joining <= Membership.most;
  }
  // What the grounding gives, less what joins more than the company has room for (a single command, none where it does
  // not fit). The same offer where nothing is left out, so that what keeps an offer by its identity still does.
  static fitted<T>(got: T, current: Pick<Current, 'partyIds' | 'inhabitants'>): T | undefined {
    if (Array.isArray(got)) {
      const ops = got as readonly Operator[];
      return (ops.every(o => this.fits(o, current)) ? ops : ops.filter(o => this.fits(o, current))) as T;
    }
    return got && typeof got === 'object' && 'resolve' in got && !this.fits(got as unknown as Operator, current)
      ? undefined : got;
  }
  // What would open for the company were it not full: the commands that join someone to it, grounded once in a world
  // where it has room, that are not offered here (read as a refused service is: FullReading); and, full or not, those
  // that would join more than it has room for (unfit).
  static crowded(at: { world: World; playerActor?: string; module: Module; offered(): readonly Operator[];
    readout: Pick<Current, 'partyIds' | 'inhabitants'>;
    operators: { applicable(w: World, actor: string, schemas: Set<string>): Operator[] } }): Operator[] {
    const { world, playerActor: actor } = at, full = actor && ModuleWriter.call('companyFull', actor);
    if (!actor || !full || !world.module.relations.some(r => r.name === 'companyFull') || !world.test(full)) {
      return actor ? this.unfit(at, actor) : [];
    }
    const joining = this.joining(at.module);
    const legal = new Set(at.offered().map(a => a.id));
    return at.operators.applicable(world.apply([{ kind: 'retract', call: full }]), actor, joining)
      .filter(op => !legal.has(op.id));
  }
  // Not full, those that would join more than it has room for: grounded here, and left out of the offer (fits).
  private static unfit(at: Parameters<typeof Membership.crowded>[0], actor: string): Operator[] {
    return at.operators.applicable(at.world, actor, this.joining(at.module)).filter(op => !this.fits(op, at.readout));
  }
  private static joining({ actions }: Module): Set<string> {
    return new Set(LineIndex.of(actions).resolving('enlist').map(a => a.id));
  }
  private static waits(world: World, who: string, company: string): boolean {
    return world.relates('waitsHere') && world.test(ModuleWriter.call('waitsHere', who, company));
  }
  // Parted with, they keep what they brought, and what they carry of the company's is the first member's (OR-13997:
  // what was bought for a hired hand had gone off with them). Whoever only waits keeps it all by them.
  private static settled(current: Current, bodies: string[], creatures?: CreatureStore): void {
    const own = new Set(bodies.flatMap(id => current.brought?.[id] ?? [])), first = current.partyIds[0];
    const known = bodies.filter(id => current.brought?.[id]);
    if (!creatures || !first || !known.length) { return; }
    Items.left(creatures, first, known, own);
    current.brought = Object.fromEntries(Object.entries(current.brought!).filter(([id]) => !bodies.includes(id)));
  }
  // What each who leaves had put by when they joined is theirs again.
  private static repay(current: Current, bodies: string[], creatures?: CreatureStore) {
    const owed = bodies.filter(id => current.purses?.[id]);
    if (!owed.length || !creatures) { return; }
    const lease = creatures.acquire(owed);
    try {
      for (const c of lease.creatures) { c.state.gold += current.purses![c.id]!; delete current.purses![c.id]; }
      lease.commit(lease.creatures);
    } finally { lease.release(); }
    if (!Object.keys(current.purses!).length) { delete current.purses; }
  }
  // A companion laid to rest leaves the company for good: they are no longer one of its members.
  static release(at: { current: Current; company?: string; module: Module; world: World }, reference: string): World {
    const { current } = at, member = at.module.entities.find(e => e.id === reference)?.creatureId;
    if (!member || !at.company || !current.partyIds.includes(member)) { throw new Error(`${reference} is not in the company`); }
    current.partyIds = current.partyIds.filter(id => id !== member);
    current.inhabitants[at.company] = [...current.partyIds];
    current.released = [...current.released ?? [], member];
    return Membership.sized(at.world, current, at.company).apply(['memberOf', 'fallen', 'awake', 'needsCare'].map(name => ({ kind: 'retract' as const,
      call: name === 'memberOf' ? ModuleWriter.call(name, reference, at.company!) : ModuleWriter.call(name, reference) })));
  }
}
