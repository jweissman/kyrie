import type { Names } from './known-names';
import { KeptParts } from './kept-parts';
import { type Entity, type Observation, EntityIndex, ModuleWriter, ObservationText, type World, type WorldDelta, QueryIndex, Delta } from 'kyr-lang';
import type { CampaignView } from '../campaign-view'; import type { CampaignEvent } from '../record';
import type { PlayerSnapshot } from './player-view';
import { RegionIds } from '../region-ids';
import { VisitedPlaces } from './visited-places';
import { Outcome } from './outcome';

// The observations of the current installation, which can change without a new event in the log.
// Only the source ids survive here. A history must not keep an old module alive after a placement joins.
interface Sources {
  lines: WeakRef<readonly Observation[]>; count: number;
  sights: Set<string>; sounds: Set<string>; writings: Map<string, string | undefined>;
}

// When something was learned, by which act, and where the company stood after it.
interface Learned { at: number; action: string; place?: string }
// What the company knows, and how: seen with its own eyes, found in a source, read, or heard from someone; and when
// it learned it.
export class CompanyKnowledge {
  private static sources(campaign: CampaignView): Sources {
    const lines = campaign.module.observations ?? [], kept = KeptParts.keeping && this.learnt.get(campaign.history);
    const was = kept && kept.sources;
    if (was && was.lines.deref() === lines && was.count === lines.length) { return was; }
    const sources: Sources = { lines: new WeakRef(lines), count: lines.length,
      sights: new Set(), sounds: new Set(), writings: new Map() };
    for (const o of lines) {
      if (!o.teaches) { continue; }
      if (o.view?.part === 'sight') { sources.sights.add(o.teaches); }
      if (o.aspect === 'sound') { sources.sounds.add(o.teaches); }
      // As with a search in declaration order, the first reading wins even if it names no document.
      if (o.aspect === 'reading' && !sources.writings.has(o.teaches)) { sources.writings.set(o.teaches, o.about); }
    }
    if (kept) { kept.sources = sources; }
    return sources;
  }
  static of(campaign: CampaignView, actor: string, labels: Names): PlayerSnapshot['knowledge'] {
    const world = campaign.world, learned = this.learned(campaign, actor), reached = this.reached(campaign, actor);
    // A fact with no words is a mark an author keeps (the brother knelt by the cart), not something to be told.
    // Nor what is over (stale: what was so and is no longer), let go from the Notes as the aims it gave are: a lead
    // spent (the notice whose jobs are all paid: FH-05, see Undertakings.leads), and as much a mended gate's failing,
    // a drover freed held, the salt-pans fuelled going cold (FH-25).
    // Nor a wonder met (OR-440): its discovery is known and kept, but the thing is told where it stands, not carried as
    // a note (the first day's load, FH-25); the Book's own place for the wonders met is OR-460.
    const spent = CompanyKnowledge.over(world), sources = this.sources(campaign);
    const wonders = new Set(this.rows(world, 'wonder').map(r => r.args[1]!));
    const known = this.known(campaign, this.rows(world, 'knows', actor).map(r => r.args[1]!))
      .filter(e => e.name && !spent.has(e.id) && !wonders.has(e.id));
    const wrong = this.overturned(world, known);
    return known.map(e => {
      const told = this.rows(world, 'toldBy', actor).find(r => r.args[2] === e.id);
      const found = this.rows(world, 'learnedFrom', actor).find(r => r.args[2] === e.id);
      const seen = CompanyKnowledge.holds(world, 'witnessed', actor, e.id),
        read = CompanyKnowledge.holds(world, 'readIn', actor, e.id);
      const by = learned.get(e.id);
      // Done by the company, though to somebody and in a word with them: theirs to tell only where they told it.
      const did = !!by && (seen || !told) && this.did(campaign, by.action, e.id);
      const own = !seen && !found && !read && !told && by ? this.own(campaign, by.action, e.id, sources) : undefined;
      const source = did ? 'did' as const : seen ? 'seen' as const : found ? 'found' as const : read ? 'read' as const : told ? 'heard' as const
        : own?.source;
      // What a fact read by an act stands written in (discovery.kyr's writtenIn), where no reading of the page's own
      // says: the notice on the well-post, a letter carried (OR-8009).
      const writing = read ? sources.writings.get(e.id) ?? this.rows(world, 'writtenIn', e.id)[0]?.args[1] : undefined;
      const from = found ? labels.get(found.args[1]!) : read && writing ? labels.get(writing)
        : told && !did ? labels.get(told.args[1]!) : own?.from ? labels.get(own.from) : undefined;
      const at = !did && !sources.sights.has(e.id) && this.where(campaign, told?.args[1], from ? undefined : by);
      const where = at ? labels.get(at) : undefined;
      return { id: e.id, text: ObservationText.render(e.name, world), ...source ? { source } : {},
        ...told && !did && (seen || found || read || reached.has(e.id) || this.borne(world, actor, e.id))
          ? { confirmed: true as const } : {},
        ...(source === 'heard' || source === 'read') && wrong.has(e.id) ? { mistaken: true as const } : {},
        ...where ? { where } : from ? { from } : {}, ...by ? { at: by.at } : {},
        ...sources.sights.has(e.id) ? { placed: true as const } : {} };
    });
  }
  // Where the company stood as it came to know something, where nobody and no writing gave it (OR-12952): what is seen
  // may be a sign of the thing, never the thing (a wolf killed twenty winters ago, in the children's play), and talk
  // overheard is a place's (hearsay: Perceptions.how), which tells nobody anything.
  private static where(campaign: CampaignView, teller: string | undefined, by?: Learned): string | undefined {
    const place = teller && EntityIndex.of(campaign.module.entities).byId.get(teller)?.type === 'place';
    return place ? teller : by && (by.place ?? this.rows(campaign.world, 'at', campaign.playerActor ?? '')[0]?.args[1]);
  }
  // What the company was told that something else it knows tells against: a report that bears a claim out (belief.kyr:
  // supports), the claim refuted by a fact it knows as well. The report stands as it was made; it is only known wrong.
  private static overturned(world: World, known: readonly Entity[]): Set<string> {
    const held = new Set(known.map(e => e.id));
    const claims = new Set(this.rows(world, 'refutes').filter(r => held.has(r.args[0]!)).map(r => r.args[1]!));
    return new Set(this.rows(world, 'supports').filter(r => claims.has(r.args[1]!)).map(r => r.args[0]!));
  }
  // In the order the world holds them, but what is an adventure's own after the country's, each adventure's as it was
  // come to: its head declares some of it from the start (AdventureHeads), before the life that began in the country.
  private static known(campaign: CampaignView, ids: string[]): Entity[] {
    const index = EntityIndex.of(campaign.module.entities), has = index.byId.has.bind(index.byId);
    const come = new Map(campaign.installations.map((m, i) => [m.id, i + 1]));
    return index.ordered(ids).map(e => ({ e, at: RegionIds.province(e.id, has)
      ? come.get(e.id.slice(0, e.id.indexOf('__'))) ?? 0 : 0 })).sort((a, b) => a.at - b.at).map(({ e }) => e);
  }
  // What was learnt in play by an act that names no source of its own (no witnessing, no telling written for it): the
  // company's own deed, when the act itself made it so (its record: see Outcome); told, when the act
  // was asking someone, by them; otherwise found by the company itself (the notice on the well-post read). It had been
  // filed as known before the company set out (NAR-12: notes knowing what nobody said), and a deed done for someone
  // as their telling ("the wagoner told you" that you got him out of the ditch: NP-03). And heard, where what taught it
  // is a sound (Perceptions.how): a whisper in the dark is never "seen for yourself" (OR-10046).
  private static own(campaign: CampaignView, action: string, fact: string, sources: Sources)
    : { source: 'heard' | 'seen'; from?: string } {
    const op = campaign.operator(action), speaker = op?.speaker ?? op?.bindings?.informant;
    return speaker ? { source: 'heard', from: speaker } : { source: sources.sounds.has(fact) ? 'heard' : 'seen' };
  }
  private static did(campaign: CampaignView, action: string, fact: string): boolean {
    return (campaign.operator(action)?.success ?? []).some(c => c.kind === 'assert' && !Outcome.learnt.has(c.call.name)
      && c.call.args.includes(fact));
  }
  // Of these facts, those that came as the answer to a question the company put to somebody, with who gave it and what
  // was said, the last first: never what was told with an answer to something else, nor unasked, nor what is over
  // (Undertakings).
  static asked(campaign: CampaignView, actor: string, facts: ReadonlySet<string>)
    : { fact: string; who: string; said: string }[] {
    if (!facts.size) { return []; }
    const { byId } = EntityIndex.of(campaign.module.entities), over = this.over(campaign.world);
    return [...this.learned(campaign, actor)].flatMap(([fact, { action }]) => {
      const op = facts.has(fact) && !over.has(fact) ? campaign.operator(action) : undefined;
      const who = op?.speaker ?? op?.bindings?.informant;
      return who && op?.success?.some(c => c.kind === 'assert' && c.call.name === 'knows' && c.call.args.includes(fact))
        ? [{ fact, who, said: ObservationText.render(byId.get(fact)?.name ?? '', campaign.world) }] : [];
    }).reverse();
  }
  // What is over: every fact the world marks stale (data/rules/discovery.kyr: stale), the spent leads among them.
  static over(world: World): Set<string> {
    return new Set(this.rows(world, 'stale').map(r => r.args[0]!));
  }
  // When the company learned each thing it knows, from the log: read once, and then only what the log has added since
  // (a log cut back, by a command undone, is read again).
  private static readonly learnt = new WeakMap<readonly CampaignEvent[],
    { actor: string; read: number; place?: string; last?: CampaignEvent; learned: Map<string, Learned>;
      sources?: Sources }>();
  private static learned(campaign: CampaignView, actor: string): Map<string, Learned> {
    const log = campaign.history;
    let kept = KeptParts.keeping ? this.learnt.get(log) : undefined;
    if (!kept || kept.actor !== actor || kept.read > log.length || log[kept.read - 1] !== kept.last) {
      kept = { actor, read: 0, learned: new Map(), ...kept?.sources ? { sources: kept.sources } : {} };
      if (KeptParts.keeping) { this.learnt.set(log, kept); }
    }
    for (; kept.read < log.length; kept.read++) {
      const e = log[kept.read]!, delta = campaign.changed(e);
      this.stood(kept, delta);
      for (const [who, fact, ...more] of Delta.facts(delta, 'knows')) {
        if (who === actor && fact && !more.length && !kept.learned.has(fact)) {
          kept.learned.set(fact, { at: e.elapsed, action: e.action, ...kept.place ? { place: kept.place } : {} });
        }
      }
    }
    kept.last = log[kept.read - 1];
    return kept.learned;
  }
  // Where the company stands after an act; and, the first time it goes, where what it had learned till then was.
  private static stood(kept: { actor: string; place?: string; learned: Map<string, Learned> },
    delta: WorldDelta): void {
    const [from, to] = (['-', '+'] as const).map(sign => Delta.facts(delta, 'at', sign)
      .find(([who]) => who === kept.actor)?.[1]);
    if (from && !kept.place) { for (const l of kept.learned.values()) { l.place ??= from; } }
    kept.place = to ?? kept.place;
  }
  // Whether what a fact told of, and showed (a thing or a way hidden until it was known), is since in the company's
  // hands or under its feet: heard of and since taken, it is not "heard, not yet seen" (the dyke-reeve's rod). So with
  // a place it led to, once the company has been there (the hobs' hold, heard of at the bell-frame and come to).
  private static borne(world: World, actor: string, fact: string): boolean {
    const shown = this.rows(world, 'revealedBy').some(r => r.args[1] === fact
      && (this.asks(world, 'carries', actor, r.args[0]!) || this.holds(world, 'tookWay', actor, r.args[0]!)));
    return shown || this.rows(world, 'leadsTo')
      .some(r => r.args[0] === fact && this.holds(world, 'been', actor, r.args[1]!));
  }
  // The facts that lead somewhere the company has since been (leadsTo): heard of a grassed mound north of the fells,
  // and come to it, it is borne out, not "heard, not yet seen" (Friday's surprise, as you were told). Where it has
  // been is read from the log, so a place come to counts and a place only put on the map does not.
  private static reached(campaign: CampaignView, actor: string): Set<string> {
    const been = VisitedPlaces.of(campaign, actor);
    return new Set(this.rows(campaign.world, 'leadsTo').filter(r => been.has(r.args[1]!)).map(r => r.args[0]!));
  }
  // A query (carries) as well as a relation.
  private static asks(world: World, name: string, ...args: string[]): boolean {
    return !!QueryIndex.of(world.module, name) && world.test(ModuleWriter.call(name, ...args));
  }
  // The rows of a relation, none where the world has no such relation.
  private static rows(world: World, name: string, ...first: string[]) {
    return world.relates(name) ? world.related(name, ...first) : [];
  }
  private static holds(world: World, name: string, ...args: string[]): boolean {
    return world.relates(name) && world.test(ModuleWriter.call(name, ...args));
  }
}
