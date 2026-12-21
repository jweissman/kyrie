import { OpeningSpine } from '../../scripts/opening-spine';
import { describe, expect, it } from 'bun:test';
import { existsSync, readFileSync } from 'node:fs';
import { NodeBundleSource } from '../../src/campaign/node-bundle-source';
import { StockOpenings } from '../../src/world/stock-openings';
import { KnownWays } from '../../src/presentation/known-ways';
import { Tiny } from '../support/tiny';
import { WhyCommand } from '../../src/cli/why-command';
import { SceneLint } from '../../src/cli/scene-lint';
import { EngineOwned, DeclaredLines, SceneModules, World, ModuleWriter, WorldReceipts } from 'kyr-lang';

// An opening written as a scene script (OR-7825, the adit, Under the fall; OR-9162, its script alone): read as one
// module, the script lowered, the template's slots ({town}) left for the world to fill.
describe('an opening in scene form', () => {
  it('names every command and incident at the mill and resolves each incident on world facts', async () => {
    const mill = await OpeningSpine.module('oubliette');
    const plea = mill.initial.find(c => c.kind === 'assert' && c.call.name === 'plea' && c.call.args[0] === 'captain');
    const fact = plea?.kind === 'assert' && plea.call.args[1];
    expect(mill.entities.find(e => e.id === fact)?.lines).toEqual([
      { text: 'Morrow throws down his axe.' }, { text: "'Enough! Enough. Take your mill.'", by: 'captain' },
    ]);
    const census = await OpeningSpine.census('oubliette', mill);
    expect(census.actions).toBeGreaterThanOrEqual(46);
    expect(census.incidents).toBeGreaterThanOrEqual(8);
    expect(census.unsourced).toEqual([]);
    expect(census.missing).toEqual([]);
    expect(census.privateReads).toEqual([]);
    expect(census.privateRequirements).toEqual([]);
    expect(census.privateWrites).toEqual([]);
    expect(census.privateState).toEqual([]);
    const illegal = mill.rules!.flatMap(r => r.effects.filter(c => EngineOwned.rules.has(c.call.name))
      .map(c => [r.id, c.call.name]));
    expect(illegal).toEqual([]);
    expect(mill.rules!.find(r => r.id === 'noon_wenna_looks_up_the_river')).toMatchObject({
      teaches: 'hanged', by: 'wenna' });
    const recalls = mill.actions.filter(a => a.recalls);
    expect(recalls.length).toBeGreaterThanOrEqual(13);
    for (const a of recalls) {
      const receipt = WorldReceipts.call(mill.id, a.recalls!);
      expect(a.requires).toMatchObject({ kind: 'and', right: receipt });
      expect(mill.actions.find(q => q.id === a.recalls)!.success).toContainEqual({ kind: 'assert', call: receipt });
    }
    const trap = mill.actions.find(a => a.id === 'tell_morrow_the_silver_lies_in_the_toll_pit')!;
    expect(trap.success).toContainEqual({ kind: 'assert', call: ModuleWriter.call('captured', 'actor', 'captain') });
    const ambush = mill.actions.find(a => a.id === 'take_kell_as_he_steps_off_the_ladder')!;
    expect(ambush.success).toContainEqual({ kind: 'assert', call: ModuleWriter.call('captured', 'actor', 'kell') });
    expect(ambush.failure).toContainEqual({ kind: 'assert', call: ModuleWriter.call('toldBy', 'captain', 'kell', 'alarm') });
    expect(ambush.failure).toContainEqual({ kind: 'assert', call: ModuleWriter.call('knows', 'captain', 'alarm') });
  });
  it('reads the heap from the items still lying there, even with no gear taken', async () => {
    const m = await OpeningSpine.module('oubliette');
    const heap = ModuleWriter.call('gearInHeap', 'party');
    m.relations.push({ name: 'at', types: ['entity', 'place'], exclusive: true },
      { name: 'restores', types: ['item'], exclusive: false }, { name: 'company', types: ['group'], exclusive: false });
    expect(m.relations.some(r => r.name === 'gearBack')).toBe(false);
    const at = (item: string) => ModuleWriter.call('at', item, 'cellar');
    const base = [ModuleWriter.call('company', 'party'), at('other')];
    expect(new World(m, { relations: base, measures: [] }).test(heap)).toBe(false);
    const gear = [ModuleWriter.call('restores', 'held_1'), ModuleWriter.call('restores', 'held_2')];
    for (const left of [[at('held_1'), at('held_2')], [at('held_2')], [at('held_1')], []]) {
      const w = new World(m, { relations: [...base, ...gear, ...left], measures: [] });
      expect(w.test(heap)).toBe(left.length > 0);
    }
  });
  it('traces opening acts and incident phases by their installed identities', async () => {
    const t = await Tiny.start('Place pit "a pit" is room at 0, 0. Company party "You" of 1 at pit. Goal false.',
      { horizon: [] });
    t.session.drawnFor({ opening: 'oubliette', party: [] });
    const record = 'situation:oubliette/mill_held';
    const lines = await WhyCommand.report(t.journey, { action: 'renamed', elapsed: 1, result: 'success',
      combat: [], changes: [], act: { installation: 'oubliette', declaration: 'wenna_out' },
      lineage: { served: [{ record, incident: 'dark' }], resolved: [{ record, incident: 'captain' }],
        advanced: [{ record, from: 'captain', to: 'turned' }, { record, from: 'turned', to: 'done' }] } }, 0);
    const script = readFileSync('data/openings/oubliette/opening.scene', 'utf8').split('\n');
    const places = lines.slice(1).map(l => script[Number(/opening\.scene:(\d+)/.exec(l)?.[1]) - 1]?.trim());
    expect(places.map(l => l?.split(' ').slice(0, 2).join(' ')))
      .toEqual(['> [id', 'dark: the', 'core captain:', 'turn: Morrow', 'done when']);
    expect(places[0]).toContain('wenna_out');
  });
  it('reads the adit as its script alone: its knot, its things and its risks in words, no Kyr beside it', async () => {
    const o = await StockOpenings.load(NodeBundleSource.shared, 'adit'), source = DeclaredLines.text(o.source);
    expect(o.manifest.source).toBe('opening.scene');
    expect(existsSync('data/openings/adit/opening.kyr')).toBe(false);
    expect(o.source.split('\n')[0]).toBe('Module adit "Under the fall" {');
    expect(o.source.match(/^Module /gm)).toHaveLength(1);
    expect(source).toContain('Situation under_the_fall "Under the fall" at fall {');
    expect(source).toMatch(/Person dai "Dai Probert" at gallery \{/);
    expect(source).toMatch(/Topic dai_help with dai "Tell Dai you will get him out" when .* once \{/);
    expect(o.source).toContain('{town}');
    // Ivor resolved by a change the world keeps (off the prop), never by a flag of the script's own (OR-9162).
    // And in order (OR-9506): Ivor after the badger, the prop after Ivor, said once; his acts say neither.
    expect(source).toContain('Core ivor "Ivor Lloyd on the prop\'s far end: talked off, hailed by Dai, tricked or paid" of '
      + 'ivor after badger resolved when (not at(ivor, mouth)).');
    expect(source).toMatch(/Incident prop "[^"]*" of prop after ivor resolved when/);
    expect(/Action let_dai_call_ivor_off_the_prop[^]*?Requires ([^\n]*)/.exec(source)?.[1]).not.toMatch(/clear/);
    expect(source).not.toMatch(/ivorDone|ivorHeard|ivorHailed|ivorTalked|ivorTricked|ivorPaid|sett_bared|\bfed\(/);
    expect(source).not.toMatch(/Goal /);
    // Its bread the catalog's kind (eaten: food), its bar an item turned up by the event that clears the drift.
    expect(source).toContain('Item bait "your bread and cheese" is bread_and_cheese at fall.');
    expect(source).toContain('Item old_bar "an old miner\'s pinch-bar" is crowbar nowhere.');
    // A member the player picks put at risk, in words: the act takes them, its hazard declared where it is written.
    expect(source).toMatch(new RegExp(String.raw`Action heave_the_fallen_prop_up_alone\(actor: group, whoever: member\) `
      + String.raw`"Heave the fallen prop up alone; \{whoever\} takes the weight"[^]*?Resolve expose\(risk_weight_of_the_prop, whoever\)\.`));
    expect(source).toContain('Hazard risk_weight_of_the_prop "The weight of the prop" means { Deal (1d4) physical damage to '
      + 'ally unless strength save against (12). }');
  });
  // Every consequential act, line and beat of the adit names the script line it was written at (the architecture
  // review of 24 December, item 5: "every consequential act traceable to its script source"), as the command result
  // keeps it by its id (StockOpenings.written), and the script is linted as the world fills it.
  it('names the script line of every act, beat and line the adit tells, and lints as the world fills it', async () => {
    const o = await StockOpenings.load(NodeBundleSource.shared, 'adit'), source = DeclaredLines.text(o.source);
    const written = await StockOpenings.written(NodeBundleSource.shared, 'adit');
    const script = readFileSync('data/openings/adit/opening.scene', 'utf8').split('\n');
    const ids = [...source.matchAll(/\n {2}(?:Action|Event|Rule|Topic|Observe) (\w+)/g)].map(m => m[1]!);
    expect(ids.length).toBeGreaterThan(25);
    expect(ids.filter(id => !/^opening\.scene:\d+$/.test(written[`adit__${id}`] ?? ''))).toEqual([]);
    // The grope at its bullet.
    const at = Number(written.adit__feel_along_the_wall_in_the_dark!.split(':')[1]);
    expect(script[at - 1]).toMatch(/^\* Feel along the wall in the dark \[/);
    expect(SceneLint.compiled(['data/openings/adit/opening.scene']).filter(f => f.level === 'error')).toEqual([]);
  });
  // The oubliette's stakes, talk and facts in words (OR-8097): ## Stakes its Situation, a talk page Wenna's questions,
  // the front matter's facts its premise.
  it('lowers the oubliette\'s stakes, talk, facts, witnesses, aims and clock from the script alone', async () => {
    const o = await StockOpenings.load(NodeBundleSource.shared, 'oubliette'), source = DeclaredLines.text(o.source);
    expect(source).toContain('Situation mill_held "The mill at the ford" at pit {');
    // Morrow resolved four ways (OR-8733): talked round, outwitted, paid or fought.
    expect(source).toContain('Core captain "Captain Morrow in the mill yard, talked round, outwitted, paid or fought" of '
      + 'captain resolved when (not holds(captain, yard)).');
    // Its incidents interlock (OR-8734): the grate forced before the cellar, the means found past the rats before
    // Wenna, the order said where the incidents are (OR-9506), never again in the acts' conditions.
    expect(source).toContain('Thing pitgrate "the pit grate" nowhere {');
    expect(source).toContain('Incident grate "the grate bolted over the toll-pit, with Kell\'s key in it" of kell resolved '
      + 'when (state(pitgrate, raised)).');
    expect(source).toContain('Incident means "Aled\'s iron bar on the wheel-shaft, past the rats" of party after rats '
      + 'resolved when (recovered(bar)).');
    expect(source).toMatch(/Incident miller .* resolved when \(freedBy\(miller, party\)\)/);
    expect(source).not.toMatch(/Relation (grateForced|barTaken|freed|unbolted)\(/);
    expect(source).toMatch(/Incident wenna_will "[^"]*" of wenna after means resolved when/);
    expect(/Action take_the_iron_bar[^]*?Requires ([^\n]*)/.exec(source)?.[1]).not.toMatch(/rats|clear/);
    expect(/Action lever_up_the_race_grating[^]*?Requires ([^\n]*)/.exec(source)?.[1]).not.toMatch(/barTaken/);
    expect(source).toMatch(/Topic wenna_silver with wenna "Ask Wenna about the toll-silver" when .* once \{/);
    expect(source).toContain('Entity charter: fact "The mill at the ford keeps the ford toll by an old charter.');
    // And its witnesses, its aims (## Aims) and its clock (the
    // EVENTs at noon): none of them Kyr beside the script either; nor is anything else (OR-8097): the opening is its
    // script alone, the company it is bound to its front matter's (company: You), noon twelve o'clock in
    // the glossary's words, the reason known from the start a front-matter form (known:), whoever joins let go from
    // where they stood by the act that joins them, and the pit's bed made by the day going on.
    expect(source).toContain('Assert witnessed(kell, threat).');
    expect(source).toContain('toldBy(party, wenna, hanged)');
    expect(readFileSync('data/openings/oubliette/opening.scene', 'utf8')).not.toMatch(/^flags:/m);
    expect(source).toContain('Objective o_pit when (state(pitgrate, raised)) and (not been(party, cellar)) toward cellar ');
    expect(source).toMatch(new RegExp(String.raw`Rule noon_hangs when \(day\(clock\) > 1 or hour\(clock\) >= 12\) .* `
      + String.raw`\{ Slay miller\. Retract at\(miller, cellar\)\. Retract at\(miller, yard\)\.`));
    expect(o.manifest.source).toBe('opening.scene');
    expect(existsSync('data/openings/oubliette/opening.kyr')).toBe(false);
    expect(source).toContain('Entity party: group "You".');
    expect(source).toMatch(new RegExp(String.raw`Action lever_up_the_race_grating[^]*?On success `
      + String.raw`\{ Assert travelsWith\(wenna, actor\)\. Retract at\(wenna, pit\)\. \}`));
    expect(source).toMatch(new RegExp(String.raw`Rule \w+ when \(state\(pitgrate, raised\)\) and \(not restful\(pit\)\) `
      + String.raw`\{ Assert restful\(pit\)\. \}`));
    expect(source).not.toMatch(/hangsAt|noon\(\)|Goal /);
    // What the climb's row says it costs is what its failure does (OR-9770: it had said a fall was a bruise, and dealt
    // none): the hour, the bar loosened; and no choice's words read as a page waited on (`him_done`, OR-9162).
    const climb = /Action climb_to_the_grate[^]*?\n {2}\}/.exec(source)?.[0] ?? '';
    expect(climb).toContain('Description "Wet stone up to the grate. A fall costs the hour.".');
    expect(source).not.toMatch(/Relation \w+_done\(/);
  });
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
  // A breed before its kind (OR-8129): `two midden rats` lowers to the kind and its variant, as Variant midden is
  // written in Kyr; a calling after an ancestry, and a kind alone, as before.
  it('reads a breed before its kind in a cast entry', async () => {
    const path = 'data/openings/oubliette/opening.scene', bred = readFileSync(path, 'utf8');
    const text = bred.replace('two midden rats of the first level', 'two rats of the first level');
    expect(text).not.toBe(bred);
    expect(bred.match(/rats the size of dogs/gi)).toHaveLength(2);
    const [plain, breed] = await Promise.all([text, bred].map(async t =>
      DeclaredLines.text((await SceneModules.lower([path], [t], NodeBundleSource.shared))[0]!)));
    expect(breed).toMatch(/Person rats "the race rats" nowhere \{[^}]*Numbers 2\.\s+Species rat\.\s+Variant midden\./);
    expect(plain).toMatch(/Person rats "the race rats" nowhere \{[^}]*Numbers 2\.\s+Species rat\.\s+Level 1\./);
    expect(plain).toMatch(/Ancestry human\.\s+Calling warrior\.\s+Level 4\.\s+Carries chainmail\./);
  });
  it('is linted as the world fills it: its company, rooms and binds given, its gear\'s slots and reason filled', () => {
    expect(SceneLint.compiled(['data/openings/oubliette/opening.scene']).filter(f => f.level === 'error')).toEqual([]);
  });
});

describe('the ford gate in the mill opening', () => {
  it('plans the ford from each end while Morrow holds the yard and when he leaves', async () => {
    const lowered = DeclaredLines.text((await StockOpenings.load(NodeBundleSource.shared, 'oubliette')).source);
    const ways = lowered.split('\n').filter(l => l.includes('Passage ') && l.includes('yard'));
    const t = await Tiny.start(`
      Place road "the ford road" is room at 0, 0 outdoors.
      Place yard "the mill yard" is room at 1, 0 outdoors.
      Place cellar "the cellar" is room at 2, 0 indoors.
      Company party "You" of 1 at road.
      Entity captain: group "Captain Morrow".
      Entity ban: fact "the ban".
      Relation holds(group, place).
      Initially Assert holds(captain, yard).
      Action banish(actor: group) "Take the ban" { Requires not knows(captain, ban).
        On success { Assert knows(captain, ban). } }
      Action free(actor: group) "Free the mill" { Requires holds(captain, yard).
        On success { Retract holds(captain, yard). } }
      ${ways.join('\n').replaceAll('{town}', 'town')}
      Goal false.`, { horizon: ['inhabitants'] });
    await t.play('>t__yard', '>t__cellar');
    const route = (from: string, to: string) => KnownWays.places(t.campaign, from, to, { able: true });
    const cellar = 't__cellar', yard = 't__yard', road = 't__road';
    expect(route(cellar, road)).toEqual([]);
    expect(route(road, cellar)).toEqual([road, yard, cellar]);
    await t.perform('t__banish(party)');
    expect(route(road, cellar)).toEqual([]);
    await t.perform('t__free(party)');
    expect(route(cellar, road)).toEqual([cellar, yard, road]);
    expect(route(road, cellar)).toEqual([road, yard, cellar]);
  });
});
