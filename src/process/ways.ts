import { LineKept } from './line-kept';
import { ProcessMemo } from './process-memo';
import { WayBars } from './way-bars';
import { Harm } from '../rules/harm';
import { ModuleWriter, KeptPredicates, ObservationText, ItemNames, type Entity, type Module, type Predicate,
  WorldReads, KeptReading, type Kept, type Observation, type World, QueryIndex, KyrObservations } from 'kyr-lang';

// The ways from a place as read, and what they read (nothing where they read everything: see WorldReads).
type Read = Kept<readonly WayInfo[]>;
export type WayStatus = 'open' | 'blocked' | 'hazard' | 'guarded' | 'needs';
export interface WayInfo {
  passage: string; name: string; from: string; to: string; oneWay: boolean; status: WayStatus;
  reason?: string; via?: string;
  // Open to this company only because it holds what opens the thing that bars it (its key): said where it is looked at.
  keyed?: boolean;
  // What a hazard on it does to whoever goes first, on an average roll and on the worst (see Harm); and the thing that
  // does it.
  harm?: number; worst?: number; snare?: string;
}

// A way on from where the company stands: where it goes, whether nothing open crosses it, and then what bars it, where
// a thing does (the speaking door, sealed; the winch's wheel), or that someone there holds it (guarded); or, crossed
// but at a risk (a snare on it to handle in place first), risk.
export interface WayOn { to: string; barred: boolean; bars?: string; guarded?: true; risk?: boolean }

