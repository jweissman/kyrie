import { describe, expect, it } from 'bun:test';
import { DeclaredLines, MercyPhrases, ModuleParser, PersonaBinding, SceneLowering, SceneNames, SymbolTable,
  VocabularyContext, type Vocabulary } from 'kyr-lang';
import { KyrDeclarations as K } from '../../scripts/scene-raise/kyr-declarations';
import { RaisedActs } from '../../scripts/scene-raise/raised-acts';
import { RaisedPages } from '../../scripts/scene-raise/raised-pages';
import { SceneRaise } from '../../scripts/scene-raise';

// Shapes of Kyr the raise to scene scripts (scripts/scene-raise.ts, OR-7825) had written so that its own lowering
// refused them, or that the script's binder could not bind. Each is a fragment raised by RaisedPages and lowered again
// by SceneLowering, with no world and no phrases but the one a Give needs.
const phrases = MercyPhrases.library('Phrase given(who: group, what: entity) reads "+1 {what}" { Give what to who. }',
  'test.mercy');
const names = SceneNames.of([]);
// A setting that knows one kind of thing and one ability, and nothing else.
function setting(known: { kind?: string; ability?: string }): Vocabulary {
  const none = () => { throw new Error('no kinds of a module here'); };
  return { id: 'test', fork() { return this; }, fingerprint: () => '', item: none, species: none, people: none,
    calling: none,
    install: () => undefined,
    signature: () => undefined, kind: (id: string) => id === known.kind ? { name: id } : undefined,
    ability: (id: string) => id === known.ability ? { name: id } : undefined };
}
function raised(kyr: string): string {
  const page = RaisedPages.raise(K.split(`Module m "M" {\n${kyr}\n}`).declarations[0]!, names);
  if (!page) { throw new Error(`not raised: ${kyr}`); }
  return [page.header, ...page.lines].join('\n');
}
function lowered(scene: string): string {
  return DeclaredLines.text(SceneLowering.texts([{ file: 'm.scene',
    text: `---\nid: m\ntitle: M\ncast: aubrey\n---\n${scene}\n` }], phrases)[0]!.kyr);
}
describe('the raise writes what its lowering reads', () => {
  it('a thing or a person whose name holds a comma, quoted (OR-7827, OR-7833)', () => {
    const thing = raised('  Thing cerise "Cerise, the Mother" at hub { State calm "She sleeps.". }');
    expect(thing.split('\n')[0]).toBe('THING cerise: "Cerise, the Mother", at hub');
    expect(lowered(thing)).toContain('Thing cerise "Cerise, the Mother" at hub {');
    const person = raised('  Person dream_abbess "the Abbess, dreaming" at eye_tower { Role "an abbess". }');
    expect(person.split('\n')[0]).toBe('PERSON dream_abbess: "the Abbess, dreaming", at eye_tower');
    expect(lowered(person)).toContain('Person dream_abbess "the Abbess, dreaming" at eye_tower {');
  });
  it('a name is words, never a guard: a thing "with cold air under it" names no one it is with (OR-7833)', () => {
    const thing = raised('  Thing bunk_leaf "a door with cold air under it" on bunk_door { State shut blocking "Shut.". }');
    expect(lowered(thing)).toContain('Thing bunk_leaf "a door with cold air under it" on bunk_door {');
  });
  it('a speaker cued by the first part of their name that is no title: Mr. Ambrose Quarle is AMBROSE', () => {
    const cast = SceneNames.of([{ file: 'k', front: {}, pages: [], lead: [{ kind: 'fence', line: 0, lines: 0,
      text: 'Person quarle "Mr. Ambrose Quarle" at ice { Role "a philosopher". }' }] }]);
    const page = RaisedPages.raise(K.split('Module m "M" {\n  Person quarle "Mr. Ambrose Quarle" at ice {\n'
      + '    Greets "\'Observe!\' says Mr. Quarle.". }\n}').declarations[0]!, cast)!;
    expect(page.lines.some(l => l.startsWith('MR.'))).toBe(false);
  });
  it('a speaker whose name holds a comma cued by its first part: "Tavi, the Ferryman\'s factor" is TAVI', () => {
    const kyr = '  Person lc_factor "Tavi, the Ferryman\'s factor" nowhere {\n'
      + '    Greets "\'I buy food,\' says Tavi. \'I am not the one who eats it.\'". }';
    const cast = SceneNames.of([{ file: 'k', front: {}, pages: [], lead: [{ kind: 'fence', line: 0, lines: 0, text: kyr }] }]);
    const page = RaisedPages.raise(K.split(`Module m "M" {\n${kyr}\n}`).declarations[0]!, cast)!;
    const scene = [page.header, ...page.lines].join('\n');
    expect(scene).toContain('TAVI. I buy food.');
    expect(lowered(scene)).toContain('Person lc_factor "Tavi, the Ferryman\'s factor" nowhere {');
  });
  it('finds a speaker by a part of a punctuated cast alias', () => {
    const scene = `---\nid: m\ntitle: M\ncast: tolley (Mr. Edwin Tolley)\n---\n`
      + `SCENE study with tolley\nEDWIN. The line is mine.\n`;
    const names = SceneNames.of([{ file: 'm.scene', front: { cast: 'tolley (Mr. Edwin Tolley)' }, pages: [],
      lead: [] }]);
    expect(names.speaker('EDWIN')?.id).toBe('tolley');
    expect(() => SceneLowering.texts([{ file: 'm.scene', text: scene }], phrases)).not.toThrow();
  });
  it('does not bind a descriptive speaker to another cast member with the same part', () => {
    const kyr = '  Person clerks "the Clerks of the Bronze Citadel" at gate {\n'
      + '    Role "the administration".\n'
      + '    Greets "\'Name?\' says the first. \'You are not on the list,\' says the second.". }\n'
      + '  Person canto "the Second Canto" at fields { Role "a book". }';
    const cast = SceneNames.of([{ file: 'k', front: {}, pages: [], lead: [{ kind: 'fence', line: 0, lines: 0,
      text: kyr }] }]);
    const page = RaisedPages.raise(K.split(`Module m "M" {\n${kyr}\n}`).declarations[0]!, cast)!;
    expect(page.lines).toContain("CLERKS (says the first). Name?");
    expect(page.lines).toContain("CLERKS (says the second). You are not on the list.");
    expect(page.lines.join('\n')).not.toContain('THE SECOND.');
  });
  it('a saying tagged by a name the world fills in ({steward}) is kept narration, not cued', () => {
    const cast = SceneNames.of([{ file: 'k', front: {}, pages: [], lead: [{ kind: 'fence', line: 0, lines: 0,
      text: 'Person steward "the steward of the Owls" at yard { Role "a steward". }' }] }]);
    const page = RaisedPages.raise(K.split('Module m "M" {\n  Topic jory with steward "Speak to {steward}" when true '
      + '{ Says "\'A face at night,\' says {steward}, and his hand is on the key-ring.". }\n}').declarations[0]!, cast)!;
    const scene = page.lines.join('\n');
    expect(scene).not.toContain('{STEWARD}');
    expect(scene).toContain("*'A face at night,' says {steward}, and his hand is on the key-ring.*");
  });
  it('pays one person with one continuous phrase, not a debit and a second credit', () => {
    expect(RaisedActs.raise('Decrease quantity(actor, gold) by 6. Increase quantity(jonah, gold) by 6.',
      'actor', ['quantity(actor, gold) >= 6']).acts).toEqual(['(pay jonah 6 gold)']);
  });
  it('a topic put once only keeps it as its guard, and lowers to it (OR-7828)', () => {
    const scene = raised('  Topic rags with aubrey "Ask about the rags" when knows(party, f_rags) and not out(party) '
      + 'once only { Says "No.". }');
    expect(scene).toContain('[once only]');
    expect(lowered(scene)).toMatch(/Topic rags with aubrey "Ask about the rags" when .* once only \{/);
  });
  it('a person whose words hold a star is kept Kyr: the star would end a narration', () => {
    expect(RaisedPages.raise(K.split('Module m "M" {\n  Person chalk_boy "the chalk boy" at slip {\n'
      + '    Greets "The boy holds up the chalk. \'I do the *Total Losses*,\' he says.". }\n}').declarations[0]!, names))
      .toBeUndefined();
  });
  it('a declaration with a template\'s slot outside its words is kept Kyr (an opening\'s {held_lying})', () => {
    expect(RaisedPages.raise(K.split('Module m "M" {\n  Rule gear_back when not {held_lying} and not back(party) '
      + '{ Assert back(party). }\n}').declarations[0]!, names)).toBeUndefined();
  });
  it('a person\'s warning and plea raised as their sections', () => {
    const scene = raised('  Person badger "a badger" at drift {\n    Role "a badger". Warns "It stamps.". '
      + 'Pleads "It backs away.". }');
    expect(scene).toContain('WARNS:\n*It stamps.*\nPLEADS:\n*It backs away.*');
    expect(lowered(scene)).toContain('Warns "It stamps.".');
  });
  // The lowering had been said to swap a person's Comes and Pleads, noise in a raised adventure's diff (OR-8057).
  it('a person\'s sections raised and lowered in the order they were written, whichever it is', () => {
    const words = { Warns: 'It shows its teeth.', Comes: 'It comes at you.', Pleads: 'It lies down.' };
    type Section = keyof typeof words;
    const orders: Section[][] = [['Warns', 'Comes', 'Pleads'], ['Warns', 'Pleads', 'Comes'],
      ['Comes', 'Pleads', 'Warns'], ['Pleads', 'Comes', 'Warns']];
    for (const order of orders) {
      const scene = raised(`  Person dog "a yard dog" at yard {\n    Role "a mastiff". `
        + `${order.map(o => `${o} "${words[o]}".`).join(' ')} }`);
      expect(scene.split('\n').filter(l => /^[A-Z]+:$/.test(l))).toEqual(order.map(o => `${o.toUpperCase()}:`));
      const kyr = lowered(scene).split('\n').map(l => l.trim());
      expect(kyr.filter(l => /^(Warns|Comes|Pleads) /.test(l))).toEqual(order.map(o => `${o} "${words[o]}".`));
    }
  });
  it('a rule whose words hold a brace keeps its condition whole, and its teaching kept Kyr', () => {
    expect(RaisedPages.raise(K.split('Module m "M" {\n  Rule drift when inStacks(party)\n'
      + '    says "You look at {?i}." teaches laws {\n    Assert mutated(?i). }\n}').declarations[0]!, names)).toBeUndefined();
  });
});
describe('a Give of a catalog item binds (OR-7829)', () => {
  it('to the kind the setting knows, where no module declares it', () => {
    const ctx = new VocabularyContext(setting({ kind: 'lantern' })), parse = ModuleParser.parseWithin.bind(ModuleParser, ctx);
    const shared = parse('Module rules "Rules" {\n  Kind thing.\n  Relation handed(entity, group).\n}');
    const own = parse(lowered('SCENE lamps with pellick\n> Ask for a lantern\nPELLICK. Here.\n(+1 lantern)\n'
      + '---\nPERSON pellick: Pellick, at quay\nPELLICK. Hullo.'));
    const table = SymbolTable.of(ctx, { shared: [{ file: 'rules.kyr', module: shared }],
      modules: [{ id: 'm', files: [{ file: 'm.kyr', module: own }] }] });
    expect(table.unresolved('m').map(r => r.name)).not.toContain('lantern');
    expect(table.resolve('m', 'lanthorn', 'entity').status).toBe('unresolved');
  });
  it('and an ability the setting has, where a fact names it (Assert teaches(kestrel, hide))', () => {
    const ctx = new VocabularyContext(setting({ ability: 'hide' }));
    const table = SymbolTable.of(ctx, { shared: [], modules: [{ id: 'm', files: [] }] });
    expect(table.resolve('m', 'hide', 'entity').status).toBe('catalog');
    expect(table.resolve('m', 'hid', 'entity').status).toBe('unresolved');
  });
});
describe('a script names the member a person of its module makes', () => {
  function unbound(who: string): string[] {
    const text = `---\nid: m\ntitle: M\n---\nPERSON saro: Saro, at quay\nSARO. Hullo.\n---\nEVENT slowed when true\n`
      + `(Assert unslowed(${who}).)\n`;
    const ctx = VocabularyContext.none.fork(), parse = ModuleParser.parseWithin.bind(ModuleParser, ctx);
    const low = SceneLowering.texts([{ file: 'm.scene', text }], phrases)[0]!;
    const shared = parse('Module rules "Rules" {\n  Relation at(entity, place). Relation unslowed(entity).\n'
      + '  Relation greeting(group, entity). Relation regreeting(group, entity).\n}');
    const table = SymbolTable.of(ctx, { shared: [{ file: 'rules.kyr', module: shared }], modules: [{ id: 'm', files: [
      { file: 'site.kyr', module: parse('Module m "M" {\n  Entity quay: place "the quay".\n}') },
      { file: low.file, module: parse(DeclaredLines.text(low.kyr)), lowered: low.map }] }] });
    return PersonaBinding.unbound({ table, unit: 'm', lowered: low, text, written: [] }).map(u => u.name);
  }
  it('as member_<id>_person, where the module declares that person', () => {
    expect(unbound('member_saro_person')).toEqual([]);
    expect(unbound('member_sarro_person')).toEqual(['member_sarro_person']);
  });
});
describe('a raise keeps each kind in the order it was written (OR-8052)', () => {
  // Three topics and two rules; the second topic and the second rule are kept Kyr (an Otherwise, a teaching), which the
  // module reads before its script.
  const module = ['Module m "M" {', '  Person ann "Ann" at yard { Role "a woman". }',
    '  Topic first with ann "Ask Ann first" when true { Says "One.". }',
    '  Topic second with ann "Ask Ann second" when true { Resolve check(actor, insight, dc_fair). Says "Two.". '
      + 'Otherwise "No.". }',
    '  Topic third with ann "Ask Ann third" when true { Says "Three.". }',
    '  Rule early when true once says "Early." { }', '  Rule late when true once says "Late." teaches x { }', '}'].join('\n');
  const order = (kyr: string, kind: string) => [...kyr.matchAll(new RegExp(`^\\s*${kind} (\\w+)`, 'gm'))].map(m => m[1]);
  it('keeps as Kyr what would otherwise come before one of its kind kept as Kyr', () => {
    const { scene, kyr } = SceneRaise.script(module, SceneNames.of([]), SceneRaise.counted());
    expect(order(kyr, 'Topic')).toEqual(['first', 'second']);
    expect(order(kyr, 'Rule')).toEqual(['early', 'late']);
    expect(scene).toContain('[id third]');
    const joined = `${kyr}\n${lowered(scene.replace(/^---\n(?:.*\n)*?---\n/, ''))}`;
    expect(order(joined, 'Topic')).toEqual(['first', 'second', 'third']);
    expect(order(joined, 'Rule')).toEqual(['early', 'late']);
  });
  it('keeps as Kyr a person written before what is set of them before play (Initially)', () => {
    const kyr = SceneRaise.script(['Module m "M" {', '  Person dace "Dace" at barley { Role "a surveyor". }',
      '  Initially Set quantity(dace, gold) to 1000.', '}'].join('\n'), SceneNames.of([]), SceneRaise.counted()).kyr;
    expect(order(kyr, 'Person')).toEqual(['dace']);
  });
});
describe('a script\'s cast', () => {
  it('finds one named in it by a part of their name, as their own page does (cast: assessor (Hanne Orrow))', () => {
    const kyr = DeclaredLines.text(SceneLowering.texts([{ file: 'h.scene',
      text: '---\nid: h\ntitle: H\ncast: assessor (Hanne Orrow)\n---\n'
        + 'SCENE weigh with assessor\n> Ask Hanne what the weights say\nHANNE. Nothing yet.\n' }], phrases)[0]!.kyr);
    expect(kyr).toContain('Topic weigh_1 with assessor "Ask Hanne what the weights say"');
  });
});
