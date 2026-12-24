import { SecondPerson } from 'kyr-lang';
import type { Campaign } from '../../src/campaign/campaign';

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
  private static readonly unworded = new RegExp(`[${SecondPerson.mark}${SecondPerson.their}]`);
}
