import { describe, expect, it } from 'bun:test';
import { SpeechOwed } from '../../src/presentation/speech-owed';
import { SaidBy } from '../../src/presentation/said-by';
import { ModuleParser } from 'kyr-lang';

// An Event `said by` someone (OR-7919): its quoted words are their speech, what is around them the event it is; a line
// with no declared speaker is as it was, never guessed from the prose. And an act's press (OR-7921) is read from Kyr.
describe('speech said by a declared speaker', () => {
  const by = new Map([['Boots on the grate. ‘Light down there? Good!’ The boots go away.', 'Captain Morrow']]);
  it('parts a line into its event and the speaker\'s words', () => {
    const line: { kind: string; text: string; by?: string } = { kind: 'event',
      text: 'Boots on the grate. ‘Light down there? Good!’ The boots go away.' };
    expect(SaidBy.parted(line, by))
      .toEqual([{ kind: 'event', text: 'Boots on the grate.' },
        { kind: 'speech', text: '‘Light down there? Good!’', by: 'Captain Morrow' },
        { kind: 'event', text: 'The boots go away.' }]);
  });
  it('leaves a line with no declared speaker whole', () => {
    const line = { kind: 'event', text: 'A man’s voice, overhead: ‘Rats.’' };
    expect(SaidBy.parted(line, by)).toEqual([line]);
  });
  it('does not give a quotation in an unsigned event to the person being asked', () => {
    const line = { kind: 'event' as const, text: '‘Beware’ is cut in the stone.' };
    expect(SaidBy.parted(line, by)).toEqual([line]);
    const lines = [line, { kind: 'telling' as const, text: 'Nell answers the bell.' },
      { kind: 'speech' as const, by: 'Nell', text: 'Come in.' }];
    expect(SpeechOwed.told(lines, { id: 'nell', name: 'Nell' }).lines).toEqual(lines);
  });
  it('follows the declared combat relation even when another fact has a conventional name', () => {
    const module = ModuleParser.parse(`Module m "M" {
  Entity party: group "You".
  Entity nell: person "Nell".
  Entity cry: fact "'Hold!'".
  Entity nell_warning: fact "'Run!'".
  Initially Assert warning(nell, cry).
  Goal false.
}`);
    const by = SaidBy.of({ module },
      { combat: [{}] } as Parameters<typeof SaidBy.of>[1], new Map());
    expect(by.get('‘Hold!’')).toBe('Nell');
    expect(by.has('‘Run!’')).toBe(false);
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
