import { describe, expect, it } from 'bun:test';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { ModuleParser, ModuleSource, type Parts } from 'kyr-lang';
import picayunes from '../../data/generation/wild/picayunes.json';
import { NodeBundleSource } from '../../src/campaign/node-bundle-source';
import { StagedSituations } from '../../src/campaign/staged-situations';
import { KyrLint } from '../../src/cli/kyr-lint';
import { ElementDeclarations } from '../../src/world/element-declarations';
import { ElementLowering } from '../../src/world/element-lowering';
import { ElementTemplate } from '../../src/world/element-template';
import { RegionElements } from '../../src/world/region-elements';

// The land's chains read as data (OR-10460): what their author writes wrong, a hole, a role or a spawn, is refused at
// its own file and line before any world is drawn; and what it writes right is, filled, what its own Kyr parses to.
class Chain {
  // A chain as small as one can be: a lake, a hut by it, somebody in it and a story of theirs.
  static readonly text = `# tiny: a chain
// {nobody} reads this.

--- lake
>> stands lake 100 water
>> spawns hut 70
--- hut
  // A comment, which keeps its line.
  Place {e} "the hut on the {water}" is room within {within} outdoors.
  Observe {e}_scene at {e} as fixture when true "A hut.".
>> spawns fisher 80
>> sign camp
--- fisher
  Person {e} "{name}" at {hut} { Role "a fisher". Ancestry {folk}. Background laborer. Peaceable. Pronouns {he}. Manner stoic. }
>> storied 75
--- fisher_story lamp
  Stage {e}_lamp "the lamp" of lent-lamp at {hut} {
    keeper bound to {e}.
    water bound to {hut}.
  }
`;
  // What reading it says with one thing written otherwise, or nothing.
  static said(from: string | RegExp, to: string): string {
    const text = this.text.replace(from, to);
    expect(text).not.toBe(this.text);
    return this.read(text);
  }
  static read(text: string): string {
    try { RegionElements.read(text); return 'read'; } catch (error) { return (error as Error).message; }
  }
  // The same, where the land gives a number too.
  static numbered(from: string, to: string): string {
    try {
      ElementTemplate.read(this.text.replace(from, to), { file: RegionElements.file, grounds: ['lake'], stages: {},
        holes: { within: 'id', far: 'number' }, person: { name: 'text', folk: 'word', he: 'word' }, near: {} });
      return 'read';
    } catch (error) { return (error as Error).message; }
  }
  static at(line: number, words: string): string { return `data/generation/wild/chains.kyrt:${line}: ${words}`; }
}

