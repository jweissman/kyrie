import { Draw } from './land/draw';
import { SettlementWriter } from './settlement-writer';
import { Planner, type Plan } from './compose/planner';
import { Trace } from './compose/trace';
import type { Kit, KitManifest } from './compose/kit';
import { RegionGeography } from './region-geography';
import { RegionFaith } from './region-faith';
import { RegionLedger } from './region-ledger';
import { RegionZones } from './region-zones';
import type { Region, Settlement } from './region-writer';
import tables from '../../data/generation/scenes/fellows.json';
import kit from '../../data/kits/fellow/kit.json';
import knows from '../../data/kits/fellow/tables.json';
import { RegionKey } from './region-key';
import { KyrTemplates } from './kyr-template';
import text from '../../data/generation/scenes/fellows.kyrt' with { type: 'text' };

interface Calling { knows: Record<string, { label: string; says: string }>; remarks: Record<string, string>;
  ruin: string[]; story: string[][]; shrine?: string; market?: string }
interface Table { kin: string[]; work: Record<string, string>; home: string[]; homecoming: string[];
  greet: Record<string, string>; ask: { label: string; says: string[] }; callings: Record<string, Calling> }
// One traveller as they would be in a company: who they are and their calling; what the planner bound for them (who
// they have at home, what their calling has taught them); and the country it was bound in, with their own words.
interface Fellow { s: Settlement; id: string; member: string; name: string; calling: Calling; plan: Plan;
  country: RegionLedger; words: Record<string, string> }

