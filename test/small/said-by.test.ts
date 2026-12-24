import { describe, expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import { Glob } from 'bun';
import { SpeechOwed } from '../../src/presentation/speech-owed';
import { RuleWords } from '../../src/narrative/rule-words';
import { ModuleParser, ModuleWriter } from 'kyr-lang';

// An Event `said by` someone (OR-7919): its quoted words are their speech, what is around them the event it is; a line
// with no declared speaker is as it was, never guessed from the prose. And an act's press (OR-7921) is read from Kyr.
describe('speech said by a declared speaker', () => {
  const module = ModuleParser.parse(`Module m "M" {
    Entity party: group "You".
    Entity morrow: person "Captain Morrow".
    Event boots when true "Boots on the grate.", "‘Light down there? Good!’" said by morrow, "The boots go away.".
    Goal false.
  }`);
  it('parts a line into its event and the speaker\'s words', () => {
    const rule = module.rules!.find(r => r.id === 'boots')!;
    const [, lines] = RuleWords.parted(module, [{ id: rule.id, text: rule.say!, lines: rule.lines! }]);
    expect(lines).toMatchObject([{ kind: 'event', text: 'Boots on the grate.' },
      { kind: 'speech', text: '‘Light down there? Good!’', by: 'Captain Morrow' },
      { kind: 'event', text: 'The boots go away.' }]);
  });
  it('leaves a line with no declared speaker whole', () => {
    const text = 'A man’s voice, overhead: ‘Rats.’';
    expect(RuleWords.parted(module, [{ id: 'noise', text }])[1]).toEqual([{ kind: 'event', text, source: 'rule:noise' }]);
  });
  it('does not give a quotation in an unsigned event to the person being asked', () => {
    const line = { kind: 'event' as const, text: '‘Beware’ is cut in the stone.' };
    expect(RuleWords.parted(module, [{ id: 'sign', text: line.text }])[1]).toMatchObject([line]);
    const lines = [line, { kind: 'telling' as const, text: 'Nell answers the bell.' },
      { kind: 'speech' as const, by: 'Nell', text: 'Come in.' }];
    expect(SpeechOwed.told(lines, { id: 'nell', name: 'Nell' }).lines).toEqual(lines);
  });
  // While a question stands, its answers are the rows: nothing would offer asking them to go on (OR-10820).
  it('says whole a question put, and the answer before it', () => {
    const answer = { kind: 'speech' as const, by: 'Nell', text: '‘One. Two. Three. Four. Five.’' };
    const asks = { kind: 'speech' as const, by: 'Nell', text: '‘And you?’', asks: true as const };
    expect(SpeechOwed.told([answer, asks], { id: 'nell', name: 'Nell' })).toEqual({ lines: [answer, asks] });
    expect(SpeechOwed.told([answer], { id: 'nell', name: 'Nell' }).owed?.turns).toEqual(['‘Four. Five.’']);
  });
  it('keeps the speaker on the warning alone when another fact has identical words', () => {
    const book = ModuleParser.parse(`Module m "M" {
      Entity party: group "You".
      Person nell "Nell" nowhere { Role "a keeper". Warns "'Hold!'" said by nell. }
      Entity cry: fact "'Hold!'".
      Goal false.
    }`);
    const warning = book.initial.find(c => c.kind === 'assert' && c.call.name === 'warning');
    const fact = warning?.kind === 'assert' && warning.call.args[1];
    expect(book.entities.find(e => e.id === fact)?.lines).toEqual([{ text: "'Hold!'", by: 'nell' }]);
    expect(book.entities.find(e => e.id === 'cry')?.lines).toBeUndefined();
    const read = ModuleParser.parse(ModuleWriter.write(book));
    expect(read.entities.find(e => e.id === fact)?.lines).toEqual([{ text: "'Hold!'", by: 'nell' }]);
  });
  // What somebody says as the world's own rule had stood small and grey among what happened, as no one's speech: the
  // fevered child's mother, answering the herbs (a1's first talk), the innkeeper on the company's wounds (OR-10828).
  // Not one whose words tell what came to the purse, which is a change and said whatever the room (OR-696), nor one
  // said by whichever of the company it finds, whom a rule cannot name.
  it('is signed wherever a rule of the first town, or of a life\'s beginning, has somebody speak', () => {
    const files = new Glob('data/{generation/town,goings-on/fever,origins,origins/*}/*.{kyr,kyrt}');
    const unsigned = [...files.scanSync('.')].flatMap(f =>
      readFileSync(f, 'utf8').split('\n').filter(l => /^\s*Rule .* says "(?:['‘]|[^"]* ['‘])[A-Z][^"]*[.,!?]['’]/.test(l)
        && !l.includes('said by') && !/_thanks |says "\{\?m\}/.test(l)).map(l => `${f}: ${l.trim().slice(0, 60)}`));
    expect(unsigned).toEqual([]);
  });
  it('keeps the speaker through writing a rule and its later words', () => {
    const book = ModuleParser.parse(`Module m "M" {
      Person nell "Nell" nowhere { Role "a keeper". }
      Rule bell when true says "Wait." said by nell again "Come in." then "Shut the door." { }
      Goal false.
    }`);
    const read = ModuleParser.parse(ModuleWriter.write(book));
    expect(read.rules?.find(r => r.id === 'bell')).toMatchObject({
      say: 'Wait.', by: 'nell', again: 'Come in.', then: ['Shut the door.'],
    });
  });
  it('reads said by on an Event and a press on an act', () => {
    const m = ModuleParser.parse(`Module m "M" {
  Entity party: group "You". Person morrow "Morrow" nowhere { Role "a captain". }
  Event threat when true "'Noon!'" said by morrow.
  Action shelter(actor: group) "Shelter" { Press hold. Requires true. }
  Goal false.
}`);
    expect(m.rules?.find(r => r.id === 'threat')?.by).toBe('morrow');
    expect(m.actions.find(a => a.id === 'shelter')?.press).toBe('hold');
  });
});
