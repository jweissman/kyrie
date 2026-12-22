import { describe, expect, it } from 'bun:test';
import { ModuleParser, ModuleSource, type Parts } from 'kyr-lang';
import { ElementLowering } from '../../src/world/element-lowering';
import { RegionElements } from '../../src/world/region-elements';

// The lakes' chain read as data (OR-10460): what its author writes wrong, a hole, a role or a spawn, is refused at its
// own file and line before any world is drawn; and what it writes right is, filled, what its own Kyr parses to.
class Chain {
  // A chain as small as one can be: a lake, a hut by it, somebody in it and a story of theirs.
  static readonly text = `# tiny: a chain
// Not the chain's: {nobody} reads this.
--- zone
  Place {z} {!name} is wilderness within region at {x}, {y}.
--- lake
>> spawns hut 70
--- hut
  // A comment, which keeps its line.
  Place {e} "the hut on the {water}" is room within {within} at {x}, {y} outdoors.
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
    try { RegionElements.read(text); return 'read'; } catch (error) { return (error as Error).message; }
  }
  static at(line: number, words: string): string { return `data/generation/wild/zones.kyrt:${line}: ${words}`; }
}

describe('a chain of elements read as data', () => {
  it('has kinds, odds, signs and stories, and what each declares', () => {
    const t = RegionElements.read(Chain.text), [hut] = t.of('hut'), [story] = t.stories('fisher');
    expect(hut).toMatchObject({ is: 'place', sign: 'camp', spawns: [{ kind: 'fisher', odds: 80 }] });
    expect(hut!.declares[0]!.says).toEqual({ is: 'place', id: '{e}', name: 'the hut on the {water}', within: '{within}',
      at: [{ hole: 'x' }, { hole: 'y' }] });
    expect(t.of('fisher')[0]).toMatchObject({ is: 'person', storied: 75 });
    expect(story!.declares[0]!.says).toEqual({ is: 'staging', id: '{e}_lamp', title: 'the lamp', situation: 'lent-lamp',
      at: '{hut}', roles: { keeper: '{e}', water: '{hut}' } });
  });
  it('refuses a hole of no such name, or where its type cannot go', () => {
    const holes = '{e}, {lake}, {hut}, {water}, {x}, {y}, {within}, {name}, {folk}, {he}';
    expect(Chain.said('the {water}', 'the {watr}')).toBe(Chain.at(9, `{watr} is no hole of a hut: it has ${holes}`));
    expect(Chain.said('within {within}', 'within {water}')).toBe(Chain.at(9, '{water} is words, which go in a string'));
    expect(Chain.said('the {water}', 'the {e}')).toBe(Chain.at(9, '{e} is an id, which nobody is told: a string has words'));
    expect(Chain.said('{e}_scene', '{e}_{x}')).toBe(Chain.at(10, '{x} is a number, which is no part of a name'));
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
  it('refuses a spawn of no kind, without end, or of no odds, and a word it does not know', () => {
    expect(Chain.said('spawns fisher 80', 'spawns fishr 80')).toBe(Chain.at(11, 'fishr is no kind of element here'));
    expect(Chain.said('spawns fisher 80', 'spawns fisher 180')).toBe(Chain.at(11, '180 is no odds: a whole number to 100'));
    expect(Chain.said('spawns fisher 80', 'spawns fisher')).toBe(Chain.at(11, 'nothing is no odds: a whole number to 100'));
    expect(Chain.said('spawns fisher 80', 'spawns hut 80')).toBe(Chain.at(11, 'a hut would grow from a hut, without end'));
    expect(Chain.said('>> spawns fisher 80\n', '')).toBe(Chain.at(12, 'nothing grows a fisher, from the lake on'));
    expect(Chain.said('>> storied 75', '>> storyed 75'))
      .toBe(Chain.at(15, 'storyed is nothing an element says: spawns, storied, sign or afar'));
    expect(Chain.said('--- fisher_story lamp', '--- fishr_story lamp')).toBe(Chain.at(16, 'nothing grows a fishr, from the lake on'));
  });
  it('refuses what is no Kyr where it stops, in its author\'s words, and more than an element declares', () => {
    const stopped = Chain.said('is room within', 'room within');
    expect(stopped).toStartWith('data/generation/wild/zones.kyrt:9:38: ');
    expect(stopped).toContain('Place {e} "the hut on the {water}" room within {within} at {x}, {y}');
    expect(Chain.said('is room within', 'is cave within')).toContain(Chain.at(9, 'more is said of this place than'));
    expect(Chain.said('Observe {e}_scene', 'Observe hut_scene'))
      .toBe(Chain.at(10, 'every hut would declare hut_scene: its name holds {e}'));
    expect(Chain.said('Peaceable.', 'Peaceable. Level 3.')).toContain(Chain.at(14, 'more is said of this person than an element\'s has'));
    expect(Chain.said('  Observe {e}_scene', '  Relation {e}_met(group).\n  Observe {e}_scene'))
      .toContain(Chain.at(10, 'no element declares this'));
  });
});

describe('the lakes\' own chain', () => {
  it('makes of each declaration, filled, what its own Kyr parses to', () => {
    const t = RegionElements.template, kinds = ['lake', 'lakeside', 'hut', 'reeds', 'fisherman'];
    const ids = Object.fromEntries(kinds.map(k => [k, `lk7_${k}`]));
    const all = kinds.flatMap(k => [...t.of(k), ...t.stories(k)].flatMap(o => o.declares.map(d => ({ k, d }))));
    expect(all.length).toBeGreaterThan(12);
    for (const { k, d } of all) {
      const values = { ...ids, e: ids[k]!, water: 'the "Long" Mere', x: 12, y: 0, within: 'z3', name: 'Wat Scully',
        folk: 'elf', he: 'she' };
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
