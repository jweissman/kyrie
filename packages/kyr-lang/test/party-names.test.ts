import { describe, expect, it } from 'bun:test';
import { PartyNames } from '../src/party-names';
import { MercyPhrases, ModuleParser, PersonaBinding, SceneLowering, SceneScript, SymbolTable,
  VocabularyContext } from 'kyr-lang';

// The protagonist and the sidekick (the owner, 5 December;
// doc/design/adventures-bind.md (archived: docs-prune-2026-12-28)): an adventure declares no
// company, and binds to whoever plays and their one sidekick by two well-known names. The protagonist speaks
// (`PROTAGONIST.`); either is read in interpolation by a closed set of members (`{{Sidekick.name}}`), each bound at its
// line by the lint. No world: a script of one page, a person, and two persona words.
class Script {
  static readonly phrases = MercyPhrases.library('', 'test.mercy');
  static readonly shared = ['Module rules "Rules" {', '  Kind personaword. Kind pronoun. Kind member.',
    '  Relation at(entity, place). Relation company(group). Relation travelsWith(group, group).',
    '  Relation joinedAs(member, group). Relation toldBy(group, group, fact). Relation asleep(group).',
    '  Relation unseen(group, group). Relation greeting(group, entity). Relation regreeting(group, entity).',
    '  Entity persona_wit: personaword "wit". Entity persona_demeanor: personaword "demeanor".', '}'].join('\n');
  static readonly site = 'Module ford "The Ford" {\n  Entity bank: place "the bank".\n}';
  static of(lines: string): string {
    return `---\nid: ford\ntitle: The Ford\n---\nPERSON amos: Amos Teasdale, at bank\nAMOS. Hullo.\n---\nSCENE talk with amos\n${lines}\n`;
  }
  static unbound(text: string): string[] {
    const ctx = VocabularyContext.none.fork(), parse = ModuleParser.parseWithin.bind(ModuleParser, ctx);
    const lowered = SceneLowering.texts([{ file: 'ford.scene', text }], this.phrases);
    const table = SymbolTable.of(ctx, { shared: [{ file: 'rules.kyr', module: parse(this.shared) }], modules: [{ id: 'ford',
      files: [{ file: 'site.kyr', module: parse(this.site) },
        ...lowered.map(m => ({ file: m.file, module: parse(m.kyr), lowered: m.map }))] }] });
    expect(SceneScript.read(text, 'ford.scene').pages.length).toBe(2);
    return PersonaBinding.unbound({ table, unit: 'ford', lowered: lowered[0]!, text, written: [] })
      .map(u => `${u.line}:${u.column} ${u.message}`);
  }
}

describe('the protagonist and the sidekick', () => {
  it('are two well-known names, with a closed set of members', () => {
    expect(Object.keys(PartyNames.names)).toEqual(['protagonist', 'sidekick']);
    expect(PartyNames.speakers.PROTAGONIST).toBe('protagonist');
    expect(Object.keys(PartyNames.members)).toEqual(['name', 'nickname', 'lastName', 'calling', 'people', 'pronouns',
      'background', 'standing', 'formation']);
    expect(PartyNames.uses('A {{Protagonist.nickname}} and {{ Sidekick }}.')).toEqual([
      { line: 1, column: 3, name: 'Protagonist', member: 'nickname', text: '{{Protagonist.nickname}}' },
      { line: 1, column: 32, name: 'Sidekick', text: '{{ Sidekick }}' }]);
  });
  it('bind as a speaker and by their members, a persona word among them', () => {
    const text = Script.of('> Ask Amos about the ford\nPROTAGONIST. Well, it\'s not like it was hard.\n'
      + 'AMOS. Not for {{Protagonist.nickname}}, {{Protagonist.lastName}} the {{Protagonist.calling}}.\n'
      + 'AMOS. And {{Sidekick.name}} is {{Sidekick.pronouns}}, of {{Sidekick.wit}} wit.');
    expect(Script.unbound(text)).toEqual([]);
  });
  it('says an unknown member, and an unknown name, at its line and column', () => {
    const text = Script.of('> Ask Amos about the ford\nAMOS. Not for {{Protagonist.nickame}}.\n'
      + 'AMOS. Nor {{Sidekick.charm}}, nor {{Hireling.name}}.');
    expect(Script.unbound(text)).toEqual([
      '10:15 {{Protagonist.nickame}}: nickame is no member of the protagonist (name, nickname, lastName, calling, people, '
        + 'pronouns, background, standing, formation, or a persona word)',
      '11:11 {{Sidekick.charm}}: charm is no member of the sidekick (name, nickname, lastName, calling, people, '
        + 'pronouns, background, standing, formation, or a persona word)',
      '11:35 {{Hireling.name}}: Hireling binds to nothing: a script names only Protagonist and Sidekick without '
        + 'declaring them']);
  });
  it('lower the protagonist to the company\'s name, and keep the sidekick a seam until the engine binds them', () => {
    const lowered = SceneLowering.lower([{ file: 'ford.scene', text: Script.of(
      '> Ask Amos about the ford\nAMOS. Well, {{Protagonist.name}} and {{Sidekick.name}}.') }], Script.phrases);
    expect(lowered.modules[0]!.kyr).toContain('Well, {party} and your companion,');
    expect(lowered.seams.filter(s => s.kind === 'name').map(s => [s.line, s.text])).toEqual([[10, '{{Sidekick.name}}']]);
  });
});
