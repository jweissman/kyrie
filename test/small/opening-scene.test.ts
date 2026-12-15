import { describe, expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import { NodeBundleSource } from '../../src/campaign/node-bundle-source';
import { StockOpenings } from '../../src/world/stock-openings';
import { SceneLint } from '../../src/cli/scene-lint';
import { DeclaredLines, SceneModules } from 'kyr-lang';

// An opening written as a scene script and the Kyr kept beside it (OR-7825: the adit, Under the fall): read as one
// module, the Kyr's head over both bodies, the script lowered, the template's slots ({town}) left for the world to
// fill.
describe('an opening in scene form', () => {
  it('is read as one module of its Kyr and its script lowered', async () => {
    const o = await StockOpenings.load(NodeBundleSource.shared, 'adit');
    expect(o.manifest.source).toEqual(['opening.kyr', 'opening.scene']);
    expect(o.source.split('\n')[0]).toBe('Module adit "Under the fall" {');
    expect(o.source.match(/^Module /gm)).toHaveLength(1);
    expect(o.source).toContain('Situation under_the_fall "Under the fall" at fall {');
    expect(DeclaredLines.text(o.source)).toMatch(/Person dai "Dai Probert" at gallery \{/);
    expect(DeclaredLines.text(o.source))
      .toMatch(/Topic dai_help with dai "Tell Dai you will get him out" when .* once \{/);
    expect(o.source).toContain('{town}');
  });
  // The oubliette's stakes, talk and facts in words (OR-8097): ## Stakes its Situation, a talk page Wenna's questions,
  // the front matter's facts its premise.
  it('lowers the oubliette\'s stakes, talk, facts, flags, aims and clock from the script alone', async () => {
    const o = await StockOpenings.load(NodeBundleSource.shared, 'oubliette'), source = DeclaredLines.text(o.source);
    const kyr = readFileSync('data/openings/oubliette/opening.kyr', 'utf8');
    expect(source).toContain('Situation mill_held "The mill at the ford" at pit {');
    // Morrow resolved four ways (OR-8733): talked round, outwitted, paid or fought.
    expect(source).toContain('Core captain "Captain Morrow in the mill yard, talked round, outwitted, paid or fought" of '
      + 'captain resolved when (beaten(party) or paid(party) or talked(party) or penned(party)).');
    // Its incidents interlock (OR-8734): the grate forced before the cellar, the means found past the rats before
    // Wenna.
    expect(source).toContain('Incident grate "the grate bolted over the toll-pit, with Kell\'s key in it" of kell resolved '
      + 'when (grateForced(party)).');
    expect(source).toContain('Incident means "Aled\'s iron bar on the wheel-shaft, past the rats" of party resolved when '
      + '(barTaken(party)).');
    expect(source).toMatch(/Topic wenna_silver with wenna "Ask Wenna about the toll-silver" when .* once \{/);
    expect(source).toContain('Entity charter: fact "The mill at the ford keeps the ford toll by an old charter.');
    // And its flags (front matter's flags:, declared by the glossary, private), its aims (## Aims) and its clock (the
    // EVENTs at noon): none of them Kyr beside the script either.
    expect(source).toContain('Relation grudge(group, group) private.');
    expect(source).toContain('Objective o_pit when (grateForced(party)) and (not been(party, cellar)) toward cellar ');
    expect(source).toMatch(/Rule noon_hangs when .* \{ Slay miller\. Retract noosed\(miller\)\./);
    expect(kyr).not.toMatch(/^\s*(Situation|Topic|Objective|Relation|Entity \w+: fact|Rule noon)\b/m);
  });
  // A breed before its kind (OR-8129): `two midden rats` lowers to the kind and its variant, as Variant midden is
  // written in Kyr; a calling after an ancestry, and a kind alone, as before.
  // What Aled says of the yard is said only while it is so (OR-8802, a cold play: cut loose after Morrow was penned and
  // his riders gone, he had still said they slept in the barn and Morrow stood alone in the yard).
  it('has Aled tell of the sleeping riders only while Morrow holds the yard and the bell can ring', async () => {
    const o = await StockOpenings.load(NodeBundleSource.shared, 'oubliette'), source = DeclaredLines.text(o.source);
    const cut = /Action cut_aled_hale_loose[^]*?\n {2}\}/.exec(source)?.[0] ?? '';
    expect(cut).toContain('I\'ll stand with you');
    expect(cut).not.toContain('asleep in my barn');
    const told = source.split('\n').find(l => l.includes('Six riders asleep in my barn')) ?? '';
    expect(told).toMatch(/holds\(captain, yard\)/);
    expect(told).toMatch(/at\(captain, yard\)/);
    expect(told).toMatch(/state\(bellrope, taut\)/);
  });
  it('reads a breed before its kind in a cast entry', async () => {
    const path = 'data/openings/oubliette/opening.scene', text = readFileSync(path, 'utf8');
    const bred = text.replace('two rats of the first level', 'two midden rats of the first level');
    const [plain, breed] = await Promise.all([text, bred].map(async t =>
      DeclaredLines.text((await SceneModules.lower([path], [t], NodeBundleSource.shared))[0]!)));
    expect(breed).toMatch(/Person rats "the race rats" nowhere \{[^}]*Numbers 2\.\s+Species rat\.\s+Variant midden\./);
    expect(plain).toMatch(/Person rats "the race rats" nowhere \{[^}]*Numbers 2\.\s+Species rat\.\s+Level 1\./);
    expect(plain).toMatch(/Ancestry human\.\s+Calling warrior\.\s+Level 2\./);
  });
  it('is linted as the world fills it: its company, rooms and binds given, its gear\'s slots and reason filled', () => {
    expect(SceneLint.compiled(['data/openings/oubliette/opening.scene']).filter(f => f.level === 'error')).toEqual([]);
  });
});
