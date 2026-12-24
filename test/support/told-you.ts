import { SecondPerson } from 'kyr-lang';
import type { Campaign } from '../../src/campaign/campaign';
import { ChoiceList, type Choice } from '../../src/presentation/choice-list';
import { PlayerView } from '../../src/presentation/player-view';
import type { Screen } from '../../src/presentation/screen-types';

// The telling's contract for whom it is told to (OR-10936, DR-383; the owner, 28 December: "'Sibyl takes your sister's
// cloak pin'. But Sibyl is you"): no line that is not someone's speech names the one who plays. It says "you", from who
// stands in each of its places (SecondPerson), and a companion keeps their name. The name is looked for here alone, in
// a spec, to find a line made any other way; never where a line is made.
export class ToldYou {
  static named(c: Pick<Campaign, 'partyIds' | 'readout'>, lines: readonly { text: string; kind?: string }[]): string[] {
    const name = c.readout.creatures.find(x => x.id === c.partyIds[0])?.name;
    if (!name) { return []; }
    // Not one who shares the name ("Wenna Hale" beside Wenna), nor a house called by it ("the Rose").
    const said = new RegExp(`(?<![\\w’'-]|\\bthe )${name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![\\w-]| [A-Z])`, 'g');
    // Nor a mark of theirs left unworded (SecondPerson.worded), which no one could read.
    return lines.filter(l => this.unworded.test(l.text) || l.kind !== 'speech'
      && [...l.text.matchAll(said)].some(m => !SecondPerson.spoken(l.text, m.index))).map(l => l.text);
  }
  // So of the rows of the page after it (OR-10997): what each says, and the note beside it, as the place, the company
  // and the packs offer them. The company's own page is headed by each one's name, as a card is, and is none of them.
  static rows(c: Campaign, screen: Screen): string[] {
    const all = (choices: readonly Choice[]): Choice[] => choices.flatMap(x => [x, ...all(x.children ?? [])]);
    return this.named(c, [...PlayerView.choices(c).map(r => r.choice.name),
      ...[...ChoiceList.explore(screen), ...ChoiceList.pack(screen)].flatMap(s => all(s.choices))
        .flatMap(x => [x.label, x.note ?? '', x.alone ?? ''])].map(text => ({ text })));
  }
  private static readonly unworded = new RegExp(`[${SecondPerson.mark}${SecondPerson.their}]`);
}