describe('a chain of elements read as data', () => {
  it('has kinds, odds, signs and stories, and what each declares', () => {
    const t = RegionElements.read(Chain.text), [hut] = t.of('hut'), [story] = t.stories('fisher');
    expect(hut).toMatchObject({ is: 'place', sign: 'camp', spawns: [{ kind: 'fisher', odds: 80 }] });
    expect(hut!.declares[0]!.says).toEqual({ is: 'place', id: '{e}', name: 'the hut on the {water}', within: '{within}' });
    expect(t.of('fisher')[0]).toMatchObject({ is: 'person', storied: 75 });
    expect(story!.declares[0]!.says).toEqual({ is: 'staging', id: '{e}_lamp', title: 'the lamp', situation: 'lent-lamp',
      at: '{hut}', roles: { keeper: '{e}', water: '{hut}' } });
  });
  it('refuses a hole of no such name, or where its type cannot go', () => {
    const holes = '{e}, {lake}, {hut}, {water}, {within}, {name}, {folk}, {he}, '
      + '{innkeeper}, {merchant}, {priest}, {town}, '
      + '{homemiller}, {homemill}, {homepinder}, {homeporter}';
    expect(Chain.said('the {water}', 'the {watr}')).toBe(Chain.at(9, `{watr} is no hole of a hut: it has ${holes}`));
    expect(Chain.said('within {within}', 'within {water}')).toBe(Chain.at(9, '{water} is words, which go in a string'));
    expect(Chain.said('the {water}', 'the {e}')).toBe(Chain.at(9, '{e} is an id, which nobody is told: a string has words'));
    expect(Chain.numbered('{e}_scene', '{e}_{far}')).toBe(Chain.at(10, '{far} is a number, which is no part of a name'));
    expect(Chain.said('{within}', '{!within}')).toContain(Chain.at(9, '{!within} puts Kyr in as it is'));
    expect(Chain.said('"A hut."', '"A hut of {name}."')).toBe(Chain.at(10, '{name} is a person\'s, and a hut is none'));
    expect(Chain.said('water bound to {hut}', 'water bound to {lake}'))
      .toBe(Chain.at(19, '{lake} names nothing: not every lake declares itself, a place or a person'));
  });
  it('refuses a story\'s role that is not its situation\'s, is unbound, or is bound to another kind of thing', () => {
    expect(Chain.said('water bound', 'warden bound'))
      .toBe(Chain.at(19, 'Stage {e}_lamp binds warden, which lent-lamp has no role for'));
    expect(Chain.said('water bound to {hut}', 'water bound to {e}'))
      .toBe(Chain.at(19, 'Stage {e}_lamp binds water to {e}, a group, where water is a place'));
    expect(Chain.said('    keeper bound to {e}.\n', ''))
      .toBe(Chain.at(17, 'Stage {e}_lamp leaves lent-lamp\'s role keeper unbound: say keeper bound to …'));
    expect(Chain.said('of lent-lamp', 'of lent-lump')).toContain(Chain.at(17, 'Stage {e}_lamp stages lent-lump, which no'));
    expect(Chain.said(/ {2}Stage[\s\S]*/, '')).toBe(Chain.at(16, 'a fisher\'s story is one Stage'));
  });
  it('has beside a story\'s staging what is heard of it in the nearest town, and none of that where no town is near', () => {
    const word = `  Entity {e}_told: fact "{name} fishes the {water}, they say in {town}.".
  Initially Assert leadsTo({e}_told, {hut}).
  Initially Assert bringsUp({priest}, {e}_told).
  Rule {e}_said when bringingUp(?who, {e}_told) says "'{name} fishes there,' says {?who}." teaches {e}_told { Assert toldBy(party, ?who, {e}_told). Retract bringingUp(?who, {e}_told). }
  Rule {e}_again when remindingOf(?who, {e}_told) says "'{name} is there yet,' says {?who}." { Retract remindingOf(?who, {e}_told). }
  Objective {e}_go when knows(party, {e}_told) and not been(party, {hut}) toward {hut} "Go out to {name}.".
`, story = Chain.text.replace('water bound to {hut}.', 'water bound to {hut}.\n    near bound to {priest}.') + word;
    const { declares } = RegionElements.read(story).stories('fisher')[0]!;
    expect(declares.map(d => d.says.is)).toEqual(['staging', 'fact', 'lead', 'teller', 'word', 'reminder', 'aim']);
    const own = { e: 'f', hut: 'h', water: 'the Mere', name: 'Abel' },
      near = { innkeeper: 's2_innkeeper', merchant: 's2_merchant', priest: 's2_priest', town: 'Riverkeep' };
    const said = (values: Record<string, string>) => ElementDeclarations
      .heard([], declares, values, { near: RegionElements.near })
      .flatMap(d => ElementLowering.line('fisher', d, values)).map(l => ModuleSource.read(l).kyr).join('\n');
    expect(said({ ...own, ...near })).toContain('bringsUp(s2_priest, f_told)');
    expect(said({ ...own, ...near })).toContain('near bound to s2_priest.');
    expect(said(own)).not.toMatch(/near|told|said|again/);
    expect(said(own)).toContain('keeper bound to f.');
    // Who may not be there is given no role a situation has to have; nor is an id ever said, but by Kyr's own name.
    expect(Chain.read(story.replace('keeper bound to {e}', 'keeper bound to {priest}')))
      .toContain(Chain.at(18, 'Stage {e}_lamp gives keeper to somebody of the town'));
    expect(Chain.read(story.replace('says {?who}', 'says {priest}'))).toContain('{priest} is an id, which nobody is told');
    expect(Chain.read(story.replace('leadsTo', 'calm'))).toContain('no element declares this');
  });
  it('refuses a spawn of no kind, without end, or of no odds, and a word it does not know', () => {
    expect(Chain.said('spawns fisher 80', 'spawns fishr 80')).toBe(Chain.at(11, 'fishr is no kind of element here'));
    expect(Chain.said('spawns fisher 80', 'spawns fisher 180')).toBe(Chain.at(11, '180 is no odds: a whole number to 100'));
    expect(Chain.said('spawns fisher 80', 'spawns fisher')).toBe(Chain.at(11, 'nothing is no odds: a whole number to 100'));
    expect(Chain.said('spawns fisher 80', 'spawns hut 80')).toBe(Chain.at(11, 'a hut would grow from a hut, without end'));
    expect(Chain.said('>> spawns fisher 80\n', '')).toBe(Chain.at(12, 'nothing grows a fisher, and it stands nowhere itself'));
    expect(Chain.said('>> storied 75', '>> storyed 75'))
      .toBe(Chain.at(15, 'storyed is nothing an element says: stands, home, spawns, storied, sign, afar or glimpsed'));
    expect(Chain.said('--- fisher_story lamp', '--- fishr_story lamp')).toBe(Chain.at(16, 'nothing grows a fishr, and it stands nowhere itself'));
  });
  it('takes a chain\'s root, its ground and what the ground\'s name is called from the file, and refuses each at its line', () => {
    // Another chain beside the first, on another ground, its name another hole: no word of either is the engine's.
    const camp = `--- fold
  Place {e} "a fold on {moor}" is room within {within} outdoors.
>> stands heath 40 moor
`;
    const both = RegionElements.read(Chain.text + camp);
    expect(both.roots().map(r => [r.kind, r.stands.on, r.stands.odds, r.stands.named]))
      .toEqual([['lake', 'lake', 100, 'water'], ['fold', 'heath', 40, 'moor']]);
    // What grows both ways has the holes of neither alone.
    expect(Chain.read(Chain.text.replace('"a fisher"', '"a fisher of the {water}"'))).toBe('read');
    expect(Chain.read(`${Chain.text.replace(/>> storied[\s\S]*/, '').replace('at {hut} {', 'at {e} {').replace('"a fisher"',
      '"a fisher of the {water}"')}${camp}>> spawns fisher 50\n`)).toStartWith(Chain.at(14, '{water} is no hole of a fisher: it has {e}, {fisher}'));
    expect(Chain.said('stands lake', 'stands moat'))
      .toBe(Chain.at(5, 'moat is no ground an element stands on: lake, river, wood, fen, heath, fell'));
    expect(Chain.said('lake 100 water', 'lake water')).toBe(Chain.at(5, 'water is no odds: a whole number to 100'));
    expect(Chain.said('lake 100 water', 'lake 100')).toContain(Chain.at(5, 'the lake\'s name is called nothing: say a hole'));
    expect(Chain.said('lake 100 water', 'lake 100 name')).toContain(Chain.at(5, 'the lake\'s name is called name: say'));
    expect(Chain.said('lake 100 water', 'lake 100 hut')).toBe(Chain.at(5, '{hut} is the id of a hut already: call the name another hole'));
    expect(Chain.said('>> stands lake 100 water\n', '')).toBe(Chain.at(4, 'nothing grows a lake, and it stands nowhere itself'));
    expect(Chain.said('--- lake\n', '--- lake deep\n>> spawns hut 5\n--- lake shoal\n'))
      .toBe(Chain.at(6, 'a lake stands on the land, and is of one kind: let it grow what differs'));
    expect(Chain.said('\n--- lake', '>> sign camp\n--- lake')).toBe(Chain.at(3, 'this is before the first group ("--- <kind>")'));
  });
  it('stages only what the library has, its roles as their own manifests say them', async () => {
    expect(Object.keys(picayunes.stages).length).toBeGreaterThan(2);
    for (const [id, stage] of Object.entries(picayunes.stages)) {
      const { manifest } = (await StagedSituations.manifest(id, NodeBundleSource.shared))!;
      const { imports, types, at, drawn, optional } = StagedSituations.roles(manifest);
      expect([id, at, types, drawn, optional]).toEqual([id, stage.at, { party: 'group', ...stage.roles }, [],
        stage.optional]);
      expect([id, [...imports].sort()]).toEqual([id, Object.keys(types).sort()]);
    }
  });
  it('refuses what is no Kyr where it stops, in its author\'s words, and more than an element declares', () => {
    const stopped = Chain.said('is room within', 'room within');
    expect(stopped).toStartWith('data/generation/wild/chains.kyrt:9:38: ');
    expect(stopped).toContain('Place {e} "the hut on the {water}" room within {within} outdoors');
    expect(Chain.said('is room within', 'is cave within')).toContain(Chain.at(9, 'more is said of this place than'));
    expect(Chain.said('Observe {e}_scene', 'Observe hut_scene'))
      .toBe(Chain.at(10, 'every hut would declare hut_scene: its name holds {e}'));
    expect(Chain.said('Peaceable.', 'Peaceable. Level 3.')).toContain(Chain.at(14, 'more is said of this person than an element\'s has'));
    expect(Chain.said('  Observe {e}_scene', '  Relation {e}_met(group).\n  Observe {e}_scene'))
      .toContain(Chain.at(10, 'no element declares this'));
  });
});

