import { Canon } from '../canon/canon';
import { Expressions } from '../rules/expressions';
import { GenerationSetting } from '../canon/generation-setting';
import { RegionGeography } from './region-geography';
import type { Region, Settlement } from './region-writer';
import { ReferenceSettlement } from './reference-settlement';
import { RegionKey } from './region-key';
import { KyrTemplates } from './kyr-template';
import settlement from '../../data/generation/town/settlement.kyrt' with { type: 'text' };

// A settlement's shrine: whose it is, what it is, how it is kept and how it came to be. Its form is Orsino's kind
// (altar, fountain…); what it is called is what its seat shows ("a well-head with a carved lip" is the well-head of
// its god, not a fountain), so the name and the sentence before it cannot disagree (DN-06).
export interface Cult {
  deity: string; name: string; domain: string; title: string; form: string; called: string; look: string;
  seat: string; practice: string; history: string; offering: number;
}
type Groups = { groups: Record<string, string[]> };
interface Tables {
  shrineForm: Groups; shrineLook: Groups; shrineSeat: Groups; shrinePractice: Groups; shrineHistory: Groups;
  localCult: { groups: Record<string, { _key: string; domain: string }[]> };
}

// The faith of a generated region, after Orsino's deity and shrine templates. The first settlement keeps the region's
// god; another may keep the god of the land it stands by, as people keep the gods of the places they live beside (the
// river's at a ford, the storm god's under a pass, the wood's). Each shrine has Orsino's form (altar, statue,
// fountain, obelisk, mural, relic) and look (ancient, overgrown, humble…), a practice of its faith, a history of the
// place, and Orsino's offering of a few coins for the god's favour.
export class RegionFaith {
  static get tables(): Tables { return GenerationSetting.tables as unknown as Tables; }
  // A town's faith in its author's words, in data/generation/town/settlement.kyrt (`holy`).
  static readonly template = KyrTemplates.parse(settlement);
  static cults(region: Region): Cult[] {
    return region.settlements.map((s, i) => this.cult(region, s, i));
  }
  private static cult(region: Region, s: Settlement, i: number): Cult {
    const rng = new Expressions(`${RegionKey.of(region)}:${s.id}:faith`), land = this.land(region, i);
    const local = i > 0 && land ? this.tables.localCult.groups[land] : undefined;
    const pick = local && rng.number('1d100') <= 60 ? this.pick(local, rng) : undefined;
    // The archetype's own god, where the first town's archetype keeps one (the coast's sea-god: SettlementArchetypes).
    const god = i === 0 && ReferenceSettlement.is(region, s) ? ReferenceSettlement.archetype(region).god : undefined;
    const deity = god?.deity ?? pick?._key ?? this.id(region.deity);
    const domain = god?.domain ?? pick?.domain ?? region.domain;
    const form = this.pick(this.tables.shrineForm.groups[domain] ?? this.tables.shrineForm.groups.default!, rng);
    const named = { land: this.landName(region, land), town: s.name,
      country: RegionGeography.country[region.terrain] ?? 'country' };
    const t = this.tables, name = Canon.deities[deity]?.name ?? region.deity;
    const look = this.pick(t.shrineLook.groups.default!, rng), seat = this.pick(t.shrineSeat.groups[form]!, rng);
    return { deity, domain, form, called: this.called(seat) ?? form, name, title: this.title(deity, domain, rng), look,
      seat: this.bare(seat),
      practice: this.pick(t.shrinePractice.groups[domain] ?? [''], rng),
      history: this.fill(this.bare(this.pick(this.agreeing(t.shrineHistory.groups[land ?? 'default'] ?? [''], seat), rng)), named),
      offering: rng.number('1d4+1') };
  }
  // A seat says what it is made of ([stone], [wood], [water]…); a history that assumes what it is made of ("cut from
  // the first tree felled") is told only of a seat made so. The rest are told of any.
  private static agreeing(histories: string[], seat: string): string[] {
    const made = this.made(seat), fit = histories.filter(h => !this.made(h) || this.made(h) === made);
    return fit.length ? fit : this.tables.shrineHistory.groups.default!.filter(h => !h.startsWith('['));
  }
  // A seat's tag says what it is made of and, after a bar, what it is called: [water|well-head].
  private static made(text: string): string | undefined { return /^\[(\w+)(?:\|[^\]]+)?\]/.exec(text)?.[1]; }
  private static called(text: string): string | undefined { return /^\[\w+\|([^\]]+)\]/.exec(text)?.[1]; }
  private static bare(text: string): string { return text.replace(/^\[[^\]]+\]/, ''); }
  // The land a settlement stands by, if its roads cross any: the river, the pass, the wood, the mere.
  private static land(region: Region, i: number): string | undefined {
    const id = region.settlements[i]?.id;
    return RegionGeography.roads(region).find(r => r.form && (r.from.id === id || r.to.id === id))?.form?.form;
  }
  private static landName(region: Region, form?: string): string {
    const land = region.land?.find(l => l.form === form);
    return land ? (['river', 'pass'].includes(land.form) ? `the ${land.name}` : land.name) : '';
  }
  private static fill(text: string, at: Record<string, string>): string {
    return text.replace(/\{(\w+)\}/g, (whole, key: string) => at[key] || whole);
  }
  // The catalog's id for a god's name: "Gwyn ap Nudd" is gwyn_ap_nudd.
  private static id(name: string): string { return name.toLowerCase().replaceAll(' ', '_'); }
  // How a god is titled: by its own lore's epithet ("Danu, Mother of the Gods"), not one made from its domain ("Lord
  // of Nature": OB-13); else as Orsino titles one, "Belenus, God of Light", a god Lord or God, a goddess Goddess. The
  // draw is made either way, so that nothing drawn after it moves.
  private static title(deity: string, domain: string, rng: Expressions): string {
    const female = Canon.deities[deity]?.gender === 'female', word = female ? 'Goddess' : this.pick(['God', 'Lord'], rng);
    return Canon.deities[deity]?.epithet ?? `${word} of ${Canon.domains[domain]?.name ?? domain}`;
  }
  private static pick<T>(list: T[], rng: Expressions): T { return list[rng.number(`1d${list.length}`) - 1]!; }
  // The shrine as Kyr: what stands there, whose it is and what it asks, and how it looks and is kept; in a shrine of
  // its own, or by the track where a hamlet keeps its god (a wayside shrine, told in a line).
  // What is seen first is what stands there, then whose it is; then how it is kept. Its story goes in the company's
  // notes on seeing it, not in the telling of it (doc/authoring/narratology.md (archived: docs-prune-2026-12-28)); so
  // does its practice, which is told,
  // not seen (the owner, 29 November: the flow holds an act, a speech or one sensed event; "Quarrels are settled
  // before it on the first day of the week" had stood in the first screen's telling).
  static lines(s: Settlement, cult: Cult, at = `${s.id}_shrine`, wayside?: string): string[] {
    const seat = cult.seat.charAt(0).toUpperCase() + cult.seat.slice(1);
    const text = wayside ? `By the track stands ${wayside}, a small weathered ${cult.called}. Offerings of ${s.trade} lie before it.`
      : `${seat}: the ${cult.called} of ${cult.name}, ${cult.title}. Offerings of ${s.trade} lie before it.`;
    const whose = `The ${cult.called} of ${cult.name} at ${s.name}`;
    const story = wayside || !cult.history ? '' : /^It /.test(cult.history) ? cult.history.replace(/^It /, `${whose} `)
      : `${whose}: ${cult.history}`;
    const past = wayside || !cult.practice ? story : [story || `${whose}.`, cult.practice].join(' ');
    const values = { t: s.id, at, name: wayside ?? `the ${cult.called} of ${cult.name}`, domain: cult.domain,
      offering: `${cult.offering}`, past, text: text.replace(/\s+/g, ' ').trim() };
    return [...KyrTemplates.declaredWhere(this.template, 'holy', values, 'faith'),
      ...KyrTemplates.declaredWhere(this.template, 'seen', values, 'faith')];
  }
}
