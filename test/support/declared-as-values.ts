import { expect } from 'bun:test';
import { ModuleSource, type Module } from 'kyr-lang';
import { DrawnWorld } from '../../src/composition/drawn-world';
import { NodeBundleSource } from '../../src/campaign/node-bundle-source';

// A drawn country's declarations made as values, held to the text they stand for (test/generated-ir, two countries
// each night; test/more-countries, six more each week).
export class DeclaredAsValues {
  private static readonly party = { origin: 'wanderer',
    party: [{ name: 'W', raceId: 'human', classId: 'warrior', backgroundId: 'soldier' }] };
  private static async begun(seed: string, asText: boolean) {
    ModuleSource.asText = asText;
    try {
      return await DrawnWorld.start(seed, this.party, NodeBundleSource.shared);
    } finally { ModuleSource.asText = false; }
  }
  // Where a staging was written, its line and each name it binds, which the text's has and a value's has not (a
  // template's line is no line of the country's: TemplateShapes.unplaced); everything else of it is held.
  private static unplaced(m: Module): Module {
    for (const r of m.semantic ?? []) {
      if (r.input?.kind !== 'staging') { continue; }
      delete r.span; delete r.input.spec.span; delete r.input.spec.written;
    }
    for (const s of m.stagings ?? []) { delete s.span; delete s.written; }
    return m;
  }
  // And where a module's own vocabulary was declared, which a game keeps (ModuleSymbols): the line of the text's, and
  // the generator of a value's (the career's, the first aims': OR-7970).
  private static unsited(game: string): string {
    return JSON.stringify(JSON.parse(game, (k, v: unknown) => k === 'sites' ? undefined : v));
  }
  static async held(seeds: readonly string[]): Promise<void> {
    const differ: string[] = [];
    let moved = 0, topics = 0, ways = 0;
    for (const seed of seeds) {
      const text = await DeclaredAsValues.begun(seed, true),
        ir = await DeclaredAsValues.begun(seed, false);
      const [a, b] = [this.unplaced(text.campaign.module), this.unplaced(ir.campaign.module)];
      if (JSON.stringify(a) !== JSON.stringify(b)) { differ.push(`${seed}: module`); }
      if (this.unsited(text.canonical()) !== this.unsited(ir.canonical())) { differ.push(`${seed}: game`); }
      const own = /_(day|night|tap|life|shop_scene|shrine_view_seen)$/, tract = /^region__(tw|tl_|tr)\d*/;
      moved += (b.observations ?? []).filter(o => own.test(o.id)).length;
      ways += b.entities.filter(e => tract.test(e.id)).length;
      topics += b.actions.filter(x => /_beyond_told_/.test(x.id)).length;
    }
    expect(differ).toEqual([]);
    // Each template family's sections filled as values from its Kyr read once, with its placeholders as holes
    // (TemplateShapes; OR-1900): the works' and deep places', the undertown's, the town's people and talk, the wild's.
    const families = ['work', 'deep', 'undertown', 'teachers', 'errands', 'outskirts', 'ties', 'pleasures', 'afoot',
      'threads', 'room', 'meetings', 'roving', 'roads', 'astray', 'animals', 'bond', 'riddle', 'career', 'aims',
      'acquaintance'];
    expect(families.filter(f => !(ModuleSource.templated.get(f) ?? 0))).toEqual([]);
    expect(moved).toBeGreaterThan(seeds.length * 6);
    expect(topics).toBeGreaterThan(seeds.length * 20);
    expect(ways).toBeGreaterThan(seeds.length * 20);
  }
}
