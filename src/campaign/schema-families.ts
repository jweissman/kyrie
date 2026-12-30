import { ModuleLine } from 'kyr-lang';
import { type Call, type Module, type Operator, type Predicate, EntityIndex } from 'kyr-lang';
import type { CampaignView } from '../campaign-view';

// Which of a campaign's schemas could have an act offered on a thing (OR-5412): what a reader of a few rows grounds,
// not every act the company could take (the attention where a leg comes: AttentionReads). Each answer is a superset
// of the schemas any such act can come from: an act is done to a thing by being bound to it, said by it, or changing
// something of it by name; and an act is offered only where every fact its condition requires holds. One for each
// module's operators (Operators.families); what it files, filed as first asked, and only that: a whole index of the
// module's names had been a world's heap more (the gate's heap a turn keeps).
export class SchemaFamilies {
  // By the type of each parameter but the actor's (a row is bound to a thing only through a parameter its type admits,
  // or any for an entity's); those that search a place.
  private typing?: Map<string, Operator[]>;
  private search?: ReadonlySet<string>;
  // By each name a schema says itself (its speaker's and its changes'), by the speaker alone, and each schema's
  // positive facts at the top of its condition, the facts before what a query asks (the cheaper first, the first that
  // fails ending it): as asked.
  private readonly naming = new Map<string, readonly string[]>();
  private readonly speaking = new Map<string, readonly string[]>();
  private readonly requiring = new Map<string, readonly Call[]>();
  // The acts it was made over, to carry what it found to the families of a module joined from its own (see carry).
  private readonly acts: readonly Operator[];
  constructor(private readonly module: Module, from?: SchemaFamilies) {
    this.acts = module.actions.slice();
    const added = from && ModuleLine.brought(from.acts, module.actions);
    if (from && added) { this.carry(from, added); }
  }
  // What the families of the module this one's was made from (the same module grown by a thing given, or one joined
  // to more: ModuleLine) found, with the acts it brought, wherever they stand (sets, all of it; OR-4881: the first
  // telling leg after either had named and typed every act of the world again, the attention's 7 to 11 ms of the leg).
  private carry(from: SchemaFamilies, added: readonly Operator[]) {
    if (from.typing) {
      this.typing = new Map([...from.typing].map(([t, acts]) => [t, [...acts]]));
      for (const a of added) { this.type(this.typing, a); }
    }
    if (from.search) { this.search = new Set([...from.search, ...added.filter(a => a.searchPlace).map(a => a.id)]); }
    for (const [id, kept] of from.naming) { this.naming.set(id, [...kept, ...this.namedIn(added, id)]); }
    for (const [who, said] of from.speaking) {
      this.speaking.set(who, [...said, ...added.filter(a => a.speaker === who).map(a => a.id)]);
    }
    for (const [id, atoms] of from.requiring) { this.requiring.set(id, atoms); }
  }
  // The schemas whose acts could be done to these (ArrivalAttention.on: bound to one but as the doer or the site, said
  // by one, or changing something of one): said by one, or changing something of one by name; or bound to one through
  // a parameter its type admits, where what the schema requires of that parameter alone (each positive fact of its
  // condition that reads no other parameter but the actor) holds of it. The company itself is what every act is done
  // by: all of them.
  on(campaign: CampaignView, ids: readonly string[]): Set<string> {
    const types = EntityIndex.of(this.module.entities).byId, out = new Set<string>();
    if (ids.includes(campaign.playerActor ?? '')) { return new Set(this.module.actions.map(a => a.id)); }
    this.name(ids.filter(x => x));
    for (const id of ids.filter(x => x)) {
      for (const s of this.named(id)) { out.add(s); }
      const type = types.get(id)?.type ?? '';
      for (const s of [...this.typed().get(type) ?? [], ...this.typed().get('entity') ?? []]) {
        if (!out.has(s.id) && this.bindable(campaign, s, { id, type })) { out.add(s.id); }
      }
    }
    return out;
  }
  // The marvels of the world (`Marvel.`: marvel(thing)), wherever they are.
  marvels(campaign: CampaignView): string[] {
    const w = campaign.world;
    return w.relates('marvel') ? w.related('marvel').map(r => r.args[0]!) : [];
  }
  // What it files of every act, and what names these (the world's marvels, asked at every telling leg), filed while
  // the player reads (AttentionReads.ready), not at the first telling leg.
  ready(ids: readonly string[] = []): void {
    this.typed(); void this.searching; this.name(ids);
  }
  // Those that search a place (Operator.searchPlace).
  get searching(): ReadonlySet<string> {
    return this.search ??= new Set(this.module.actions.filter(a => a.searchPlace).map(a => a.id));
  }
  // With an ask, the acts its informants speak, which word it (OwnWords.unasked): an ask's rows are then the whole's.
  worded(schemas: ReadonlySet<string>, informants: readonly string[]): Set<string> {
    const out = new Set(schemas);
    for (const who of informants) {
      let said = this.speaking.get(who);
      if (!said) {
        said = this.module.actions.filter(a => a.speaker === who).map(a => a.id); this.speaking.set(who, said);
      }
      for (const s of said) { out.add(s); }
    }
    return out;
  }
  private named(id: string): readonly string[] { return this.naming.get(id) ?? []; }
  // Those that name each of these, for all of them not asked of before at one reading of the acts (OR-13573: a leg that
  // came among ten marvels and beasts had gone through every act of the world ten times).
  private name(ids: readonly string[]) {
    const fresh = new Map(ids.filter(id => !this.naming.has(id)).map(id => [id, [] as string[]]));
    if (!fresh.size) { return; }
    for (const a of this.module.actions) {
      this.file(fresh, a, a.speaker);
      for (const c of a.success ?? []) { for (const id of c.call?.args ?? []) { this.file(fresh, a, id); } }
    }
    for (const [id, acts] of fresh) { this.naming.set(id, acts); }
  }
  private file(by: ReadonlyMap<string, string[]>, a: Operator, id: string | undefined) {
    const named = id === undefined ? undefined : by.get(id);
    if (named && named.at(-1) !== a.id) { named.push(a.id); }
  }
  // Those of these acts said by one, or changing something of one by name.
  private namedIn(acts: readonly Operator[], id: string): string[] {
    return acts.filter(a => a.speaker === id || (a.success ?? []).some(c => c.call?.args.includes(id))).map(a => a.id);
  }
  private type(typed: Map<string, Operator[]>, a: Operator) {
    for (const t of new Set((a.parameters ?? []).filter(p => p.name !== 'actor').map(p => p.type))) {
      (typed.get(t) ?? typed.set(t, []).get(t)!).push(a);
    }
  }
  private typed(): Map<string, Operator[]> {
    if (this.typing) { return this.typing; }
    const typed = new Map<string, Operator[]>();
    for (const a of this.module.actions) { this.type(typed, a); }
    return this.typing = typed;
  }
  private bindable(campaign: CampaignView, schema: Operator, { id, type }: { id: string; type: string }): boolean {
    const names = new Set((schema.parameters ?? []).map(p => p.name)), actor = campaign.playerActor ?? '';
    const atoms = this.atoms(schema), world = campaign.world;
    return (schema.parameters ?? []).some(p => p.name !== 'actor' && (p.type === 'entity' || p.type === type)
      && atoms.every(a => !a.args.includes(p.name)
        || a.args.some(x => x.startsWith('?') || (names.has(x) && x !== p.name && x !== 'actor'))
        || world.test(a, { actor, [p.name]: id })));
  }
  private atoms(schema: Operator): readonly Call[] {
    let kept = this.requiring.get(schema.id);
    if (!kept) {
      const queries = new Set(this.module.queries.map(q => q.name));
      kept = SchemaFamilies.conjoined(schema.requires)
        .sort((x, y) => Number(queries.has(x.name)) - Number(queries.has(y.name)));
      this.requiring.set(schema.id, kept);
    }
    return kept;
  }
  // The positive facts at the top of a condition's conjunction.
  private static conjoined(p: Predicate): Call[] {
    return p.kind === 'and' ? [...this.conjoined(p.left), ...this.conjoined(p.right)] : p.kind === 'call' ? [p] : [];
  }
}
