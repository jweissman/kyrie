// `kyrie play`: a campaign played from the terminal by the labels a player sees, as its journeys are (see Journey,
// whose steps these are). Steps come from a JSON file (a list, or named phases played in the order written) and then
// from the command line; each is printed with what the page told of it. --probe asks the world afterwards: a fact
// ("knows party season__hour_names") is yes or no, a measure ("#dose season__member_party_1") is its number.
// --world plays a generated world drawn from its seed instead, for one protagonist (--as race/calling/name) with an
// origin in it (--origin; else the wanderer where the world has one, and where it has none, where the world gives the
// life to begin, as the page's creation does: CreationFlow.circumstance; audit thread 10). `play scene` and
// `play character` play an adventure to one of its scenes or people first, in a context its author named (see
// PlayParts).
//   bin/kyrie play <campaign.json | module.kyr> [--seed s] [--steps steps.json] [--probe "..."]... [step ...]
//   bin/kyrie play --world <seed> [--origin debt [--chain salvage|carry|recover]] [--as elf/ranger/Aud]
//     [--standing commoner|hero|aristocrat|prince]
//     [--opening adit|none] [step ...]  (a stock opening begun in first, see StockOpenings: a scripted life --as begins
//     in none unless asked; one made by creation, in its country's own)
//     [--turn dead,who=Maud Tarrow,where=Moonspire]  (the first turn it opens on, and whoever it is about: FirstTurns)
//   bin/kyrie play scene|character <id> --in <adventure> [--context <name>] [step ...]
// --keep <name> keeps the play as a regression test (see Traces): the command it was, and where it came to.
// --roll pass|fail has every check come out so, as a journey's roll() does (Quittance's friction 7, QTC-07).
// --strict-atlas fails on any coloured claim the company has no grounds for (Grounds, the Atlas epistemology census).
import { CountryDesigns, type CountryDesign } from '../world/country-design';
import { readFile } from 'node:fs/promises';
import type { CreatureGenerationContext } from '../content';
import type { FirstTurn } from '../first-turn';
import { ItemCatalog } from '../item-catalog';
import { Stopwatch } from '../stopwatch';
import { FictionalTime } from '../time';
import type { CountryCache } from '../campaign/country-cache';
import { Journey } from '../session/journey';
import { SingleModule } from '../campaign/single-module';
import { DrawnWorld } from '../composition/drawn-world';
import { Frontier } from '../world/frontier';
import { StartSnapshots } from '../session/start-snapshots';
import { StockOpenings } from '../world/stock-openings';
import { NodeBundleSource } from '../campaign/node-bundle-source';
import type { CampaignManifest } from '../campaign/module-bundle';
import type { BundleSource } from '../campaign/bundle-source';
import type { WorldReport } from '../world/world-assembler';
import { Creation } from '../../web/engine/creation';
import { CreationFlow } from '../creation/creation-flow';
import type { Member } from '../creation/protocol';
import { LintTarget } from './lint-target';
import { PlayParts } from './play-parts';
import { PlaySpecialization } from './play-specialization';
import { Earned } from 'kyr-lang';
import { Traces, type Came } from './traces';