// The ways from a place as the world has them for one company (OR-10374: the runtime's to say, where the player had
// worked it out): first-class passages (connects/on/guards/needs/revealedBy), which of them show to it, and what
// physically stands in each. Reasons are the obstacle's own current description. Which ways it has walked or been told
// of, how they are listed and how a journey is laid over them are the player's (KnownWays, Passages).
export class Ways {
  // Whether what lies in wait where a way leads shows at its mouth to the company: something there that lurks
  // (lurks(band, place): the ambush's sign, DeepSounds), and light here to see the sign by; never in the dark. A
  // journey reads the mark, and stops at such a way's mouth (Travel), from here, never from a page built for it.
  static lurking(w: World, actor: string, here: string, there: string): boolean {
    return w.relates('lurks') && !this.unseen(w, actor, here) && this.lurkers(w, there)
      .some(g => w.one('at', g) === there && w.test(ModuleWriter.call('able', g)));
  }
  // Who lies in wait in a place: as it says, or wherever they are (liesLow: BandSounds).
  private static lurkers(w: World, there: string): string[] {
    return [...w.related('lurks').filter(r => r.args[1] === there), ...w.relates('liesLow') ? w.related('liesLow') : []]
      .map(r => r.args[0]!);
  }
  // Whether a way gone by from here to there is one there is no coming back by.
  static single(w: World, { passage, from, to }: Pick<WayInfo, 'passage' | 'from' | 'to'>): boolean {
    return w.relates('connects') && w.test(ModuleWriter.call('connects', passage, from, to))
      && !w.test(ModuleWriter.call('connects', passage, to, from));
  }
  // Every way that is the open country itself, from one end to the other (way_overland: RegionTracts).
  static overland(w: World): readonly { passage: string; from: string; to: string }[] {
    const kind = new Set(w.related('passageKind').filter(r => r.args[1] === 'way_overland').map(r => r.args[0]!));
    return w.related('connects').filter(c => kind.has(c.args[0]!))
      .map(({ args: [passage, from, to] }) => ({ passage: passage!, from: from!, to: to! }));
  }
  // The ways out of a place as they are built, and where each goes.
  static from({ world }: { world: World }, place: string): readonly { passage: string; to: string }[] {
    return world.related('connects').flatMap(({ args: [passage, at, to] }) => at === place
      ? [{ passage: passage!, to: to! }] : []);
  }
  // Whether a sign where the company stands shows a way to lead deeper (leadsDeeper: DeepTold's), with light to see it.
  static deeper(w: World, actor: string, here: string, there: string): boolean {
    return w.relates('leadsDeeper') && w.related('leadsDeeper', here).some(r => r.args[1] === there)
      && !this.unseen(w, actor, here);
  }
  // The places that the signs seen show as the way deeper, of the signs of these places.
  static shownDeeper(w: World, places: ReadonlySet<string>): string[] {
    return w.relates('leadsDeeper') ? w.related('leadsDeeper').flatMap(({ args: [at, to] }) =>
      places.has(at!) ? [to!] : []) : [];
  }
  // Whether it is too dark for the company to see a sign where it stands.
  private static unseen(w: World, actor: string, here: string): boolean {
    return QueryIndex.of(w.module, 'benighted') ? w.test(ModuleWriter.call('benighted', actor))
      : w.test(ModuleWriter.call('unlit', here));
  }
  // dark: whether the company is in the dark where it stands, where the asker has read it already (see ChartModel),
  // so that the ways read do not read it again: else read here.
  constructor(private world: World, private actor: string, private entities: Map<string, Entity>,
    private readonly benighted?: boolean) {}
  // Whether the company is in the pitch dark where it stands (see dark).
  static dark(world: World, actor: string): boolean {
    return world.declares('benighted') && world.test(ModuleWriter.call('benighted', actor));
  }
  supported(): boolean { return this.world.module.relations.some(r => r.name === 'connects'); }
  private first(p: Predicate): Record<string, string> | undefined {
    const next = this.world.solve(p, {}).next();
    return next.done ? undefined : next.value;
  }
  private call(name: string, ...args: string[]): Predicate { return ModuleWriter.call(name, ...args); }
  // The parts joined, kept by what they ask of which way (see KeptPredicates).
  private all(asked: string, ...parts: Predicate[]): Predicate {
    return KeptPredicates.of(`passage:${asked}`, () => parts.reduce((left, right) => ({ kind: 'and', left, right })));
  }
  // What bars a way, in its own words for the state it is in: a thing's, or a person's (whose words also ask that
  // they are able), not another place's that only mentions it (the hall's dead, guarding the stair, were described by
  // the bailey's footprints in the mud).
  describe(id: string): string | undefined {
    const state = this.world.one('state', id), observations = this.world.module.observations ?? [];
    const o = observations.find(x => x.about === id && Ways.asks(x.when, id, state))
      ?? observations.find(x => !x.about && x.when.kind === 'call' && Ways.asks(x.when, id, state));
    return o ? ObservationText.render(o.text, this.world) : undefined;
  }
  // Whether a condition asks that something is in a state (alone, or with more besides).
  private static asks(p: Predicate, id: string, state?: string): boolean {
    return p.kind === 'call' ? p.name === 'state' && p.args[0] === id && p.args[1] === state
      : p.kind === 'and' && (this.asks(p.left, id, state) || this.asks(p.right, id, state));
  }
  label(id: string): string { return ObservationText.label(this.world, id); }
  // "The webs are in the way.", not "the webs is" (play 9); felt, in the dark.
  static inTheWay(label: string, dark: boolean): string {
    const said = `${label} ${/[^siuo]s$/.test(label) ? 'are' : 'is'} in the way.`;
    return dark ? `In the dark, ${said}` : said.charAt(0).toUpperCase() + said.slice(1);
  }
  // A clause the rules have where the world declares it: that it does not hold.
  private unless(name: string, ...args: string[]): Predicate[] {
    return this.world.declares(name) ? [{ kind: 'not', value: this.call(name, ...args) }] : [];
  }
  private shut(passage: string): string | undefined {
    // Of a way's clauses, the words of the one that keeps it shut now (WorldConstructs.opening).
    const o = Ways.told(this.world.module).get(passage)?.find(x => new RegExp(`^${passage}__shut\\d*$`).test(x.id)
      && this.world.test(x.when));
    return o ? ObservationText.render(o.text, this.world) : undefined;
  }
  // What is told at each place and way, gone through once for a module: every observation of the world had been matched
  // over again for each way that was shut, for every page.
  private static told(module: Module): Map<string, Observation[]> {
    return ProcessMemo.of(module, 'told at', () => {
      const by = new Map<string, Observation[]>();
      for (const o of module.observations ?? []) {
        if (o.place) { by.set(o.place, [...by.get(o.place) ?? [], o]); }
      }
      return by;
    });
  }
  // In the pitch dark what bars a way is felt or heard, not seen as it looks (A Winter in Carth's friction 11).
  private dark(): boolean { return this.benighted ?? Ways.dark(this.world, this.actor); }
  visible(passage: string): boolean { return this.world.test(this.call('visibleTo', passage, this.actor)); }
  // The ways from a place, read once for each world and company (a world does not change; another is built for each
  // state): the page, its chart, its itineraries and the road ahead each ask of them, the chart and the itineraries of
  // every place the company knows. Asked afresh each time, they were three quarters of every turn in A Parliament
  // of Books, whose city has eighty rooms. For reading only.
  // And kept from one world to the next of its line, of the same module, while nothing they read has been written and
  // every way is still called what it was (see WorldReads): the ways of the whole open country, which a journey plans
  // over, had been read again for every act, though an act changes few of them (OR-91: about 50 ms of an act's 245).
  private static readonly read = new WeakMap<World, Map<string, { value: readonly WayInfo[]; kept?: Read }>>();
  private static readonly lines = new LineKept<Read>('ways');
  private static lasting(module: Module): Map<string, Read> { return Ways.lines.of(module); }
  ways(from: string): readonly WayInfo[] {
    if (!this.supported()) { return []; }
    const kept = Ways.read.get(this.world) ?? Ways.read.set(this.world, new Map()).get(this.world)!;
    const key = `${this.actor}\u0000${from}\u0000${this.benighted ?? ''}`, now = kept.get(key);
    if (now && this.named(now.value)) {
      if (now.kept) { WorldReads.note(now.kept.reads, now.kept.picks); } else { WorldReads.all(); }
      return now.value;
    }
    const had = this.lasted(key);
    if (had) { kept.set(key, { value: had.value, kept: had }); return had.value; }
    const read = KeptReading.read(this.world, () => this.world.relatedTo('connects', from)
      .filter(r => this.visible(r.args[0]!)).map(r => this.way(r.args[0]!, from, r.args[2]!)));
    kept.set(key, read);
    if (read.kept) { Ways.lasting(this.world.module).set(key, read.kept); }
    return read.value;
  }
  // The ways on from a place, by where they go. One is barred where every way that shows there is blocked, guarded or
  // wants what the company has not got, and what bars it is the world's bar (WayBars). A snare's way is crossed at a
  // risk, whatever the company carries to make it safe (the lead's ruling of 19 December: the rows had called it barred
  // where one way of making it safe wanted gear), and said crossed at a risk (risk: no way there open, a hazard on it).
  on(here: string): WayOn[] {
    const shut = new Map<string, boolean>(), open = new Set<string>(), guarded = new Set<string>();
    for (const way of this.ways(here)) {
      shut.set(way.to, (shut.get(way.to) ?? true) && ['blocked', 'guarded', 'needs'].includes(way.status));
      if (way.status === 'open') { open.add(way.to); }
      if (way.status === 'guarded') { guarded.add(way.to); }
    }
    return [...shut].map(([to, barred]) => {
      const bars = barred ? WayBars.at({ world: this.world }, here, to) : undefined;
      return { to, barred, ...bars ? { bars } : {}, ...barred && !bars && guarded.has(to) ? { guarded: true } : {},
        ...!barred && !open.has(to) ? { risk: true } : {} };
    });
  }
  // The ways read in an earlier world of this one's line, if nothing they read has been written since (or nothing of
  // what they picked).
  private lasted(key: string): Read | undefined {
    const was = Ways.lasting(this.world.module).get(key);
    return was && this.named(was.value) && KeptReading.holds(this.world, was) ? was : undefined;
  }
  // Whether each way is called as these entities call it (the company's names for things: see ObservationText).
  private named(ways: readonly WayInfo[]): boolean {
    return ways.every(w => (this.entities.get(w.passage)?.name ?? w.passage) === w.name);
  }
  private way(passage: string, from: string, to: string): WayInfo {
    const base = { passage, name: this.entities.get(passage)?.name ?? passage, from, to,
      oneWay: !this.world.test(this.call('connects', passage, to, from)) };
    // As the rules have it for this company (barredFor, watchedAgainst): what bars a way is no bar to whoever holds
    // its key, nor a guard to one it is allied with or tolerates, and a hazard not noticed is not named (the
    // architecture review's H5: a keyholder's way was told barred beside a Go across it).
    // Most passages have nothing on them. Read that once before asking three questions about the
    // obstacle. The existential also holds when a setting defines on or guards through a query.
    const occupied = this.first(this.call('on', '?t', passage));
    const blocker = occupied && this.first(this.all(`blocker:${passage}:${this.actor}`, this.call('on', '?t', passage),
      this.call('state', '?t', '?s'), this.call('blocksWhen', '?t', '?s'), ...this.unless('opens', this.actor, '?t')));
    if (blocker) {
      const dark = this.dark();
      const t = blocker['?t']!;
      return { ...base, status: 'blocked', via: this.label(t),
        reason: (dark ? undefined : this.describe(t)) ?? Ways.inTheWay(this.label(t), dark) };
    }
    // Barred to anyone else, and the company holds the key: the corn-store's padlock said only "pick" and "wrench" to
    // a player with its key in hand, three times over (Mission 20's cold rounds).
    if (occupied && this.first(this.all(`locked:${passage}`, this.call('on', '?t', passage), this.call('state', '?t', '?s'),
      this.call('blocksWhen', '?t', '?s')))) { Object.assign(base, { keyed: true }); }
    if (this.world.test(this.call('unopened', passage))) {
      return { ...base, status: 'blocked', via: base.name, reason: this.shut(passage) ?? `${this.label(passage)} does not open now.` };
    }
    const watched = this.first(this.call('guards', '?g', passage));
    const guard = watched && this.first(this.all(`guard:${passage}:${this.actor}`, this.call('guards', '?g', passage),
      this.call('able', '?g'), this.call('state', '?g', '?s'), this.call('blocksWhen', '?g', '?s'),
      this.call('at', '?g', '?p'), this.call('connects', passage, '?p', '?q'), ...this.unless('allied', '?g', this.actor),
      ...this.unless('tolerates', '?g', this.actor)));
    // One who holds it from one end alone (barsFrom) holds it against nobody come from the other.
    if (guard && this.world.related('barsFrom', guard['?g']!).every(r => r.args[1] === from)) {
      const g = guard['?g']!, dark = this.dark();
      return { ...base, status: 'guarded', via: this.label(g), reason: dark
        ? `In the dark you can hear ${this.label(g)} there.` : this.describe(g) ?? `${this.label(g)} bars the way.` };
    }
    const hazard = occupied && this.first(this.all(`hazard:${passage}`, this.call('on', '?h', passage), this.call('state', '?h', '?s'),
      this.call('harmsWhen', '?h', '?s')));
    if (hazard && KyrObservations.noticed(this.world, hazard['?h']!, this.actor)) {
      const h = hazard['?h']!;
      const effect = (this.entities.get(this.world.one('hurtsWith', h) ?? '') as { effect?: string } | undefined)?.effect;
      return { ...base, status: 'hazard', via: this.label(h), reason: this.describe(h) ?? `${this.label(h)} is dangerous.`,
        ...effect ? { harm: Harm.average(effect), worst: Harm.worst(effect), snare: h } : {} };
    }
    // A way that needs something is open to a company with any one of what it needs (climbing, or a rope), and one
    // that needs something going to this end only, so too (GTR-X08).
    const either = this.world.test(this.call('equippedFor', this.actor, passage)) ? []
      : this.world.related('needs', passage).map(r => r.args[1]!);
    const needs = [either, this.world.related('needsInto', passage).filter(r => r.args[1] === to).map(r => r.args[2]!)]
      .find(n => n.length && !n.some(k => this.world.test(this.call('meets', this.actor, k))));
    if (needs) {
      // A skill by its name (climbing); a kind of thing as one of it (a coil of rope).
      const named = needs.map(k => this.entities.get(k)?.type === 'capability' ? this.label(k).toLowerCase()
        : ItemNames.called(this.label(k)));
      return { ...base, status: 'needs', via: this.label(needs[0]!), reason: `You would need ${named.join(' or ')}.` };
    }
    return { ...base, status: 'open' };
  }
}