// Whoever goes along with a company is somebody. Each settlement's traveller comes from another settlement of the
// country, where someone of theirs keeps the inn, the shop or the shrine, and is welcomed there with them; their
// calling has taught them something a company can use (the paths of a wood, a holy place, news nobody likes to
// talk about, who made the old metalwork), told when they are asked; they say what they think of a place that
// touches their calling, the first time the company comes to one; and on a quiet night they will tell a story of
// their own, a little at a time. All of it is said only while they travel with the company and are awake.
// Who each has at home, where, and what they know are bound by the planner from the country as drawn, by the slots and
// constraints of the fellow's kit (data/kits/fellow); this fills the author's words with what it bound.
export class RegionFellows {
  static readonly table = tables as unknown as Table;
  static readonly kit: Kit = { path: 'data/kits/fellow/kit.json', manifest: kit as unknown as KitManifest,
    tables: knows as unknown as Kit['tables'] };
  static readonly template = KyrTemplates.parse(text);
  private static group(group: string, values: Record<string, string>): string[] {
    return KyrTemplates.group(this.template, group, values, 'fellows');
  }
  static lines(region: Region): string[] {
    const fellows = this.fellows(region);
    return [...this.places(region),
      ...fellows.flatMap(f => [...this.talk(region, f), ...this.kin(region, f), ...this.remarks(region, f)])];
  }
  // The kinds of place a fellow may have something to say at, as facts about the places, once for the country: the
  // landmarks of each kind, the doors of the makers' works, the greens of the towns.
  private static places(region: Region): string[] {
    const marks = this.marks(region), kinds = [...new Set(marks.map(l => l.kind!))];
    return [...this.group('places', {}), ...kinds.flatMap(kind => this.group('mark', { kind })),
      ...marks.flatMap(l => this.group('marked', { kind: l.kind!, at: l.id })),
      ...this.doors(region).flatMap(x => this.group('door', { at: x.site.id })),
      ...region.settlements.filter(x => x.size === 'town').flatMap(x => this.group('green', { at: x.id })),
      ...region.settlements.flatMap(x => this.rooms(region, x)), ...this.group('favours', {})];
  }
  // Each town's rooms that somebody keeps, where one who goes with the company may ask a favour of it.
  private static rooms(region: Region, s: Settlement): string[] {
    const has = SettlementWriter.rooms(region, s);
    return Object.entries({ taproom: 'innkeeper', shop: 'merchant', shrine: 'priest' } as const).flatMap(([room, role]) =>
      has[room as keyof typeof has] ? this.group('room', { room, at: `${s.id}_${room}`, keeper: `${s.id}_${role}` }) : []);
  }
  private static marks(region: Region) {
    const said = new Set(Object.values(this.table.callings).flatMap(c => Object.keys(c.remarks)));
    return RegionGeography.atlas(region).zones.flatMap(z => RegionZones.landmarks(region, z))
      .filter(l => l.kind && said.has(l.kind));
  }
  private static doors(region: Region) {
    return RegionGeography.seats(region).filter(x => !x.site.work?.great && !x.site.work?.imperial);
  }
  // Each settlement's traveller, planned one after another by one planner, so that none is given what another has
  // while there is something else (the kit's preferences).
  static fellows(region: Region): Fellow[] {
    const country = new RegionLedger(region), key = `${RegionKey.of(region)}:fellows`, trace = new Trace();
    const planner = new Planner(country.ledger, trace, key), { manifest } = this.kit;
    return region.settlements.filter(s => this.table.callings[s.calling]).map(s => {
      const id = `${s.id}_traveller`, name = s.traveller, step = `${manifest.id}#${id}`;
      const plan = planner.plan(this.kit, { step, given: { fellow: id, town: s.id, country: 'region' },
        context: { calling: s.calling } });
      if (!plan) { throw new Error(`${region.name} has no home for ${name}: ${trace.refusals().at(-1)}`); }
      planner.establish(manifest.provides, plan, { step, by: { by: step } });
      const words = { name, tie: this.dealt(region, s, 'tie', this.table.kin),
        work: country.said(this.table.work[plan.bindings.work!]!, plan.bindings) };
      return { s, id, member: `member_${id}_person`, name, calling: this.table.callings[s.calling]!, plan, country, words };
    });
  }
  // One of several sayings, dealt to the country's fellows: none twice until all are used.
  private static dealt<T>(region: Region, s: Settlement, what: string, list: readonly T[]): T {
    const dealt = Draw.deal(`${RegionKey.of(region)}:fellows:${what}`, list.map((_, i) => `${i}`),
      region.settlements.map(x => x.id));
    return list[Number(dealt.get(s.id))]!;
  }
  // A saying of theirs, its words filled, as a Kyr string.
  private static says(f: Fellow, text: string, own: Record<string, string> = {}): string {
    return JSON.stringify(this.capital(f.country.said(text, f.plan.bindings, { ...f.words, ...own })));
  }
  // What can be said with them on the road: where they come from, what they know, and a story over three nights.
  private static talk(region: Region, f: Fellow): string[] {
    const q = JSON.stringify, at = { f: f.id, member: f.member }, { plan: { bindings, choices } } = f;
    const known = f.calling.knows[choices.knows ?? ''];
    return [...this.group('fellow', at),
      ...this.group('home', { ...at, asks: q(`Ask ${f.name} about home`),
        says: this.says(f, this.dealt(region, f.s, 'home', this.table.home)) }),
      ...known ? this.group('knows', { ...at, asks: this.says(f, known.label), says: this.says(f, known.says),
        fact: bindings.fact! }) : [],
      ...this.dealt(region, f.s, 'story', f.calling.story).flatMap((beat, n) => this.group('night', { ...at,
        i: `${n + 1}`, n: `${n}`, asks: q(`Sit up late with ${f.name}`), says: this.says(f, beat) }))];
  }
  // Their own: coming home with them, the welcome there (and food for the road), and what their kin says of them.
  private static kin(region: Region, f: Fellow): string[] {
    const { kin, green, room, role } = f.plan.bindings as Record<'kin' | 'green' | 'room' | 'role', string>;
    return this.group('kin', { f: f.id, member: f.member, kin, green, room,
      home: this.says(f, this.dealt(region, f.s, 'homecoming', this.table.homecoming)),
      greets: this.says(f, this.table.greet[role]!), asks: this.says(f, this.table.ask.label),
      says: this.says(f, this.dealt(region, f.s, 'ask', this.table.ask.says)) });
  }
  // What they say on coming somewhere that touches their calling, the first time only: a charcoal-burners' clearing,
  // a fold on the fell, the first ruin, a market; and at every shrine, a pilgrim's words to its god.
  private static remarks(region: Region, f: Fellow): string[] {
    const c = f.calling, at = { f: f.id, member: f.member };
    const kinds = new Set(this.marks(region).map(l => l.kind!));
    const lines = Object.entries(c.remarks).filter(([k]) => kinds.has(k)).flatMap(([kind, said]) =>
      this.group('remark', { ...at, kind, says: this.says(f, said) }));
    if (this.doors(region).length) {
      lines.push(...this.group('ruin', { ...at, says: this.says(f, this.dealt(region, f.s, 'ruin', c.ruin)) }));
    }
    if (c.market && region.settlements.some(x => x.size === 'town' && x.id !== f.s.id)) {
      lines.push(...this.group('market', { ...at, green: `${f.s.id}_green`, says: this.says(f, c.market) }));
    }
    const cults = RegionFaith.cults(region);
    if (c.shrine) {
      region.settlements.forEach((x, i) => SettlementWriter.rooms(region, x).shrine && lines.push(...this.group('prays',
        { ...at, town: x.id, says: this.says(f, c.shrine!, { god: cults[i]!.name }) })));
    }
    return lines;
  }
  // "the Water-Wardens" begins a sentence as "The Water-Wardens".
  private static capital(text: string): string {
    return text.replace(/(^|[.?!]\s+'?)the /g, (_, lead: string) => `${lead}The `);
  }
}
