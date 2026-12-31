import { ActionSchemas } from '../campaign/action-schemas';
import { PlaySession } from '../session/play-session';
import { ItemCatalog } from '../item-catalog';
import { Canon } from '../canon/canon';
import { Spatial, parseAbility, type Entity, type Module, EndingOrder, Makings, SaidOut, type Making, type Call, type World } from 'kyr-lang';
import { Effects } from '../effects';
import { EffectShadows } from '../ports/effects';
import { DrawnChoice } from './drawn-choice';
import type { Finding } from './kyr-lint';
import { CommitmentLint } from './commitment-lint';
import { LintSource } from './lint-source';
import { ModuleShadow } from '../campaign/module-shadow';
import { PlaceShelter } from '../place-shelter';
import { Processes } from '../process';

// One campaign's findings, gathered by named checks over its loaded world.
export class CampaignLint {
  // (Not "flag" nor "the engine" alone: a flag is a flagstone or flown as often as not, the Third Night's "small, but
  // often", and an engine a siege engine or a mill's, the Book of Faces' BOF-20.)
  static readonly implementationWords = new RegExp('\\b(teleports?|persists?|persistent|generated|canonical'
    + '|the game engine|remains available|does not reset|state flag)\\b', 'i');
  readonly findings: Finding[] = [];
  readonly entities: Map<string, Entity>;
  constructor(readonly path: string, readonly session: PlaySession) {
    this.entities = new Map(session.campaign.module.entities.map(e => [e.id, e]));
  }
  get module(): Module { return this.session.campaign.module; }
  // The module with its author's own names said out in what its rules, acts and words ask (SaidOut), for a check that
  // reads a condition by its shape: named or written out, it is judged the same (OR-11557).
  get read(): Module {
    if (this.said?.of !== this.module) { this.said = { of: this.module, read: SaidOut.module(this.module) }; }
    return this.said.read;
  }
  private said?: { of: Module; read: Module };
  get world(): World { return this.session.campaign.world; }
  add(level: Finding['level'], check: string, message: string) {
    this.findings.push({ level, check, where: this.path, message });
  }
  // The facts of one relation (with this first argument, if given), for reading only: never the world's snapshot, which
  // copies every fact there is. Asked of each way of a drawn country in turn, that was nine tenths of its lint.
  relations(name: string, first?: string): readonly Call[] { return this.world.related(name, first); }
  identity() {
    for (const c of this.session.campaign.save().definition?.conflicts ?? []) { this.add('error', 'identity', c); }
  }
  // A name a module has that the shared rules have too is the module's own within it: worth knowing, not an error.
  // Said with the name it became, which a spec or a save asks for, and where it is declared (the Silent Lord's R42:
  // its own settled, trusts and won were "Unknown predicate" at the spec).
  shadows() {
    for (const s of this.session.campaign.save().definition?.shadows ?? []) {
      const [, module, name] = /^(\w+): (?:action )?(\w+) is /.exec(s) ?? [];
      const own = `${module}__${ModuleShadow.local(name ?? '')}`;
      const where = module ? LintSource.at(this.path, `${module}__${name}`, '(?:Relation|Measure|Query|Action)') : '';
      this.add('warning', 'shadow', module ? `${s}, ${own} to a spec or a save${where ? ` (${where.slice(0, -2)})` : ''}`
        : s);
    }
  }
  // An aim its author gave no target is read from its words (see ProcessTarget); where they name places neither of
  // which holds the other, the page cannot tell which is meant, and where they name nothing to go to or speak with it
  // can lead nowhere: say it with `toward … by …` (the quest-intent and travel-contract review, 9 November).
  // A warning, so that no recommended campaign ships with one (the obligations audit, 15 November: about 56 aims in
  // the authored provinces had Follow this lead nowhere, a gamebreaker).
  targets() {
    for (const o of this.module.objectives ?? []) {
      if (o.toward?.length) { continue; }
      const t = Processes.of(this.session.campaign, o).target;
      if (t.ambiguous) { this.add('warning', 'target', `${o.id} names more than one place and none holds the others: say which it is toward`); }
      else if (!t.subject && !t.actionAt) { this.add('warning', 'target', `${o.id} names no one and nowhere: say what it is toward`); }
      // Nor only a fact, or someone or something that is nowhere: Follow this leads only to a place, or to whoever and
      // whatever stands in one (The Lull's first aim had named the inn and the stone in words alone, and Sixways had
      // nothing gold: M21's playability list, PL-14).
      else if (![t.actionAt, t.subject, ...Processes.of(this.session.campaign, o).about]
        .some(id => id !== this.session.campaign.playerActor && id !== 'party' && this.leadable(id))) {
        this.add('warning', 'target', `${o.id} is about ${t.subject ?? t.actionAt}, which is neither somewhere nor`
          + ' someone the page can lead to: say what it is toward');
      }
    }
  }
  // Somewhere, or whoever or whatever is somewhere (in something that is, or carried by someone who is).
  private leadable(id?: string): boolean {
    // A kind of thing (the music box, given out of the hamper) is in the company's hands where the aim is held.
    if (id && this.entities.get(id)?.type === 'itemkind') { return true; }
    for (let at = id, n = 0; at && n < 6; n++) {
      if (this.entities.get(at)?.space) { return true; }
      at = this.world.one('at', at) ?? this.world.one('inside', at) ?? this.world.one('ownedItem', at);
    }
    return false;
  }
  // A rule anchored at a place is heard there, but happens wherever the company is, whenever its condition holds: two
  // authors met it apart (a purse lifted at Pellam's fair from a company a mile off on the road; a chair at Hessel run
  // and crashed while the company crossed the river). One that changes something of the company's own (its coin, where
  // it is, what it knows), and whose condition asks nothing of where it is, is advice to look at it: it may be meant
  // (a hand broken at a court the company stayed away from). A rule anchored within an area waits for the company. One
  // written `heard at` says it is meant: done everywhere, its words heard there (QTC-A18, BOF-07).
  anchors() {
    const company = this.session.campaign.playerActor;
    if (!company) { return; }
    for (const r of this.read.rules ?? []) {
      if (!r.place || r.heard || !['at', 'beside'].includes(r.anchor ?? '')) { continue; }
      const reaches = r.effects.some(c => c.call.args[0] === company);
      if (!reaches || CampaignLint.asksWhere(r.when, company, r.place)) { continue; }
      this.add('advice', 'anchor', `${r.id} is heard at ${r.place}, but what it does to the company happens wherever`
        + ` the company is: put at(${company}, ${r.place}) in its condition, anchor it within an area, or write it`
        + ` heard at ${r.place} if that is meant`);
    }
  }
  // What tells the sky (the weather, the sun, daylight, the moon and the stars) under the ground, where there is none,
  // is to look at: daylight in old workings had been prose against the moment (NP-01). Advice, not a warning: light
  // through a gap at a cave's mouth, and stars in a glass floor, are meant.
  skies() {
    const sky = /\b(sun|sunlight|sunshine|sunlit|daylight|blue sky|moonlight|starlight|the stars)\b/i;
    for (const o of this.module.observations ?? []) {
      if (!o.place || PlaceShelter.of(this.session.campaign, o.place) !== 'underground') { continue; }
      if (o.aspect === 'weather' || sky.test(o.text)) {
        this.add('advice', 'sky', `${o.id} tells the sky at ${o.place}, under the ground: "${o.text.slice(0, 60)}"`);
      }
    }
  }
  // Prose that tells the weather where the world has a sky that changes, without asking the sky (OR-250: "The sun is
  // warm on the wall" on a rainy morning): the sky's own lines (Observe … as weather) say it, read from the sky.
  weathers() {
    const sky = this.module.entities.find(e => /(^|__)sky$/.test(e.id))?.id;
    if (!sky) { return; }
    const told = /\b(in the sun|the sun is|sunlight|sunshine|sunlit|in the rain|the rain is|raining|snowing)\b/i;
    for (const o of this.read.observations ?? []) {
      if (o.aspect === 'weather' || !told.test(o.text) || JSON.stringify(o.when).includes(`"${sky}"`)) { continue; }
      // Near a thing or someone, where they are.
      const room = o.place && (this.world.one('at', o.place) ?? o.place);
      if (room && PlaceShelter.of(this.session.campaign, room) !== 'outdoors') { continue; }
      this.add('advice', 'weather', `${o.id} tells the weather without asking the sky: "${o.text.slice(0, 60)}"`);
    }
  }
  // Whether a condition asks where the company is (at(party, …)), or anything of the place itself.
  static asksWhere(p: unknown, company: string, place: string): boolean {
    if (!p || typeof p !== 'object') { return false; }
    const c = p as { kind?: string; name?: string; args?: string[] };
    const where = ['at', 'together'].includes(c.name ?? '') && c.args?.includes(company);
    if (c.kind === 'call' && (where || c.args?.includes(place))) { return true; }
    return Object.values(p).some(v => CampaignLint.asksWhere(v, company, place));
  }
  // What a company keeps is in nobody's hands: what it carries is in its members' packs, so a heart filed with the
  // company by `Assert keeps(actor, heart)` was carried by no one, and everything that needed it was withheld (Low
  // Water's friction 3). One kept by whoever else does it (`distinct(actor, party)`) is theirs, as it should be.
  keeps() {
    const company = this.session.campaign.playerActor;
    if (!company) { return; }
    const others = JSON.stringify({ kind: 'call', name: 'distinct', args: ['actor', company] });
    const lists = [...this.read.actions.map(a => ({ id: a.schema ?? a.id, effects: [...a.success, ...a.failure],
      theirs: JSON.stringify(a.requires ?? {}).includes(others) })),
    ...(this.module.rules ?? []).map(r => ({ id: r.id, effects: r.effects, theirs: false }))];
    for (const { id, effects, theirs } of lists) {
      const kept = effects.find(c => c.kind === 'assert' && c.call.name === 'keeps'
        && (c.call.args[0] === company || (c.call.args[0] === 'actor' && !theirs)));
      if (kept) {
        this.add('warning', 'keeps', `${id} files ${kept.call.args[1]} with ${kept.call.args[0]}, where no one carries`
          + ` it: Give ${kept.call.args[1]} to ${kept.call.args[0]}`);
      }
    }
  }
  // A hazard's effect is checked as it will be struck with: a condition that is no condition, or a damage type that
  // is none ("fyre"), is an error here, not when it strikes.
  hazards() {
    const abilities = Object.keys(Canon.abilities);
    for (const h of this.module.entities.filter(e => e.type === 'hazard' && e.effect)) {
      try {
        for (const e of parseAbility(h.id, h.name, h.effect!, EffectShadows.verb()).effects) {
          Effects.validate(e, abilities);
        }
      }
      catch (error) { this.add('error', 'hazard', `${h.id}: ${error instanceof Error ? error.message : String(error)}`); }
    }
  }
  // A name in braces names something: an entity, or what an action is done with or a rule is about. One that names
  // nothing ("Let {winchh} run out") reaches the player as the bare word.
  placeholders() {
    for (const a of this.module.actions) {
      const bound = new Set((a.parameters ?? []).map(p => p.name));
      for (const text of [a.name, a.description, a.report, a.otherwise]) { this.named(text, a.id, bound); }
    }
    for (const o of this.module.observations ?? []) { this.named(o.text, o.id, new Set()); }
    for (const r of this.module.rules ?? []) {
      this.named([r.say ?? '', r.again ?? '', ...r.then ?? []].join(' '), r.id, new Set());
    }
    for (const e of this.module.entities.filter(x => x.type === 'fact')) { this.named(e.name, e.id, new Set()); }
  }
  private named(text: string | undefined, where: string, bound: Set<string>) {
    for (const [, ref] of (text ?? '').matchAll(/\{([A-Za-z_?][\w?]*)\}/g)) {
      if (!ref!.startsWith('?') && !bound.has(ref!) && !this.entities.has(ref!)) {
        this.add('error', 'placeholder', `${where}: {${ref}} names nothing`);
      }
    }
  }
  containment() {
    for (const p of this.module.entities.filter(e => e.type === 'place' && !e.space)) {
      this.add('warning', 'containment', `${p.id} has no place in the containment tree`);
    }
  }
  private oneWay(way: string, a: string, b: string): boolean {
    return !this.relations('connects', way).some(r => r.args[1] === b && r.args[2] === a);
  }
  // A fact of a module's own that something writes and nothing reads, in a condition, a value or a text: an unfinished
  // thread, said as advice (the Road's licensed, warmed, grieved and warnedChimed were found by hand: its friction's
  // "lint that understands rules").
  writeOnly() {
    const read = new Set<string>(), written = new Set<string>();
    // What the campaign reads of it too: its outcomes, and the goals and pressures of those who act in it.
    CampaignLint.walk([this.module, this.session.campaign.tickState.definition], read, written);
    for (const name of [...written].filter(n => n.includes('__') && !read.has(n)).sort()) {
      this.add('advice', 'write-only', `${name} is written and never read: a thread not yet taken up?`);
    }
  }
  private static walk(node: unknown, read: Set<string>, written: Set<string>) {
    if (typeof node === 'string') {
      for (const m of node.matchAll(/\{[^{}]*?\b(\w+__\w+)\(/g)) { read.add(m[1]!); }
      return;
    }
    if (!node || typeof node !== 'object') { return; }
    const n = node as { kind?: string; name?: string; call?: { name: string }; value?: unknown; when?: unknown;
      makes?: Making };
    if (n.kind && ['assert', 'retract', 'set', 'increase', 'decrease'].includes(n.kind) && n.call) {
      written.add(n.call.name);
      // What it is made of and, for a guarded change (`If e3Cracked(rierdan), …`), what its guard reads.
      // How often an act has made a thing is the language's own to keep (WorldMade), and read as the next is named.
      if (n.makes) { read.add(n.call.name); }
      for (const v of [n.value, n.when, n.makes?.changes]) { if (v) { this.walk(v, read, written); } }
      return;
    }
    if (n.kind === 'call' && n.name) { read.add(n.name); }
    for (const v of Array.isArray(node) ? node : Object.values(node)) { this.walk(v, read, written); }
  }
  // The first ending whose condition holds is the one reached: a later one that asks all an earlier one of its
  // installation asks, and more, can never be (Low Water's 21: seventeen endings ordered by hand, nothing saying one
  // was shadowed). One said to be over the earlier is not: the earlier asks that it does not hold (see EndingOrder).
  // Two that can merely hold together are not advised of here: nearly every pair of an adventure's endings shares its
  // closing condition (departed, fourthDay, morningAfter), and a journey says of the pairs that did hold together.
  endings() {
    const ends = (this.module.rules ?? []).filter(r => EndingOrder.shuts(r))
      .map(r => ({ id: r.id, shuts: EndingOrder.shuts(r), asks: EndingOrder.asks(this.module, r) }));
    ends.forEach((late, i) => {
      const early = ends.slice(0, i).find(e => e.shuts === late.shuts && EndingOrder.within(e.asks, late.asks));
      if (early) { this.add('warning', 'ending', `${late.id} is never reached: ${early.id} comes first, and holds whenever it does`); }
    });
  }
  // What a way asks, and what stands on it: the Bound Howe's straight way across the grey grass, whose grass hurts, is
  // the other choice beside the sunwise way round, not its twin.
  private needs(way: string): string {
    return [...this.relations('needs', way).map(r => r.args[1]),
      ...this.world.relatedTo('on', way).map(r => `on ${r.args[0]}`)].join(',');
  }
  passages() {
    const seen = new Map<string, string>(), kinds = new Set<string>();
    for (const c of this.relations('connects')) {
      const [way, a, b] = c.args as [string, string, string];
      for (const end of [a, b]) {
        if (this.entities.get(end)?.type !== 'place') { this.add('error', 'passage', `${way} ends at ${end}, which is not a place`); }
      }
      // A way that goes one way only is not its own return (Low Water's 17: the way back from the still water was
      // reported as a duplicate of the way down to it).
      const key = this.oneWay(way, a, b) ? `${a}>${b}` : [a, b].sort().join('|');
      // Two ways between the same places are alternatives only if they ask for different things (a rope, a lock) or
      // something stands on one.
      if (seen.has(key) && seen.get(key) !== way && this.needs(way) === this.needs(seen.get(key)!)) {
        this.add('warning', 'passage', `${way} duplicates ${seen.get(key)} between ${a} and ${b}`);
      }
      seen.set(key, way);
      // A way is joined both ways round, and said of once.
      if (!kinds.has(way)) { kinds.add(way); this.passageKind(way, a, b); }
    }
  }
  // A passage kind promises something about its ends: stairs change level, roads stay outdoors. A climb from one
  // area to another (a ladder from the quay to a loft) changes level whatever the levels are called (Liberty of the
  // Ice friction 17: such a climb could not be a ladder). A ladder is a climb wherever it goes, up onto a table or
  // into a loft of the same floor (Behind the Wainscot's 4, Quittance's 17: no kind for a way up that is no level).
  passageKind(way: string, a: string, b: string) {
    const kind = this.world.one('passageKind', way) ?? '';
    // So does one between the open or a house and somewhere underground, as the page says it (Down to the undercroft:
    // Passages.transition): a founding's well, a town's slab over its undercroft (MT-11); and one between two storeys
    // underground its author gives ("underground 2 down"): the vault under the town's undercroft.
    if (['way_stair', 'way_shaft', 'way_incline'].includes(kind) && this.level(a) === this.level(b)
      && this.area(a) === this.area(b) && this.under(a) === this.under(b) && this.depth(a) === this.depth(b)) {
      this.add('warning', 'passage', `${way} is a ${kind.slice(4)} but does not change level`);
    }
    // One end under a roof is a lane that comes to a door, twenty minutes and then the kitchen: refused, it had made an
    // author write a yard to end it in (The Bumping at Fendley's friction).
    if (['way_road', 'way_path', 'way_track', 'way_ford'].includes(kind) && this.indoors(a) && this.indoors(b)) {
      this.add('warning', 'passage', `${way} is a ${kind.slice(4)} with both ends indoors: within a house it is a door,`
        + ' a stair or a passage');
    }
  }
  level(id: string) { return Spatial.ancestry(this.entities, id).find(e => e.space?.kind === 'level')?.id; }
  area(id: string) {
    return Spatial.ancestry(this.entities, id).slice(1)
      .find(e => ['building', 'site', 'settlement', 'wilderness'].includes(e.space?.kind ?? ''))?.id;
  }
  under(id: string) { return this.entities.get(id)?.space?.shelter === 'underground'; }
  depth(id: string) { return this.entities.get(id)?.space?.depth; }
  indoors(id: string) { return this.world.test({ kind: 'call', name: 'indoors', args: [id] }); }
  traversal() {
    const legacy = ['route', 'gate', 'hazardPassage', 'climbingPassage', 'informedPassage', 'footway'];
    const count = this.world.snapshot.relations.filter(r => legacy.includes(r.name)).length;
    if (count) { this.add('warning', 'traversal', `${count} legacy directed traversal facts (migrate to Passage)`); }
  }
  geography() {
    // A way an act makes in play (Makings) is a way once it is made.
    const connects = [...this.relations('connects'), ...Makings.of(this.module).flatMap(m => m.changes)
      .map(c => c.call).filter(c => c.name === 'connects')];
    if (!connects.length) { return; }
    const company = this.session.campaign.playerActor;
    const start = company && this.world.one('at', company);
    // A room the company is put in by a rule or an action is reached by it (Thrume's F7: an iron door dropped the
    // company into the oubliette by a rule, and a one-way drop was written only so that the lint would see the way).
    const moved = [...(this.module.rules ?? []).flatMap(r => r.effects), ...this.module.actions.flatMap(a => a.success)]
      .filter(c => c.kind === 'assert' && c.call.name === 'at' && [company, 'actor'].includes(c.call.args[0]))
      .map(c => c.call.args[1]!);
    const reached = new Set([...start ? [start] : [], ...moved]);
    for (let grew = true; grew;) {
      grew = false;
      for (const [, from, to] of connects.map(c => c.args)) {
        if (reached.has(from!) && !reached.has(to!)) { reached.add(to!); grew = true; }
      }
    }
    // A room with no way in or out at all is off-stage by design: where the dead sleep, where a power's agents set out.
    const joined = new Set(connects.flatMap(c => [c.args[1]!, c.args[2]!]));
    for (const p of this.module.entities.filter(e => e.type === 'place' && e.space?.kind === 'room' && !reached.has(e.id)
      && joined.has(e.id))) {
      this.add('warning', 'geography', `${p.id} cannot be reached from where the company starts`);
    }
  }
  applicability() {
    // Campaigns ground actions on demand; lint asks once, statically, which schemas have no target at all.
    const failed = new Map<string, string>();
    const grounded = ActionSchemas.targeted(this.module, this.session.campaign.actors, failed);
    for (const [id, why] of failed) { this.add('error', 'applicability', `action ${id} cannot be grounded: ${why}`); }
    const chosen = new DrawnChoice(this.module, this.world, this.session.campaign.playerActor);
    for (const schema of this.session.campaign.schemas.filter(x => x.id.includes('__'))) {
      if (grounded.has(schema.id) || CampaignLint.never(schema.requires)) { continue; }
      // One that waits on a world event (befell) no module of this world brings about is meant to wait: advice, not a
      // warning on every reader of a canonical event (register M19-177); so is one of a staging the draw did not
      // choose (DrawnChoice).
      const waits = CampaignLint.befell(schema.requires), drawn = chosen.of(schema);
      this.add(waits || drawn ? 'advice' : 'warning', 'applicability', waits
        ? `action ${schema.id} waits on a world event this world has not brought about`
        : drawn ? `action ${schema.id} waits on ${drawn}, not so in this world, and nothing makes it so`
          : `action ${schema.id} has no possible target in this world`);
    }
  }
  // An act whose condition is false outright is never offered by design: a question theirs to put, put by a rule in
  // their words, not a row to press (PutQuestions; Liberty of the Ice's Callow, since OR-853).
  static never(p: unknown): boolean {
    const o = p as { kind?: string; value?: unknown } | undefined;
    return o?.kind === 'boolean' && o.value === false;
  }
  private static befell(p: unknown): boolean {
    if (!p || typeof p !== 'object') { return false; }
    const o = p as { kind?: string; name?: string };
    return (o.kind === 'call' && o.name === 'befell') || Object.values(p).some(v => CampaignLint.befell(v));
  }
  // A choice names what tells it apart from another: an action over any item of a kind (a flask of lamp oil) that
  // leaves the item out of its label offers two choices of one name once two such items are carried.
  labels() {
    for (const schema of this.session.campaign.schemas) {
      const shown = ActionSchemas.placeholders(schema.name), text = JSON.stringify(schema.requires ?? {});
      for (const p of (schema.parameters ?? []).filter(x => x.type === 'item' && !shown.includes(x.name))) {
        if (text.includes(`"name":"itemKind","args":["${p.name}"`)) {
          this.add('error', 'label', `action ${schema.id} takes any ${p.name} of a kind, but "${schema.name}" does not name it`);
        }
      }
    }
  }
  items() {
    for (const e of this.module.entities.filter(x => x.type === 'item')) {
      const kind = this.world.one('itemKind', e.id);
      if (kind && !ItemCatalog.of(this.module.catalog).has(kind)) {
        this.add('error', 'item-identity', `${e.id} is of kind ${kind}, missing from the item catalog`);
      }
    }
  }
  // Category errors in who the people are, and use of quarantined or renamed content. A species takes no calling;
  // a person of an ancestry takes a class that ancestry allows.
  domain() {
    for (const c of this.session.campaign.state.creatures) {
      const where = c.id;
      if (this.session.campaign.catalog.isBody(c.raceId)) {
        if (c.classId !== undefined) { this.add('error', 'category', `${where}: species ${c.raceId} cannot take the class ${c.classId}`); }
      } else if (Canon.isAncestry(c.raceId)) {
        if (!c.classId) { this.add('error', 'category', `${where}: a ${c.raceId} needs a class`); }
        else if (this.session.campaign.catalog.isBody(c.classId)) {
          this.add('error', 'category', `${where}: ${c.classId} is a species, not a class`);
        }
        else if (!Canon.ancestries[c.raceId]!.classes.includes(c.classId)) {
          this.add('error', 'category', `${where}: a ${c.raceId} cannot be a ${c.classId}`);
        }
      } else { this.add('error', 'category', `${where}: ${c.raceId} is neither an ancestry nor a species`); }
    }
  }
  // A role that names its person again ("Lady Wenlock, a Lady Wenlock": Hessel friction 10) is said once on the page;
  // the lint says it so the role can say who they are instead. Not one that says whom they are of ("one of the Five",
  // "sisters of the Open Hand": Quittance's friction 15), which is who they are.
  roles() {
    for (const e of this.module.entities.filter(x => x.type === 'group' && x.name.includes(', '))) {
      const [name, ...rest] = e.name.split(', '), role = rest.join(', ');
      const again = name && new RegExp(`(?<!\\bof )\\b${name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i');
      if (again && again.test(role)) {
        this.add('warning', 'role', `${e.id}: the role "${role}" names ${name} again; say who they are instead`);
      }
    }
  }
  // A role is what someone is wherever they are: a clerk "at a high desk, doing sums" was standing barefoot in the
  // Minster porch (A Winter in Carth's 13). One that puts them somewhere, on someone moved by a rule, an action or a
  // pursuit of their own, is advice to say where it is true (`Role "…" when at(clerk, counting_house)`); what they
  // are (an innkeeper, a cutter going home) is true wherever they go, and so is a trade done by someone's leave
  // ("a die-sinker, retired by the Phoenix": Quittance's ms 11, QTC-A03), where "by" says who, not where.
  static readonly placing =
    /\b(at|in|on|(?<!\b\w+ed )by|beside|behind|under|over|inside|outside)\s+(a|an|the|his|her|their|its)\b/i;
  movers() {
    const moved = new Map<string, string>();
    const lists = [...this.module.actions.map(a => [a.schema ?? a.id, [...a.success, ...a.failure]] as const),
      ...(this.module.rules ?? []).map(r => [r.id, r.effects] as const)];
    for (const [id, effects] of lists) {
      for (const c of effects.filter(x => x.kind === 'assert' && x.call.name === 'at')) { moved.set(c.call.args[0]!, id); }
    }
    for (const p of (this.module.pursuits ?? []).filter(x => JSON.stringify(x.target).includes('"name":"at"'))) {
      moved.set(p.actor, p.id);
    }
    for (const e of this.module.entities.filter(x => x.type === 'group' && x.name.includes(', ') && !x.roles)) {
      const by = moved.get(e.id);
      if (by && CampaignLint.placing.test(e.name.split(', ').slice(1).join(', '))) {
        this.add('advice', 'role', `${e.id} is "${e.name.split(', ').slice(1).join(', ')}" wherever they are, and ${by}`
          + ` moves them: say where it is true (Role "…" when at(${e.id}, …))`);
      }
    }
  }
  // An action that puts the company where nothing leads back out of, and says nothing of it first (CommitmentLint).
  commitments() {
    const connects = this.relations('connects').map(r => r.args);
    for (const c of CommitmentLint.unmarked(this.module, connects, this.session.campaign.playerActor)) {
      this.add('warning', 'commitment', `${c.action} puts the company in ${c.place}, and nothing leads out of it: say so`
        + ' before it is chosen (Grave "…")');
    }
  }
  prose() {
    const texts = new Map<string, string>([
      ...(this.module.observations ?? []).map(o => [o.id, o.text] as [string, string]),
      ...(this.module.rules ?? []).filter(r => r.say)
        .map(r => [r.id, [r.say!, r.again ?? '', ...r.then ?? []].join(' ')] as [string, string]),
      ...this.module.actions.filter(a => a.report).map(a => [a.schema ?? a.id, a.report!] as [string, string])]);
    for (const [id, text] of texts) {
      const word = CampaignLint.implementationWords.exec(text);
      if (word) { this.add('warning', 'prose', `${id} explains the implementation ("${word[0]}")`); }
    }
  }
}
