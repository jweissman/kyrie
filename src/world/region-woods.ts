import { KyrTemplates, type KyrSection } from './kyr-template';
import type { Settlement } from './region-writer';
import type { DeepWoods } from './deep/deep-purposes';
import { SettlementArchetypes, type SettlementArchetype } from './settlement-archetypes';

// The old woods beside the reference game's settlement (the owner, 25 November: "Have you been into the old woods?";
// doc/design/direction-2026-11-25-reference-game.md §3; register OR-611): entered at once from the town's heart, with
// several places of their own, some known and some found by tracks, by asking or by searching, every way among them
// taking time; and under the fallen stones, seen on the way up to them, the way down into the deep place the town would
// otherwise have had under its vault (see RegionUndertown.catacombs), in plain sight between them (OR-1501). What the
// woods are is the author's, in data/generation/town/woods.kyrt; this fills in the town, the deep place and its makers,
// the way up to the stones the world drew (FirstDeep.approach: the old ride, the burners' clearing, the hollow way;
// OR-7353), the deep's second door, its vent's head in the woods ({vent}, its words the deep's own), and whose the last
// field is, where the town has a smith (smith: growing-room's farm; none in a fragment of the woods alone).
export class RegionWoods {
  static readonly template = SettlementArchetypes.woods.template;
  // The approach written where none is drawn (a fragment of the woods in a spec): the old ride, as it always was.
  static readonly ride = 'ride';
  // Every approach the template writes.
  static get approaches(): string[] {
    return SettlementArchetypes.woods.approaches;
  }
  static lines(s: Settlement, at: { w: string; site: string; old: string; sky?: string[]; approach?: string;
    vent?: string; words?: DeepWoods; archetype?: SettlementArchetype; smith?: string }): string[] {
    const kind = at.archetype ?? SettlementArchetypes.woods;
    const q = JSON.stringify, t = s.id, w = at.w, approach = at.approach ?? kind.approaches[0]!;
    const way = this.said(approach, kind);
    const mound = (at.words?.mound
      ?? 'Under the beeches the ground rises to a long mound. Great mossy stones lie fallen along it, set in a row once by {old}.')
      .replace('{old}', at.old);
    const door = at.vent && at.words ? { vent: at.vent, top: at.words.top, topscene: at.words.topscene,
      topsign: at.words.topsign, topknown: at.words.topknown, slip: at.words.slip } : undefined;
    // The deep place's name, its way down and its sight of awe, said here of the town (the woods' `stair`).
    const values = { t, town: s.name, w, site: at.site, old: at.old, dealer: `${t}_innkeeper`, mound, ...way,
      ...door, farm: at.smith ? ` farm bound to ${at.smith}.` : '',
      wet: this.weather(at.sky, ['rainy', 'stormy']), windy: this.weather(at.sky, ['windy', 'stormy', 'rainy']),
      named: q(this.fill(kind.words.named, s.name, at.site)), found: q(this.fill(kind.words.found, s.name, at.site)),
      awe: q(this.fill(kind.words.awe, s.name, at.site)) };
    // The traveller's arc (the `companion` section and the wild's `tale`, OR-7452) only where the town has a traveller
    // at its fire.
    const arc = ['companion', `${kind.prefix}tale`];
    return this.sections(kind, approach, !!door).filter(x => !arc.includes(x.group) || s.traveller)
      .flatMap(x => KyrTemplates.declared(x.lines, values, 'woods'));
  }
  private static fill(x: string, town: string, site: string): string {
    return x.replaceAll('{town}', town).replaceAll('{site}', site);
  }
  // The template's sections for an approach: every one of its own groups, the approach's option, and the second door's
  // where the deep has one.
  private static sections(kind: SettlementArchetype, approach: string, door: boolean): KyrSection[] {
    const p = kind.prefix, own = kind.template.sections.filter(x => this.own(x.group, p));
    const drawn = new Set([`${p}approach`, `${p}top`, `${p}topvia`]);
    return own.filter(x => !drawn.has(x.group)
      || (x.group === `${p}approach` && x.option === approach) || (door && x.group === `${p}top`)
      || (door && x.group === `${p}topvia` && x.option === approach));
  }
  // The groups every archetype's town is written from, its own words of them given as values (its `folk`): the talk of
  // the one who buys what the wild gives (OR-10824), and the arc of the traveller at the fire.
  static readonly shared: ReadonlySet<string> = new Set(['dealer', 'companion']);
  // The groups of every archetype's town but the woods', which has its own: what its shrine-keeper asks.
  static readonly beyond: ReadonlySet<string> = new Set(['rite']);
  // Whether a group of the template is an archetype's: under its prefix, or, for the woods, under none of another's; or
  // every archetype's.
  private static own(group: string, prefix: string): boolean {
    return this.shared.has(group) || (prefix ? group.startsWith(prefix) || this.beyond.has(group)
      : !this.beyond.has(group) && !SettlementArchetypes.all.some(a => a.prefix && group.startsWith(a.prefix)));
  }
  // What an approach says of itself for the generator (">> name: words"): where the stones lie, the herb-wife's word,
  // the way drawn on the brothers' letter, where the second door is off. With the archetype's words of its wild, as its
  // people say them (its `folk`).
  static said(approach: string, kind = SettlementArchetypes.woods): Record<string, string> {
    return { wild: kind.words.wild, ...this.saidBy(kind, 'folk', 'folk'), ...this.saidBy(kind, 'approach', approach) };
  }
  // What a section of an archetype's says of itself: an approach, or its people's words of its wild (`folk`).
  private static saidBy(kind: SettlementArchetype, group: string, option: string): Record<string, string> {
    const section = kind.template.sections.find(x => x.group === `${kind.prefix}${group}`
      && [option, `${kind.prefix}${option}`].includes(x.option));
    if (!section) { throw new Error(`The ${kind.id} have no ${group} ${option}`); }
    const lines = section.said.map(l => /^(\w+):\s*(.*)$/.exec(l)).filter(m => !!m);
    return Object.fromEntries(lines.map(m => [m![1]!, m![2]!]));
  }
  // A condition on the weathers named that the country's sky has (RegionWeather.kinds), or one that never holds where
  // it has none of them (a country with no calendar has no sky).
  static weather(sky: string[] | undefined, kinds: string[]): string {
    const had = kinds.filter(k => sky?.includes(k));
    return had.length ? `(${had.map(k => `state(sky, weather_${k})`).join(' or ')})` : 'false';
  }
}
