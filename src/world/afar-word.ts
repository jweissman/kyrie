import { Draw } from './land/draw';
import { RegionElements } from './region-elements';
import { RegionKey } from './region-key';
import { ScenarioWord } from './scenario-word';
import type { Region } from './region-writer';
import type { Placement, ScenarioManifest } from './world-assembler';

// What the people of the first town's own hex, outside the town, have heard of the stories further out (OR-14079): of
// 68 stories near four led lives, 41 stood past the hex, and a life of a hundred presses had not heard that they were
// there. The town itself hears of nothing out in the country but its old woods (OR-1074), so it is the miller, the
// pinder or whoever keeps a gate (the chain beside the town: RegionElements) who tells of them, a thing at a time, in
// a line or two that its scenario has for it (afar). It gives no aim and no place on the map, since a company without
// one cannot go: it is a reason to want the map. Written into the hearsay's module (AdventureHearsay).
export interface Afar { id: string; said: string; site?: string }
export class AfarWord {
  // Those a country's placements have, each with the site it is at, where it is at one.
  static of(placements: readonly Placement[], library: readonly { manifest: ScenarioManifest }[], rid: string): Afar[] {
    return placements.filter(p => p.rid === rid).flatMap(p => {
      const s = library.find(e => e.manifest.id === p.scenario)?.manifest;
      if (!s?.afar) { return []; }
      const role = Object.entries(s.places).find(([, at]) => at.site)?.[0], site = role && p.bindings[role];
      return [{ id: p.instance.replace(/\W/g, '_'), said: s.afar, ...site ? { site } : {} }];
    });
  }
  // Each by a draw of its own, dealt round to those there are; what one tells after their first waits for the company
  // to have left them since.
  static lines(region: Region, afar: readonly Afar[]): { lines: string[]; names: string[] } {
    const who = RegionElements.neighbours(region), key = `${RegionKey.of(region)}:afar`;
    if (!who.length) { return { lines: [], names: [] }; }
    const told = afar.map(a => ({ a, at: Draw.race(`${key}:${a.id}`) })).sort((x, y) => x.at - y.at).map(x => x.a);
    const lines = told.flatMap((a, i) => this.told(a, who[i % who.length]!, told[i - who.length]?.id));
    return { lines, names: [...who.slice(0, told.length), ...told.flatMap(a => a.site ? [a.site] : [])] };
  }
  private static told({ id, said, site }: Afar, carrier: string, before?: string): string[] {
    const fact = `afar_${id}_told`, of = { fact, topic: `afar_${id}_word`, carrier }, q = JSON.stringify;
    return [...ScenarioWord.word('afar', { fact, said: q(said) }),
      ...ScenarioWord.word('told', { ...of, said: q(said), room: 'square' }),
      ...site ? ScenarioWord.word('been', { fact, place: site }) : [],
      ...before ? ScenarioWord.word('in_turn', { ...of, before: `afar_${before}_told` }) : [],
      ...ScenarioWord.word('volunteered', { ...of, said: q(`{${carrier}} has news for you: '${said}'`),
        after: before ? ` and inTurn(${fact})` : '' })];
  }
}
