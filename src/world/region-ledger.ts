import { ModuleParser, type Module } from 'kyr-lang';
import written from '../../data/assembly/vocabulary.kyr' with { type: 'text' };
import { Content } from '../content';
import { Ledger, type Commitment } from './compose/ledger';
import { Foundings } from './founding';
import { Terrain } from './land/terrain';
import { ReferenceSettlement } from './reference-settlement';
import { RegionFaith } from './region-faith';
import { RegionGeography } from './region-geography';
import { RegionRumours } from './region-rumours';
import { RegionSites } from './region-sites';
import { RegionZones } from './region-zones';
import { SettlementWriter } from './settlement-writer';
import type { Region, Settlement } from './region-writer';

type Post = 'innkeeper' | 'merchant' | 'priest';
type Words = Record<string, string>;
// A country as drawn, told to the assembler's ledger before any of it is written, so that what its writer binds one
// thing to another by is a kit's slots and constraints and no code of its own (the fellow's: data/kits/fellow). The
// facts are in the assembly vocabulary, of the ids the country is written with; Geography reads the same country, once
// written, for the kits installed into it. Beside them the words each is spoken of by: its name, and what else an
// author may say of it ({of.where}).
export class RegionLedger {
  private static readonly posts: readonly Post[] = ['innkeeper', 'merchant', 'priest'];
  private static vocabulary?: Module;
  readonly ledger: Ledger;
  private readonly words = new Map<string, Words>();
  private readonly facts: Commitment[] = [];
  constructor(private readonly region: Region) {
    region.settlements.forEach((s, i) => { this.town(s, i); });
    this.wilds(); this.sites(); this.past();
    const vocabulary = RegionLedger.vocabulary ??= ModuleParser.parseWithin(Content.vocabulary(), written);
    this.ledger = Ledger.restore(vocabulary, this.facts);
  }
  // What is said, its words filled: a slot by the name of what fills it ({home}), or by another word of it
  // ({home.inn}); own: the speaker's words, before any slot's.
  said(text: string, bindings: Words, own: Words = {}): string {
    return text.replace(/\{(\w+)(?:\.(\w+))?\}/g, (whole, slot: string, word?: string) =>
      (word ? undefined : own[slot]) ?? this.words.get(bindings[slot] ?? '')?.[word ?? 'name'] ?? whole);
  }
  private tell(fact: string, ...args: string[]): void { this.facts.push({ fact, args, by: { by: 'country' } }); }
  // A settlement, whoever holds a post in it, and the country's god and its own.
  private town(s: Settlement, i: number): void {
    const { region } = this, own = ReferenceSettlement.is(region, s), cults = RegionFaith.cults(region);
    if (!i) { this.words.set('region', { name: region.name, god: cults[0]!.name, title: cults[0]!.title }); }
    this.words.set(s.id, { name: s.name, inn: own ? ReferenceSettlement.house(s) : s.inn, god: cults[i]!.name });
    this.tell('settlement', s.id); this.tell('square', s.id, `${s.id}_green`);
    this.tell('dwells', `${s.id}_traveller`, s.id);
    for (const post of RegionLedger.posts) {
      const who = `${s.id}_${post}`;
      this.words.set(who, { name: s[post] });
      this.tell('dwells', who, s.id); this.tell('post', who, post); this.tell('work', who, own ? post : this.work(i, post));
      this.tell('stands', who, SettlementWriter.standing(region, s, post));
    }
    if (own) { return; }
    for (const seat of RegionRumours.nearest(region, s, RegionRumours.told(region))) { this.tell('told', s.id, seat.site.id); }
  }
  // What a post is where the settlement's founding has no inn, shop or shrine of its own for it.
  private work(i: number, post: Post): string {
    const f = Foundings.of(this.region, i);
    return post === 'innkeeper' ? f.keeping === 'inn' ? post : f.keeping
      : post === 'merchant' ? f.selling === 'door' ? 'door' : post : f.holy === 'shrine' ? post : f.holy;
  }
  private wilds(): void {
    for (const zone of RegionGeography.atlas(this.region).zones) {
      const marks = RegionZones.landmarks(this.region, zone), heart = marks.find(m => m.id.endsWith('_heart')) ?? marks.at(-1)!;
      this.words.set(zone.id, { name: zone.naming.name, edge: marks[0]!.name, heart: heart.name });
      this.tell('wilds', zone.id); this.tell('wildKind', zone.id, zone.wild); this.tell('toldBy', zone.id, `${zone.id}_mapped`);
      this.away(zone.id, zone.cells);
    }
  }
  private sites(): void {
    for (const seat of RegionRumours.told(this.region)) {
      const { id, kind, name, work, cell } = seat.site;
      this.words.set(id, { name, where: RegionSites.where(seat, this.region) });
      this.tell('heardOf', id); this.tell('siteKind', id, kind); this.tell('toldBy', id, `${id}_named`);
      if (work) { this.tell('plan', id, work.plan); }
      this.away(id, [cell!]);
    }
  }
  private past(): void {
    const { history } = this.region;
    if (!history) { return; }
    for (const { art, epithet, craft, fate } of history.makers) {
      const id = `history_${art}`;
      this.words.set(id, { name: epithet, craft, fate });
      this.tell('makers', id); this.tell('toldBy', id, id); this.tell('endedBy', id, `${id}_fate`);
    }
    const { name, were, fall } = history.successors, id = 'history_successors';
    this.words.set(id, { name, were, fall }); this.tell('successors', id); this.tell('toldBy', id, id);
  }
  // How far a place lies from each settlement, by its nearest cell.
  private away(id: string, cells: readonly number[]): void {
    const { land } = RegionGeography.atlas(this.region);
    for (const s of this.region.settlements) {
      this.facts.push({ fact: 'hexes', args: [s.id, id], by: { by: 'country' },
        value: cells.reduce((least, c) => Math.min(least, Terrain.distance(land, c, s.cell!)), Infinity) });
    }
  }
}
