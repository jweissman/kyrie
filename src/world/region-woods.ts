import text from '../../data/generation/town/woods.kyrt' with { type: 'text' };
import { KyrTemplates } from './kyr-template';
import type { Settlement } from './region-writer';

// The old woods beside the reference game's settlement (the owner, 25 November: "Have you been into the old woods?";
// doc/design/direction-2026-11-25-reference-game.md §3; register OR-611): entered at once from the town's heart, with
// several places of their own, some known and some found by tracks, by asking or by searching, every way among them
// taking time; and under the fallen stones, seen from the old ride, the way down into the deep place the town would
// otherwise have had under its vault (see RegionUndertown.catacombs), in plain sight between them (OR-1501). What the
// woods are is the author's, in data/generation/town/woods.kyrt; this fills in the town, the deep place and its makers.
export class RegionWoods {
  static readonly template = KyrTemplates.parse(text);
  static lines(s: Settlement, at: { w: string; site: string; old: string; sky?: string[] }): string[] {
    const q = JSON.stringify, t = s.id, w = at.w;
    // The deep place's name, its way down and its sight of awe, said here of the town (the woods' `stair`).
    const values = { t, town: s.name, w, site: at.site, old: at.old, dealer: `${t}_innkeeper`,
      wet: this.weather(at.sky, ['rainy', 'stormy']), windy: this.weather(at.sky, ['windy', 'stormy', 'rainy']),
      named: q(`Under the fallen stones in the old woods above ${s.name} a stair goes down, into ${at.site}.`),
      found: q(`The way down into ${at.site} is between the fallen stones under the beeches, in the old woods.`),
      awe: q(`The steps come out on a ledge, and your light goes out into nothing. Below you is a hall that could hold the whole of ${s.name}, its pillars going down further than the light does, and far down water lies still. Nobody in ${s.name} knows it is here.`) };
    return this.template.sections.flatMap(x => KyrTemplates.declared(x.lines, values, 'woods'));
  }
  // A condition on the weathers named that the country's sky has (RegionWeather.kinds), or one that never holds where
  // it has none of them (a country with no calendar has no sky).
  static weather(sky: string[] | undefined, kinds: string[]): string {
    const had = kinds.filter(k => sky?.includes(k));
    return had.length ? `(${had.map(k => `state(sky, weather_${k})`).join(' or ')})` : 'false';
  }
}