// source: what a campaign's files are read from: one of its own for whoever starts it again after an edit (ReviseTool),
// as what is loaded is kept by its source (LoadCache).
type Asked = ReturnType<typeof PlayTool.parse> & { countries?: CountryCache; source?: BundleSource };
export class PlayTool {
  static readonly usage = 'usage: kyrie play <campaign.json> [--as race/calling/Name[/background]]'
    + ' | --world <seed> [--origin o] [--as race/calling/Name[/background]] [--country terrain=t,people=p,faith=f]'
    + ' | scene|character <id> --in <adventure> [--context name] [--seed s] [--steps steps.json] [--probe "..."]'
    + ' [--specialization trait-id] [--choices] [--keep name] [--roll pass|fail] [step ...]\n  (the steps file is played first, then the steps written after it)';
  // --country terrain=marsh,people=dwarf,faith=death: what the country is drawn as (CountryDesigns).
  static country(said?: string): CountryDesign | undefined {
    if (!said) { return undefined; }
    const design = Object.fromEntries(said.split(',').map(part => part.split('=').map(w => w.trim())));
    const refused = CountryDesigns.refused(design);
    if (refused) { throw new Error(refused); }
    return design as CountryDesign;
  }
  // --turn hire,who=Maud Tarrow,where=Moonspire: the first turn, by its id, and what of it is said (FirstTurns).
  static turn(said?: string): FirstTurn | undefined {
    if (!said) { return undefined; }
    const [id = '', ...of] = said.split(',').map(x => x.trim());
    return { id, ...Object.fromEntries(of.map(part => part.split('=').map(w => w.trim()))) as Partial<FirstTurn> };
  }
  static parse(args: string[]) {
    const flags = new Map<string, string[]>(), rest: string[] = [];
    for (let i = 0; i < args.length; i++) {
      const a = args[i]!;
      const flag = new RegExp('^--(seed|steps|probe|world|origin|as|in|context|keep|roll|chain|opening|people|'
        + 'standing|country|specialization|turn)$').exec(a);
      if (flag) { flags.set(flag[1]!, [...flags.get(flag[1]!) ?? [], args[++i] ?? '']); }
      else if (['--choices', '--profile', '--earned', '--strict-atlas', '--whole', '--frame'].includes(a)) { flags.set(a.slice(2), ['yes']); }
      else { rest.push(a); }
    }
    if (flags.has('specialization') && !flags.get('specialization')?.[0]) {
      throw new Error('--specialization needs a trait id');
    }
    const world = flags.get('world')?.[0], into = flags.get('in')?.[0];
    const part = into && ['scene', 'character'].includes(rest[0] ?? '') ? { kind: rest[0]!, id: rest[1] ?? '', into,
      context: flags.get('context')?.[0] } : undefined;
    return { campaign: world || part ? undefined : LintTarget.campaign(rest[0]) ?? rest[0],
      steps: world ? rest : rest.slice(part ? 2 : 1), world, part,
      origin: flags.get('origin')?.[0], as: flags.get('as')?.[0], chain: flags.get('chain')?.[0],
      opening: flags.get('opening')?.[0], people: flags.get('people')?.[0], standing: flags.get('standing')?.[0],
      specialization: flags.get('specialization')?.[0], turn: PlayTool.turn(flags.get('turn')?.[0]),
      country: PlayTool.country(flags.get('country')?.[0]),
      seed: flags.get('seed')?.[0] ?? 'journey', file: flags.get('steps')?.[0], probes: flags.get('probe') ?? [],
      choices: flags.has('choices'), keep: flags.get('keep')?.[0], profile: flags.has('profile'), earned: flags.has('earned'),
      strict: flags.has('strict-atlas'), whole: flags.has('whole'), frame: flags.has('frame'),
      roll: (['pass', 'fail'] as const).find(r => r === flags.get('roll')?.[0]) };
  }
  // The game the options name (a campaign, or a generated world drawn for one protagonist), and the steps that lead
  // into what is to be played (to a scene, or into talk with someone).
  // made: who the player chose to be, where they were asked (see TerminalCreation), in place of --as.
  // --earned: every surface earned as play begins (Earned.every: the lenses, the map, the encyclopedia, the journal),
  // the stage a walk across the country, or a spec of an earned surface, plays on (compactification, OR-1245).
  // The countries this process's lives come into, kept (CountryCache, on disk where its composition root gives a store:
  // the terminal's play, the instruments that time a start): a life's country made once and each life installed into
  // a copy of it (OR-7774). None, and every world is drawn whole, as a spec's is.
  static countries?: CountryCache;
  // o.countries: a host's own, where it starts lives beside others (the play service's rooms), in place of these.
  static async start(o: Asked, watch?: Stopwatch, made?: CreatureGenerationContext)
    : Promise<{ journey: Journey; lead: string[]; source?: BundleSource; report?: WorldReport }> {
    // --strict-atlas: every glance fails on a coloured claim the company has no grounds for (Grounds, OR-2033).
    const started = await PlayTool.begun(o, watch, made);
    // --strict-atlas: this start's glances, its campaign's alone (OR-8435).
    if (o.strict) { started.journey.session.campaign.grounds = 'strict'; }
    if (o.earned) { Earned.grant(started.journey.session.campaign); }
    return started;
  }
  // The calling of somebody named by their people alone (--as=dwarf): a ranger, or the first their people may follow.
  static calling(raceId: string): string {
    const open = ItemCatalog.canon.ancestry(raceId)?.classes ?? ['ranger'];
    return open.includes('ranger') ? 'ranger' : open[0]!;
  }
  private static async begun(o: Asked, watch?: Stopwatch, made?: CreatureGenerationContext)
    : Promise<{ journey: Journey; lead: string[]; source?: BundleSource; report?: WorldReport }> {
    if (o.specialization && (!o.as || made || o.part)) {
      throw new Error('--specialization requires --as and cannot be combined with a made character or part');
    }
    if (o.specialization && o.as) { o = this.specialized(o); }
    if (o.part) { return PlayParts.start(o.part.kind, o.part.id, o.part.into, o.part.context); }
    // A world made ahead for this very start, where one is kept (StartSnapshots: the terminal's and the gate's store).
    const kept = o.world ? await PlayTool.snapshot(o, made) : undefined;
    if (kept) { return kept; }
    const [raceId = 'human', classId = PlayTool.calling(raceId), name = 'Aud', backgroundId] =
      (o.as ?? '').split('/').map(x => x.trim() || undefined);
    // A campaign played as someone of the player's choosing (race/calling/Name[/background]), not its own company.
    if (!o.world) {
      const source = o.source ?? NodeBundleSource.shared;
      const party: { party?: CreatureGenerationContext[] } = o.as ? { party: [{ name, raceId, classId,
        ...backgroundId ? { backgroundId } : {},
        ...o.specialization ? { traits: [o.specialization] } : {} }] } : {};
      // A bare module (site.kyr): played as a campaign of it alone, on the shared rules (see SingleModule).
      if (o.campaign!.endsWith('.kyr')) {
        const one = SingleModule.source(await readFile(o.campaign!, 'utf8'), party);
        const journey = await Journey.start(one.campaign, o.seed, { source: one.source });
        return { journey, lead: [], source: one.source };
      }
      if (party.party) {
        const manifest = JSON.parse(await source.read(source.resolve(o.campaign!))) as Pick<CampaignManifest, 'party'>;
        party.party = party.party.concat(manifest.party?.slice(1) ?? []);
      }
      return { journey: await Journey.start(o.campaign!, o.seed, { ...party, source }), lead: [], source };
    }
    // Who --as names is made as creation makes them: the world's rolls placed where the calling wants them (CL-08).
    // --standing: the lot it begins in (Standings: commoner, hero, aristocrat, prince).
    const one = { name, raceId, classId, rolled: Creation.rolled(o.world, classId),
      ...backgroundId ? { backgroundId } : {}, ...o.standing ? { standing: o.standing } : {},
      ...o.specialization ? { traits: [o.specialization] } : {} };
    // A life made by creation begins in its country's opening; one scripted --as, only in one asked for by name.
    const opening = made || o.opening ? StockOpenings.chosen(o.world, o.opening, made?.perk) : undefined;
    // Its far placements held back until neared or shown, as every client begins a life (PendingPlacements, OR-1822):
    // kept in its transcript as Drawn.lazy, so that a replay draws it so again, and one kept before draws it whole.
    // --whole: the world installed whole, for an instrument that reads the world's truth rather than plays a life (the
    // world gate's census of every band a country holds; the reads census's per-turn work). --frame: those nearer held
    // through the first frame too, as the page begins a life (PendingPlacements.soon; the quality gate's start).
    const origin = o.origin ?? await Stopwatch.in(watch, 'Asking where it begins',
      () => PlayTool.given(o.world!, made ?? one, !!made, { countries: o.countries, design: o.country }));
    const drawn = { party: [made ?? one], origin, ...o.country ? { country: o.country } : {},
      ...o.chain ? { chain: o.chain } : {}, ...opening ? { opening } : {}, ...o.turn ? { turn: o.turn } : {},
      ...o.whole ? {} : { lazy: o.frame ? 'frame' as const : true } };
    const { session, world } = await DrawnWorld.drawn(o.world, drawn, NodeBundleSource.shared,
      { watch, countries: o.countries ?? PlayTool.countries });
    // An origin whose premise this world has not placed is not offered (creation leaves its card out: Origins.choices),
    // nor begun by name: --as herbs on a1 had set out with "No aim is held".
    if (!session.campaign.module.entities.some(e => e.id.startsWith('origin__'))) {
      throw new Error(`no ${drawn.origin ? `${drawn.origin} origin` : 'origin'} in ${o.world}`);
    }
    return { journey: Journey.of(session), lead: [], source: world.source, report: world.report };
  }
  private static specialized(o: Asked): Asked {
    const [race = 'human', calling = PlayTool.calling(race), name = 'Aud', background] =
      o.as!.split('/').map(x => x.trim() || undefined);
    const choice = PlaySpecialization.chosen(calling, o.specialization, race);
    if (!ItemCatalog.canon.ancestry(race)?.classes.includes(choice.calling)) {
      throw new Error(`Invalid character: ${race} cannot be ${choice.calling}`);
    }
    return { ...o, as: [race, choice.calling, name, background].filter(Boolean).join('/'),
      specialization: choice.specialization };
  }
  // What a drawn world's start is asked by, all of it: what it is drawn for follows from these alone (the origin given,
  // the opening chosen, the life's rolls), so a snapshot is kept by them. What is done after the start (--earned, a
  // check's roll, the steps) is not of it.
  static ask(o: ReturnType<typeof PlayTool.parse>, made?: CreatureGenerationContext): unknown[] {
    return ['play', o.world, o.as ?? null, o.origin ?? null, o.chain ?? null, o.opening ?? null, o.whole,
      made ?? null, ...o.standing ? [o.standing] : [], ...o.country ? [o.country] : [],
      ...o.specialization ? [{ specialization: o.specialization }] : [], ...o.turn ? [{ turn: o.turn }] : []];
  }
  // The start kept for these options, taken up, its country beyond drawn as a drawn world's is (see DrawnWorld).
  private static async snapshot(o: ReturnType<typeof PlayTool.parse>, made?: CreatureGenerationContext)
    : Promise<{ journey: Journey; lead: string[]; source: BundleSource } | undefined> {
    const session = await StartSnapshots.take(PlayTool.ask(o, made));
    const drawn = session?.transcript.drawn;
    if (!session || !drawn) { return undefined; }
    session.extend(new Frontier(o.world!, NodeBundleSource.shared, DrawnWorld.options(drawn)));
    return { journey: Journey.of(session), lead: [], source: NodeBundleSource.shared };
  }
  // Where the world gives a life to begin, by the engine's own creation flow: the country drawn as the page draws it,
  // the past named in --as chosen as its kind, and the circumstance it asks for (see CreationFlow.circumstance).
  // at: the countries kept, and what a narrator said of the country (CountryDesigns).
  static async given(seed: string, member: CreatureGenerationContext, made = false,
    at: { countries?: CountryCache; design?: CountryDesign } = {}): Promise<string | undefined> {
    const { countries = PlayTool.countries, design } = at;
    // Begun by name, with no past named: only the reasons it offers are read (Creation.origins).
    if (!made && !member.backgroundId) {
      const origins = await Creation.origins(seed, NodeBundleSource.shared, countries, design);
      return origins.find(id => id === 'wanderer') ?? origins[0];
    }
    const setting = await new Creation().generate(seed, design, NodeBundleSource.shared);
    // The tools' and recorded walks' own starting point where the world has it (the wanderer); a world without one
    // (iscoed: the drove, the pans, the weir) gives its own. A client with nothing named does not come here: the
    // terminal's adventure and the runner begin as the page's new life at once does, by creation (SetOut, OB-21).
    if (!made && setting.origins?.some(o => o.id === 'wanderer')) { return 'wanderer'; }
    const catalog = Creation.catalog();
    const you = { ...setting.party[0]!, raceId: member.raceId, classId: member.classId, name: member.name } as Member;
    // Of the people it was written as, whoever creation offers there (DR-487: a lizardfolk named in --as).
    const theirs = { ...setting.offers, ...member.raceId ? { ancestries: [member.raceId] } : {} };
    const flow = new CreationFlow({ ...setting, offers: theirs }, catalog, you);
    const kind = catalog.backgrounds.find(b => b.id === member.backgroundId)?.kind;
    // A life scripted with no past begins as its country's first, as the recorded walks were played; one made at
    // creation is drawn by who it is (CreationFlow.circumstance).
    if (!kind && !made) { return setting.origins?.[0]?.id; }
    if (kind) { flow.choose('before', kind); }
    return flow.circumstance();
  }
  // A kept play's command played again, to where it comes (see Traces).
  // seen: shown the play at its end (Happened, which adds what happened in it; the story graph's KeptLives).
  static async again(args: string[], seen?: { add(j: Journey): unknown }): Promise<Came> {
    const o = this.parse(args), { journey: j, lead } = await this.start(o);
    j.roll(o.roll);
    for (const step of [...lead, ...await this.steps(o.file), ...o.steps]) { await j.step(step); }
    seen?.add(j);
    return this.came(j);
  }
  private static came(j: Journey): Came {
    return { at: j.at(j.campaign.playerActor ?? 'party') ?? '', watch: j.watch(), told: j.taken.at(-1)?.page ?? '' };
  }
  static async steps(file: string | undefined): Promise<string[]> {
    if (!file) { return []; }
    const read = JSON.parse(await readFile(file, 'utf8')) as string[] | Record<string, string[]>;
    return Array.isArray(read) ? read : Object.values(read).flat();
  }
  static probe(j: Journey, probe: string): string {
    const [name, ...args] = probe.trim().split(/\s+/);
    if (!name) { return ''; }
    // @relation lists what holds of it, for a relation of any arity.
    if (name.startsWith('@')) {
      const held = j.campaign.world.related(name.slice(1)).filter(f => args.every((a, i) => f.args[i] === a));
      return `${probe}: ${held.map(f => `(${f.args.join(', ')})`).join(' ') || 'none'}`;
    }
    // A measure is one by its name, `#` said or not: `hour clock` had ended in a stack trace (Tethys's papercut 11).
    const bare = name.replace(/^#/, ''), { measures } = j.campaign.module;
    const counted = bare !== name || measures.some(m => m.name === bare || m.name.endsWith(`__${bare}`));
    return `${probe}: ${counted ? j.measure(bare, ...args) : j.holds(bare, ...args) ? 'yes' : 'no'}`;
  }
  // Where a walk played leaves the company, and when: the watch a step waits by, and the hour a story is written to
  // (its author counted watches from the morning by hand: Lot Forty-One's friction, OR-13249).
  static stands(j: Journey): string {
    return `-- watch ${j.watch()}, at ${j.at(j.campaign.playerActor ?? 'party') ?? 'nowhere'}, ${FictionalTime.clock(j.watch())}`;
  }
  static async main(args: string[], print: (line: string) => void = console.log): Promise<number> {
    const o = this.parse(args);
    if (!o.campaign && !o.world && !o.part) { print(this.usage); return 1; }
    let started: Awaited<ReturnType<typeof PlayTool.start>>;
    try { started = await this.start(o); } catch (e) { print(`! ${(e as Error).message}`); return 1; }
    const j = started.journey, steps = [...started.lead, ...await this.steps(o.file), ...o.steps];
    j.roll(o.roll);
    let failed = 0;
    for (const step of steps) {
      const before = j.taken.length;
      try { await j.step(step); } catch (e) { print(`! ${(e as Error).message}`); failed = 1; break; }
      for (const t of j.taken.slice(before)) {
        if (t.grave) { print(`! asked first: ${t.grave}`); }
        print(`[${t.label}] ${t.page}`);
      }
    }
    print(PlayTool.stands(j));
    for (const p of o.probes) {
      try { print(this.probe(j, p)); } catch (e) { print(`! ${p}: ${(e as Error).message}`); failed = 1; }
    }
    // A scene or someone played into shows what can be done there, or asked.
    if (o.choices || o.part) { for (const line of this.offered(j.choices().map(c => [c.full, c.label]))) { print(`  ${line}`); } }
    if (o.keep && !failed) {
      const play = args.filter((a, i) => a !== '--keep' && args[i - 1] !== '--keep');
      print(`kept as ${await Traces.keep(o.keep, { play, ...this.came(j) })}: bun test test/traces.test.ts plays it again`);
    }
    return failed;
  }
  // What is offered here first, then the pack, one line to a thing with its acts after it, each once (the Grand Tour's
  // friction P1: every thing's every act, twice over).
  static offered(choices: [full: string, label: string][]): string[] {
    const pack = new Map<string, string[]>();
    for (const [, label] of choices.filter(([, l]) => l.startsWith('Pack › '))) {
      const [thing, ...act] = label.slice('Pack › '.length).split(' › ');
      const acts = pack.get(thing!) ?? []; pack.set(thing!, acts);
      if (!acts.includes(act.join(' › '))) { acts.push(act.join(' › ')); }
    }
    return [...choices.filter(([full, label]) => full !== label).map(([full]) => full),
      ...[...pack].map(([thing, acts]) => `${thing}: ${acts.join(' · ')}`)];
  }
}
