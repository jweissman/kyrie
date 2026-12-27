import { describe, expect, it } from 'bun:test';
import { DrawnWorld } from '../src/composition/drawn-world';
import { NodeBundleSource } from '../src/campaign/node-bundle-source';
import { ModuleSource, ModuleParser, ModuleCompiler, ModuleWriter, type Module } from 'kyr-lang';
import { RuntimeCapabilities } from '../src/campaign/runtime-capabilities';

// The settlement writer's Observe, the Topic each town's keeper is asked of a land beyond by (by bytes the largest
// of a drawn country's constructs) and the stretches' ways and sights (RegionTracts' Passage and Observe, the next),
// declared as values, each where its line was and nothing of it in the text (ModuleSource; AX-04,
// doc/architecture/mission-22/generated-ir.md (archived: docs-prune-2026-12-28)), held to the text they stand for by a
// differential harness: over the
// six countries, a1 and iscoed,
// each world begun twice in one process, once with the values written as their Kyr and parsed as before, once lowered
// into their files' modules, and the two the same module and the same game. A malformed value is refused by the
// validator that refuses the text. And every template family's sections, filled as values from the template's Kyr
// read once with its placeholders as holes (TemplateShapes; OR-1900), held so to the text they stand for.
const seeds = ['kite', 'thorn', 'wren', 'kahitude', 'mere', 'ember', 'a1', 'iscoed'];
const party = { origin: 'wanderer', party: [{ name: 'W', raceId: 'human', classId: 'warrior', backgroundId: 'soldier' }] };
async function begun(seed: string, asText: boolean) {
  ModuleSource.asText = asText;
  try { return await DrawnWorld.start(seed, party, NodeBundleSource.shared); } finally { ModuleSource.asText = false; }
}
// Where a staging was written, its line and each name it binds, which the text's has and a value's has not (a
// template's line is no line of the country's: TemplateShapes.unplaced); everything else of it is held.
function unplaced(m: Module): Module {
  for (const r of m.semantic ?? []) {
    if (r.input?.kind !== 'staging') { continue; }
    delete r.span; delete r.input.spec.span; delete r.input.spec.written;
  }
  for (const s of m.stagings ?? []) { delete s.span; delete s.written; }
  return m;
}
// And where a module's own vocabulary was declared, which a game keeps (ModuleSymbols): the line of the text's, and the
// generator of a value's (the career's, the first aims': OR-7970).
const unsited = (game: string) => JSON.stringify(JSON.parse(game, (k, v: unknown) => k === 'sites' ? undefined : v));
describe('a drawn country\'s declarations made as values', () => {
  it('makes the module and the game the text makes, in every country of the corpus', async () => {
    const differ: string[] = [];
    let moved = 0, topics = 0, ways = 0;
    for (const seed of seeds) {
      const text = await begun(seed, true), ir = await begun(seed, false);
      const [a, b] = [unplaced(text.campaign.module), unplaced(ir.campaign.module)];
      if (JSON.stringify(a) !== JSON.stringify(b)) { differ.push(`${seed}: module`); }
      if (unsited(text.canonical()) !== unsited(ir.canonical())) { differ.push(`${seed}: game`); }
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
  }, 900000);
  it('refuses a malformed value as the text is refused, naming what it is', () => {
    const kyr = (when: string) => `Module t "t" { Place yard "the yard" is room outdoors.
  Observe o at yard when ${when} "".
  Goal false. }`;
    const check = (m: Module) => new ModuleCompiler(RuntimeCapabilities.signatures, false).validate(m);
    const said = (f: () => void) => { try { f(); return 'accepted'; } catch (e) { return (e as Error).message; } };
    const fromText = said(() => check(ModuleParser.parse(kyr('nosuch(yard)'))));
    // The value declared where its line was, in a text that holds nothing for it.
    const declared = { id: 'o', place: 'yard', when: ModuleWriter.call('nosuch', 'yard'), text: 'It is here.' };
    const text = kyr('true').replace(/ {2}Observe[^\n]*\n/, ''), at = text.indexOf('  Goal');
    const fromValue = said(() => check(ModuleParser.parse(text, [{ observation: declared, kyr: '', at,
      provenance: { generator: 'test', construct: 'Observe' } }])));
    expect(fromValue).not.toBe('accepted');
    expect(fromValue).toBe(fromText);
  });
});
