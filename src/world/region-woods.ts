import text from '../../data/generation/town/woods.kyrt' with { type: 'text' };
import { KyrTemplates, type KyrSection } from './kyr-template';
import type { Settlement } from './region-writer';
import type { DeepWoods } from './deep/deep-purposes';

// The old woods beside the reference game's settlement (the owner, 25 November: "Have you been into the old woods?";
// doc/design/direction-2026-11-25-reference-game.md §3; register OR-611): entered at once from the town's heart, with
// several places of their own, some known and some found by tracks, by asking or by searching, every way among them
// taking time; and under the fallen stones, seen on the way up to them, the way down into the deep place the town would
// otherwise have had under its vault (see RegionUndertown.catacombs), in plain sight between them (OR-1501). What the
// woods are is the author's, in data/generation/town/woods.kyrt; this fills in the town, the deep place and its makers,
// the way up to the stones the world drew (FirstDeep.approach: the old ride, the burners' clearing, the hollow way;
// OR-7353), and the deep's second door, its vent's head in the woods ({vent}, its words the deep's own).
export class RegionWoods {
  static readonly template = KyrTemplates.parse(text);
  // The approach written where none is drawn (a fragment of the woods in a spec): the old ride, as it always was.
  static readonly ride = 'ride';
  // Every approach the template writes.
  static get approaches(): string[] {
    return [...new Set(this.template.sections.filter(x => x.group === 'approach').map(x => x.option))];
  }
  static lines(s: Settlement, at: { w: string; site: string; old: string; sky?: string[]; approach?: string;
    vent?: string; words?: DeepWoods }): string[] {
    const q = JSON.stringify, t = s.id, w = at.w, approach = at.approach ?? this.ride;
    const way = this.said(approach), mound = (at.words?.mound
      ?? 'Under the beeches the ground rises to a long mound. Great mossy stones lie fallen along it, set in a row once by {old}.')
      .replace('{old}', at.old);
    const door = at.vent && at.words ? { vent: at.vent, top: at.words.top, topscene: at.words.topscene,
      topsign: at.words.topsign, topknown: at.words.topknown, slip: at.words.slip } : undefined;
    // The deep place's name, its way down and its sight of awe, said here of the town (the woods' `stair`).
    const values = { t, town: s.name, w, site: at.site, old: at.old, dealer: `${t}_innkeeper`, mound, ...way,
      ...door,
      wet: this.weather(at.sky, ['rainy', 'stormy']), windy: this.weather(at.sky, ['windy', 'stormy', 'rainy']),
      named: q(`Under the fallen stones in the old woods above ${s.name} a stair goes down, into ${at.site}.`),
      found: q(`The way down into ${at.site} is between the fallen stones under the beeches, in the old woods.`),
      awe: q(`The steps come out on a ledge over a hall that could hold the whole of ${s.name}. Its pillars go down past your light, and far down water lies still.`) };
    // The traveller's arc (the `companion` section, OR-7452) only where the town has a traveller at its fire.
    return this.sections(approach, !!door).filter(x => x.group !== 'companion' || s.traveller)
      .flatMap(x => KyrTemplates.declared(x.lines, values, 'woods'));
  }
  // The template's sections for an approach: every one of its own groups, the approach's option, and the second door's
  // where the deep has one.
  private static sections(approach: string, door: boolean): KyrSection[] {
    const drawn = new Set(['approach', 'top', 'topvia']);
    return this.template.sections.filter(x => !drawn.has(x.group)
      || (x.group === 'approach' && x.option === approach) || (door && x.group === 'top')
      || (door && x.group === 'topvia' && x.option === approach));
  }
  // What an approach says of itself for the generator (">> name: words"): where the stones lie, the herb-wife's word,
  // the way drawn on the brothers' letter, where the second door is off.
  static said(approach: string): Record<string, string> {
    const section = this.template.sections.find(x => x.group === 'approach' && x.option === approach);
    if (!section) { throw new Error(`The woods have no approach ${approach}`); }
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
