import { describe, expect, it } from 'bun:test';
import { DeclaredLines, MercyPhrases, ModuleParser, PersonaBinding, SceneLowering, SceneScript, SymbolTable,
  VocabularyContext, type LoweredScene } from 'kyr-lang';

// A person's own file (.persona, OR-7445; doc/design/persona-form.md (archived: docs-prune-2026-12-28)): read as the
// scene script it is, lowered to the
// Person, Topics and Actions a script beside it would have written, and every name it writes bound to one identity or
// said at its line and column. No world: two phrases of its own, a module of five declarations, and the shared rules
// as far as a person and their talk lower to.
class Ysmay {
  static readonly phrases = MercyPhrases.library([
    'Phrase learn(who: group, fact: fact) reads "learn {fact}" { Assert knows(who, fact). }',
    'Phrase flag(who: group, flag: Relation) reads "{flag}" { Assert flag(who). }',
  ].join('\n'), 'test.mercy');
  static readonly host = '---\nid: leaven\ntitle: The Mild Intention\n---\nPERSON rabin: Rabin Fende, at deck\nRABIN. Hullo.\n';
  static readonly front = 'at: deck\nrole: who pilots the Mild Intention\npeople: human\npronouns: she\npeaceable: yes\n'
    + 'persona: wit 6, demeanor 2';
  static readonly companion = 'Module leaven "The Mild Intention" {\n  Kind fact.\n  Relation knows(group, fact).\n'
    + '  Relation berthed(group).\n  Entity deck: place "the deck".\n  Entity ring_known: fact "It rings.".\n}';
  // The horizon: the shared rules a person and their talk lower to read (core.kyr's, people.kyr's), and two words.
  static readonly shared = ['Module rules "Rules" {', '  Kind personaword. Kind pronoun. Kind member.',
    '  Relation at(entity, place). Relation company(group). Relation travelsWith(group, group).',
    '  Relation joinedAs(member, group). Relation toldBy(group, group, fact). Relation asleep(group).',
    '  Relation unseen(group, group). Relation greeting(group, entity). Relation regreeting(group, entity).',
    '  Relation pronouns(group, pronoun). Relation peaceable(group). Entity pron_she: pronoun "she".',
    '  Entity persona_wit: personaword "wit". Entity persona_demeanor: personaword "demeanor".', '}'].join('\n');
  static persona(front: string): string {
    return `// The pilot.
---
person: ysmay
name: Ysmay Dreel
${front}
---
*A woman in a leather cap sits at the tiller.*
YSMAY DREEL. Passengers pay.
AGAIN:
YSMAY. Well?
---
SCENE ysmay-pan
> [once] Ask Ysmay how she reads the Pan
YSMAY. It rings.
(learn ring_known)
---
SITUATION berth-pay
> [when not berthed(actor)] Pay Ysmay for a berth
YSMAY. There's a hammock under the boom.
(berthed)
`;
  }
  static lower(text: string): LoweredScene[] {
    return SceneLowering.texts([{ file: 'folk.scene', text: this.host }, { file: 'ysmay.persona', text }], this.phrases);
  }
  static unbound(text: string): string[] {
    const ctx = VocabularyContext.none.fork(), lowered = this.lower(text), mine = lowered[1]!;
    const parse = ModuleParser.parseWithin.bind(ModuleParser, ctx);
    const table = SymbolTable.of(ctx, { shared: [{ file: 'rules.kyr', module: parse(this.shared) }], modules: [{
      id: 'leaven', files: [{ file: 'site.kyr', module: parse(this.companion) },
        ...lowered.map(m => ({ file: m.file, module: parse(DeclaredLines.text(m.kyr)), lowered: m.map }))] }] });
    return PersonaBinding.unbound({ table, unit: 'leaven', lowered: mine, text,
      written: SceneScript.read(text, 'ysmay.persona').persona!.written })
      .map(u => `${u.line}:${u.column} ${u.message}`);
  }
}
const { front } = Ysmay;

describe('a person\'s own file', () => {
  it('is read as a script: their PERSON page first, at the line of person:, each part at its key\'s line', () => {
    const f = SceneScript.read(Ysmay.persona(front), 'ysmay.persona'), page = f.pages[0]!;
    expect([page.kind, page.id, page.head, page.line]).toEqual(['PERSON', 'ysmay', ': Ysmay Dreel, at deck', 3]);
    expect(page.beats.filter(b => b.kind === 'plain').map(b => [b.line, 'text' in b ? b.text : ''])).toEqual([
      [6, 'Role "who pilots the Mild Intention".'], [7, 'Ancestry human.'], [8, 'Pronouns she.'], [9, 'Peaceable.'],
      [10, 'Persona wit 6, demeanor 2.']]);
    expect(f.pages.slice(1).map(p => p.head)).toEqual([' with ysmay', ' with ysmay']);
    expect(f.persona!.written.map(w => `${w.name}@${w.line}:${w.column}`))
      .toEqual(['deck@5:5', 'human@7:9', 'persona_wit@10:10', 'persona_demeanor@10:17']);
  });
  it('lowers to the forms it stands for, in the module its scripts are', () => {
    const kyr = DeclaredLines.text(Ysmay.lower(Ysmay.persona(front))[1]!.kyr);
    expect(kyr).toStartWith('Module leaven "The Mild Intention" {\n  Person ysmay "Ysmay Dreel" at deck {');
    expect(kyr).toContain('    Persona wit 6, demeanor 2.\n');
    expect(kyr).toContain('Greets again "\'Well?\' says Ysmay.".');
    expect(kyr).toContain('Topic ysmay_pan_1 with ysmay "Ask Ysmay how she reads the Pan" when true once {');
    expect(kyr).toContain('Action berth_pay_1(actor: group, site: place) "Pay Ysmay for a berth" {\n    Speaker ysmay.');
    expect(ModuleParser.parseWithin(VocabularyContext.none.fork(), kyr).people![0]!.persona)
      .toEqual({ wit: 6, demeanor: 2 });
  });
  it('binds every name it writes, and says the one that binds to nothing at its line and column', () => {
    expect(Ysmay.unbound(Ysmay.persona(front))).toEqual([]);
    const wrong = Ysmay.persona(front.replace('at: deck', 'at: decks').replace('demeanor 2', 'demeaner 2'))
      .replace('(learn ring_known)', '(learn ring_knwon)').replace('not berthed(actor)', 'not berthd(actor)');
    expect(Ysmay.unbound(wrong)).toEqual([
      '5:5 at: decks binds to nothing: no place, person, thing or fact of the module, the shared rules or the language is called that',
      '10:17 persona: demeaner binds to nothing: no persona word (core.kyr\'s personaword) is called that',
      '20:8 ring_knwon binds to nothing: no place, person, thing or fact of the module, the shared rules or the language is called that',
      '23:13 berthd binds to nothing: no relation, measure or query of the module, the shared rules or the language is called that']);
  });
  it('refuses at its line what is no part of a person, and what is not one yet', () => {
    expect(() => Ysmay.lower(Ysmay.persona(`${front}\nstanding: commoner`))).toThrow('ysmay.persona:11:1: standing: a standing is not yet');
    expect(() => Ysmay.lower(Ysmay.persona(`${front}\ncolour: red`))).toThrow('ysmay.persona:11:1: colour: no part of a persona');
    expect(() => Ysmay.lower(Ysmay.persona(front.replace('wit 6', 'wit 9')))).toThrow('ysmay.persona:10:');
  });
});
