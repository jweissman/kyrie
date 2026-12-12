import { RegionGeography } from './region-geography';
import { RegionSites } from './region-sites';
import { RegionZones } from './region-zones';
import { RegionWriter, type Contact, type Region, type Settlement } from './region-writer';
import { ReferenceSettlement } from './reference-settlement';
import { SettlementWriter } from './settlement-writer';
import { WorldAssembler, type Placement, type ScenarioManifest } from './world-assembler';
import { KyrTemplates } from './kyr-template';
import { ModuleSource } from './kyr-values';
import text from '../../data/generation/scenes/word.kyrt' with { type: 'text' };

// The module that spreads word of a placed scenario: each hook is an established fact, known to carriers in the
// settlement nearest it and its neighbour along the road, offered as something to ask about; any of them reveals
// the way in, and so does looking about where it starts, when the scenario says what is found there.
export class ScenarioWord {
  static readonly template = KyrTemplates.parse(text);
  // A group of the template's lines, filled: its declarations as values (KyrTemplates.declared), the module's head and
  // its closing brace as their text.
  private static word(group: string, values: Record<string, string>): string[] {
    const lines = this.template.sections.filter(s => s.group === group).flatMap(s => s.lines);
    const head = /^Module /.test(lines[0] ?? '') ? 1 : 0, end = lines.at(-1)?.trim() === '}' ? 1 : 0;
    return [...KyrTemplates.fill(lines.slice(0, head), values),
      ...KyrTemplates.declared(lines.slice(head, lines.length - end), values, 'word'),
      ...KyrTemplates.fill(lines.slice(lines.length - end), values)];
  }
  // Word goes from the settlement nearest the trouble to its neighbour along the road: never to the reference game's
  // town, which hears of nothing out in the country but its old woods (the owner, 26 November, OR-1074).
  static towns(region: Region, home: Settlement): Settlement[] {
    const road = RegionGeography.roads(region)
      .find(r => (r.from.id === home.id && !ReferenceSettlement.is(region, r.to))
        || (r.to.id === home.id && !ReferenceSettlement.is(region, r.from)));
    return [home, road ? (road.from.id === home.id ? road.to : road.from)
      : region.settlements[(region.settlements.indexOf(home) + 1) % region.settlements.length]!]
      .filter(t => !ReferenceSettlement.is(region, t));
  }
  // Its text, and what it declares as values beside it (word.kyr.ir.json, which its manifest names: ModuleSource).
  static of(s: ScenarioManifest, placement: Placement, at: { region: Region; contacts: Contact[] }) {
    const made = ModuleSource.written(() => this.made(s, placement, at));
    if (!made) { return undefined; }
    const { text, source } = ModuleSource.parted(this.file, made.lines);
    const ir = source.declared.length ? JSON.stringify(source) : undefined;
    return { source: text.join('\n'), imports: made.imports, ...ir ? { ir } : {},
      manifest: { ...made.manifest, ...ir ? { ir: { [this.file]: `${this.file}.ir.json` } } : {} } };
  }
  static readonly file = 'word.kyr';
  private static made(s: ScenarioManifest, placement: Placement, at: { region: Region; contacts: Contact[] }) {
    const { region, contacts } = at;
    const hooks = s.hooks ?? [];
    if (!hooks.length && !s.route) { return undefined; }
    const q = JSON.stringify;
    const firstSite = Object.entries(s.places).find(([, p]) => p.site)?.[0];
    const site = region.sites.find(w => w.id === placement.bindings[firstSite ?? '']);
    const home = site ? RegionWriter.near(region, site)
      : region.settlements.find(t => Object.values(placement.bindings).includes(t.id)) ?? region.settlements[0]!;
    const towns = this.towns(region, home);
    const imports: Record<string, string> = { party: `${RegionWriter.id}.party` }, lines: string[] = [];
    lines.push(...this.word('head', { instance: placement.instance, name: q(`Word of ${s.name}`) }));
    // Local names are prefixed so they cannot shadow a rule's parameter names (site, way…).
    if (s.route) { lines.push(...this.word('route', {})); imports.route_in = WorldAssembler.ref(s.route, placement); }
    const carriers = new Set<string>();
    if (s.route && s.found && site) { this.searched(s.found, `{${firstSite}}`, { placement, lines, imports, declared: carriers }); }
    for (const [index, hook] of hooks.entries()) {
      const fact = `h${index + 1}`;
      lines.push(...this.word('hook', { fact })); imports[fact] = WorldAssembler.ref(hook.fact, placement);
      if (s.route && hook.opens !== false) { lines.push(...this.word('opens', { fact })); }
      // Carriers in the towns nearest the scenario, and members' contacts anywhere who hear that kind of news.
      const tellers = new Map<string, string>();
      for (const town of new Set(towns)) {
        for (const channel of hook.channels) {
          const speaker = WorldAssembler.speakers[channel] as 'innkeeper';
          tellers.set(`${town.id}_${speaker}`, SettlementWriter.standing(region, town, speaker));
        }
      }
      for (const c of contacts.filter(c => hook.channels.includes(c.channel))) {
        tellers.set(c.carrier, c.room);
        c.concern ??= this.plainly(hook.topic, placement, region);
      }
      for (const [carrier, room] of tellers) {
        const topic = `${fact}_${carrier}`;
        if (!carriers.has(carrier)) {
          lines.push(...this.word('carrier', { carrier })); carriers.add(carrier);
          if (!carriers.has(room)) { lines.push(...this.word('room', { room })); carriers.add(room); }
        }
        imports[carrier] = `${placement.rid}.${carrier}`; imports[room] = `${placement.rid}.${room}`;
        const said = q(this.named(hook.topic, placement, { lines, imports, declared: carriers }));
        lines.push(...this.word('told', { topic, said, carrier, fact, room }));
        (placement.carriers[hook.fact] ??= []).push(carrier);
      }
      this.leads(fact, firstSite, { placement, lines, imports, declared: carriers, region,
        tellers: [...tellers.keys()] });
    }
    lines.push(...this.word('end', {}));
    const names = Object.keys(imports);
    const types = Object.fromEntries(names.map(n => [n, { type: n === 'party' ? 'group' : /^route_in$|^by_/.test(n)
      ? 'passage' : /^h\d+$|^named_/.test(n) ? 'fact' : /_(taproom|shrine|shop|green)$|^at_/.test(n) ? 'place' : 'group' }]));
    return { lines, imports,
      manifest: { version: 1, source: this.file, rules: ['world'], globals: ['party'], imports: names, roles: types } };
  }
  // A hook's topic as a stranger would say it, with each place it names as it looks: "trouble at the fallen walls".
  static plainly(text: string, placement: Placement, region: Region): string {
    return text.replace(/\{(\w+)\}/g, (whole, role: string) => {
      const id = placement.bindings[role], seat = RegionGeography.seats(region).find(x => x.site.id === id);
      return seat ? RegionSites.seenAs(seat, region) : region.settlements.find(t => t.id === id)?.name ?? whole;
    });
  }
  // A hook's topic names the places it is about by role: {den} becomes a reference to the bound place, so it is said
  // as the company knows it (a grassed mound, until someone names it).
  private static named(text: string, placement: Placement,
    at: { lines: string[]; imports: Record<string, string>; declared: Set<string> }): string {
    return text.replace(/\{(\w+)\}/g, (whole, role: string) => {
      const id = placement.bindings[role];
      if (!id) { return whole; }
      const local = `at_${role}`;
      if (!at.declared.has(local)) {
        at.lines.push(...this.word('place', { local }));
        at.imports[local] = `${placement.rid}.${id}`; at.declared.add(local);
      }
      return `{${local}}`;
    });
  }
  // What people say of it names the place: two rumours of "a lone tower", one of a green light and one of an old well
  // behind it, had left the owner unsure (7 November) whether they were one place. Heard from whoever tells it, it
  // names the place, which is called by its name from then on, in every rumour of it and on the map; heard, not seen,
  // so that no land is known by it.
  private static names(fact: string, site: Region['sites'][number] | undefined, at: { placement: Placement;
    lines: string[]; imports: Record<string, string>; declared: Set<string>; region: Region; tellers: string[] }) {
    const seat = site && RegionGeography.seats(at.region).find(x => x.site.id === site.id);
    if (!site || !seat) { return; }
    const local = `named_${site.id}`, q = JSON.stringify, seen = RegionSites.seenAs(seat, at.region);
    if (!at.declared.has(local)) {
      at.lines.push(...this.word('named', { local }));
      at.imports[local] = `${at.placement.rid}.${site.id}_named`; at.declared.add(local);
    }
    // Said by whoever tells it, in words that are theirs, so that the notes' "Dreg told you" is so (OR-254: "Black Howe
    // is the name of the grassed mound … they speak of" was heard near the innkeeper, and filed as told by him, by a
    // company that had not spoken to him). Its name last, so that no verb has to agree with what it is seen as ("The
    // fallen walls they speak of is called Fengate": the prose census, 17 November).
    // Once, by the first of them there: two in one room had both said it (Dreg, then Gesk).
    for (const [i, carrier] of at.tellers.entries()) {
      const said = `{${carrier}} has a name for the ${seen.replace(/^(an?|the) /i, '')} you heard of: ${site.name}.`;
      const first = at.tellers.slice(0, i).map(t => ` and not together(${t}, party)`).join('');
      at.lines.push(...this.word('names', { fact, i: `${i}`, carrier, local, first, said: q(said) }));
    }
  }
  // What people say of it says where it is, and the way there as the place's own way is told (RegionSites): the
  // trails through wild country to where its track starts, and the track. Before, a starting town told of five such
  // troubles and none of them could be set out for (the M16 deepening).
  private static leads(fact: string, role: string | undefined, at: { placement: Placement; lines: string[];
    imports: Record<string, string>; declared: Set<string>; region: Region; tellers: string[];
  }) {
    const id = role && at.placement.bindings[role], site = at.region.sites.find(s => s.id === id);
    if (!id) { return; }
    this.names(fact, site, at);
    at.lines.push(...this.word('leads', { fact, place: this.named(`{${role}}`, at.placement, at).slice(1, -1) }));
    const zone = RegionGeography.atlas(at.region).zones.find(z => z.id === site?.zone);
    for (const way of [...zone ? RegionZones.told(at.region, zone, site!.part ?? 0) : [], ...site ? [`${id}_track`] : []]) {
      const local = `by_${way}`;
      if (!at.declared.has(local)) {
        at.lines.push(...this.word('by', { local })); at.imports[local] = `${at.placement.rid}.${way}`;
        at.declared.add(local);
      }
      at.lines.push(...this.word('via', { fact, local }));
    }
  }
  // The way in is found by looking about where it starts, as well as by hearing of the trouble: a company that came
  // on the place by itself is not shut out of it (the follow-up review searched a pit and found no way down into it).
  static readonly sign = 'There is more here than the way you came by, and the place would bear searching.';
  private static searched(found: { known: string; told: string }, role: string,
    at: { placement: Placement; lines: string[]; imports: Record<string, string>; declared: Set<string> }) {
    const place = this.named(role, at.placement, at).slice(1, -1), q = JSON.stringify;
    // Said where the way starts, so that a company come there without the word is told the place bears searching:
    // the mouth of Silkholme sink had stood with no way in and nothing said of one (the owner, 10 November).
    at.lines.push(...this.word('searched', { known: q(found.known), place, told: q(found.told), sign: q(ScenarioWord.sign) }));
  }
}
