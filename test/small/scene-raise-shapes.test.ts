import { describe, expect, it } from 'bun:test';
import { MercyPhrases, ModuleParser, PersonaBinding, SceneLowering, SceneNames, SymbolTable, VocabularyContext,
  type Vocabulary } from 'kyr-lang';
import { KyrDeclarations as K } from '../../scripts/scene-raise/kyr-declarations';
import { RaisedPages } from '../../scripts/scene-raise/raised-pages';
import { SceneRaise } from '../../scripts/scene-raise';
import { SceneTexts } from '../../src/cli/scene-texts';

// Shapes of Kyr the raise to scene scripts (scripts/scene-raise.ts, OR-7825) had written so that its own lowering
// refused them, or that the script's binder could not bind. Each is a fragment raised by RaisedPages and lowered again
// by SceneLowering, with no world and no phrases but the one a Give needs.
const phrases = MercyPhrases.library('Phrase given(who: group, what: entity) reads "+1 {what}" { Give what to who. }',
  'test.mercy');
const names = SceneNames.of([]);
// A setting that knows one kind of thing and one ability, and nothing else.
function setting(known: { kind?: string; ability?: string }): Vocabulary {
  const none = () => { throw new Error('no kinds of a module here'); };
  return { id: 'test', fork() { return this; }, fingerprint: () => '', item: none, species: none, install: () => undefined,
    signature: () => undefined, kind: (id: string) => id === known.kind ? { name: id } : undefined,
    ability: (id: string) => id === known.ability ? { name: id } : undefined };
}
function raised(kyr: string): string {
  const page = RaisedPages.raise(K.split(`Module m "M" {\n${kyr}\n}`).declarations[0]!, names);
  if (!page) { throw new Error(`not raised: ${kyr}`); }
  return [page.header, ...page.lines].join('\n');
}
function lowered(scene: string): string {
  return SceneLowering.texts([{ file: 'm.scene', text: `---\nid: m\ntitle: M\ncast: aubrey\n---\n${scene}\n` }], phrases)[0]!.kyr;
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
  it('a saying tagged by a name the world fills in ({steward}) is kept narration, not cued', () => {
    const cast = SceneNames.of([{ file: 'k', front: {}, pages: [], lead: [{ kind: 'fence', line: 0, lines: 0,
      text: 'Person steward "the steward of the Owls" at yard { Role "a steward". }' }] }]);
    const page = RaisedPages.raise(K.split('Module m "M" {\n  Topic jory with steward "Speak to {steward}" when true '
      + '{ Says "\'A face at night,\' says {steward}, and his hand is on the key-ring.". }\n}').declarations[0]!, cast)!;
    const scene = page.lines.join('\n');
    expect(scene).not.toContain('{STEWARD}');
    expect(scene).toContain("*'A face at night,' says {steward}, and his hand is on the key-ring.*");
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
  it('an act\'s time and its check in the order the act wrote them', () => {
    const scene = raised('  Action look(actor: group, site: place) "Look at the mask" { Requires able(actor) and '
      + 'company(actor) and at(actor, site). Time 10. Resolve check(actor, insight, dc_fair). Result "You look.". }');
    expect(scene).toContain('(time 10) (check insight fair)');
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
      { file: low.file, module: parse(low.kyr), lowered: low.map }] }] });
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
    const kyr = SceneLowering.texts([{ file: 'h.scene', text: '---\nid: h\ntitle: H\ncast: assessor (Hanne Orrow)\n---\n'
      + 'SCENE weigh with assessor\n> Ask Hanne what the weights say\nHANNE. Nothing yet.\n' }], phrases)[0]!.kyr;
    expect(kyr).toContain('Topic weigh_1 with assessor "Ask Hanne what the weights say"');
  });
});
describe('a script\'s names, read with the Kyr beside it', () => {
  const scene = '---\nid: h\ntitle: H\n---\nEVENT sleeps when true\n(huw to limbo)\n---\nSCENE ask with kestrel\n'
    + '> Ask Kestrel\nKESTREL. Forty years.\n';
  const kyr = ['Module h "H" {\n  Person huw "Huw Penry" at vaults { Role "a keeper". }\n'
    + '  Thing mead_barrel "Huw Penry\'s great barrel" at vaults { State full "Full.". }\n'
    + '  Person kestrel "Kestrel" at yard { Role "a dancer". Pronouns she. }\n}'];
  const low = () => SceneLowering.texts([{ file: 'h.scene', text: scene }], SceneTexts.phrases('.'), undefined, kyr)[0]!.kyr;
  it('finds one by their id before a thing by a part of its name: (huw to limbo) is Huw, not his barrel', () => {
    expect(low()).toContain('Assert at(huw, limbo).');
  });
  it('reads a guard by an id before a part of a name: [if ned is at shed] is Ned, not Ned\'s brake (OR-8084)', () => {
    const page = '---\nid: c\ntitle: C\n---\nSCENE oath with ned\n> [if ned is at shed] Tell Ned the company is sworn\n'
      + 'NED. Good.\n';
    const kyr = ['Module c "C" {\n  Person ned "Ned Wray" at shed { Role "a carter". }\n'
      + '  Thing brake "Ned Wray\'s brake" at shed { State on "On.". }\n}'];
    expect(SceneLowering.texts([{ file: 'c.scene', text: page }], SceneTexts.phrases('.'), undefined, kyr)[0]!.kyr)
      .toContain('at(ned, shed)');
  });
  it('moves one by their id, not the thing named after them: (jennet to hobday_room) (OR-8085)', () => {
    const page = '---\nid: w\ntitle: W\n---\nEVENT home when true\n(jennet to hobday_room)\n';
    const kyr = ['Module w "W" {\n  Person jennet "Jennet Hobday" at yard { Role "a widow". }\n'
      + '  Thing hobday_shut "Jennet Hobday\'s shutters" at hobday_room { State shut "Shut.". }\n}'];
    expect(SceneLowering.texts([{ file: 'w.scene', text: page }], SceneTexts.phrases('.'), undefined, kyr)[0]!.kyr)
      .toContain('Assert at(jennet, hobday_room).');
  });
  it('finds one kept as Kyr, by the name the Kyr gives them', () => {
    expect(low()).toContain('Topic ask_1 with kestrel');
    expect(low()).toContain("'Forty years,' says Kestrel.");
  });
});
describe('a raised question put once', () => {
  it('is offered again, as the Kyr it was raised from was: its guard said of whoever asks, as its lesson is', () => {
    const kyr = SceneLowering.texts([{ file: 'q.scene', text: '---\nid: q\ntitle: Q\ncast: moll (Ferris Moll)\n---\n'
      + 'SCENE moth with moll\n> [id moth] [once] [unless you know hint] Ask which face a person wears for a player\n'
      + 'MOLL. The Moth.\n(learn hint)\n' }], SceneTexts.phrases('.'))[0]!.kyr;
    expect(kyr).toContain('when not (knows(actor, hint)) once');
    const module = ModuleParser.parseWithin(VocabularyContext.none.fork(), ['Module q "Q" {', '  Kind fact.',
      '  Relation knows(group, fact).', '  Entity hint: fact "the Moth".', '  Entity moll: group "Ferris Moll".',
      ...kyr.split('\n').slice(1, -2), '}'].join('\n'));
    expect(module.actions.map(a => a.id)).toContain('moth_again');
  });
});