describe('the land\'s own chains', () => {
  it('are refused at the line of a mistake in any of them, as the file has it', async () => {
    // Every chain of the file, however many: what its root stands on, its last spawn, and its story's first role.
    const file = RegionElements.file, text = await Bun.file(file).text(), lines = text.split('\n');
    const wrong = (n: number, from: string | RegExp, to: string): string =>
      Chain.read(lines.map((l, i) => i === n ? l.replace(from, to) : l).join('\n'));
    let roots = 0, spawns = 0, roles = 0;
    lines.forEach((l, n) => {
      const at = `${file}:${n + 1}: `;
      if (l.startsWith('>> stands')) { roots++; expect(wrong(n, /stands \w+/, 'stands moat')).toStartWith(`${at}moat is no ground`); }
      if (l.startsWith('>> spawns')) { spawns++; expect(wrong(n, /spawns \w+/, 'spawns nobody')).toStartWith(`${at}nobody is no kind`); }
      if (/^\s*keeper bound to/.test(l)) { roles++; expect(wrong(n, 'keeper', 'warden')).toStartWith(`${at}Stage {e}_`); }
    });
    expect([roots, spawns > roots, roles >= roots]).toEqual([RegionElements.template.roots().length, true, true]);
    const miller = lines.findIndex(l => l.includes('a miller sweeping'));
    expect(wrong(miller, '{mill}', '{lakeside}')).toStartWith(`${file}:${miller + 1}: {lakeside} is no hole of a miller`);
  });
  it('give what is heard and told back to nobody who may have gone along with the company (OR-10642)', async () => {
    const lines = (await Bun.file(RegionElements.file).text()).split('\n');
    const pinder = lines.findIndex(l => l.startsWith('--- pinder_story')), n = lines.findIndex((l, i) => i > pinder
      && l.includes('near bound to {merchant}'));
    expect(Chain.read(lines.map((l, i) => i === n ? l.replace('{merchant}', '{traveller}') : l).join('\n')))
      .toStartWith(`${RegionElements.file}:${n + 1}: {traveller} is no hole of a pinder`);
  });
  it('are linted by their file, what is wrong said at its own line (OR-8707)', async () => {
    expect(await KyrLint.run([RegionElements.file])).toEqual({ [RegionElements.file]: [] });
    const text = await Bun.file(RegionElements.file).text(), line = text.split('\n').indexOf('>> spawns miller 80') + 1;
    const copy = `${mkdtempSync(join(tmpdir(), 'chains-'))}/mine.kyrt`;
    await Bun.write(copy, text.replace('spawns miller 80', 'spawns millar 80'));
    const [wrong, ...more] = (await KyrLint.run([copy]))[copy]!;
    expect([wrong, more]).toEqual([{ level: 'error', check: 'template', where: copy,
      message: `${copy}:${line}: millar is no kind of element here` }, []]);
  });
  it('makes of each declaration, filled, what its own Kyr parses to', () => {
    const t = RegionElements.template, kinds = t.kinds();
    const ids = Object.fromEntries(kinds.map(k => [k, `lk7_${k}`]));
    const all = kinds.flatMap(k => [...t.of(k), ...t.stories(k)].flatMap(o => o.declares.map(d => ({ k, d }))));
    expect(all.length).toBeGreaterThan(12);
    for (const { k, d } of all) {
      const values = { ...ids, e: ids[k]!, ...Object.fromEntries(t.roots().map(r => [r.stands.named, 'the "Long" Mere'])), x: 12, y: 0, within: 'z3', name: 'Wat Scully',
        folk: 'elf', he: 'she', innkeeper: 's2_innkeeper', merchant: 's2_merchant', priest: 's2_priest', town: 'Riverkeep',
        homemiller: 'home_miller', homemill: 'home_mill', homepinder: 'home_pinder', homeporter: 'home_porter' };
      const [line] = ElementLowering.line(k, d, values), made = ModuleSource.read(line!);
      const match = ModuleParser.grammar.match(`Module t "t" {\n${made.kyr}\n}`);
      expect([made.kyr, match.succeeded()]).toEqual([made.kyr, true]);
      const [field] = (ModuleParser.semantics(match).parts() as Parts).fields;
      const parsed = { ...field!.value as object } as Record<string, unknown>;
      // Where a staging was written, which a template's is not in the country's file.
      if (field!.field === 'stage') { delete parsed.span; delete parsed.written; }
      expect('field' in made && made.field).toEqual({ field: field!.field, value: parsed } as never);
    }
  });
});
