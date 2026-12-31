import type { MercyPhrases } from 'kyr-lang';
import { Checks } from '../../../rules/checks';
import { PlayRuling } from '../play-ruling';
import { RulingVet, type Effect } from '../play-ruling-vet';
import { BookPage } from './book-page';

type Phrase = ReturnType<MercyPhrases['phrases']>[number];
const holes: Record<string, string> = { person: 'someone here, by name or id', kind: 'a kind of thing (info says of one)',
  n: 'a number', thread: 'a thread of this place', clue: 'a clue of this place', fact: 'something to be found in this place, by its id (inspect)',
  told: 'something told in this place, by its id (inspect)', thing: 'a thing here', now: 'a state it can be in' };

// Mercy: what a narrator may rule and in what words, read from the phrases the authors write in and the limits the
// service holds a ruling to, so that every phrase here is one propose_ruling takes (OR-14000).
export class MercyBook {
  // Worked, and played as it stands by test/narrator-books: all that propose_ruling is sent but the room's own.
  static readonly example = { actor: 'party', label: 'Sing for coppers', intent: 'I sing for a few coppers',
    reason: 'people are paid today', minutes: 30, skill: 'performance', difficulty: 'dc_fair', success: ['+2 gold'],
    failure: [], result: 'Two coppers land in the hat.', otherwise: 'People walk round you.',
    badly: { says: 'Someone tells you to give it a rest.' } } as const;
  static write(): string {
    const { caps, open } = RulingVet;
    return BookPage.set('Mercy', 'Mercy is how a change to the world is said in words. When the player tries what no offered '
      + 'action covers, say the terms, then rule: propose_ruling, then rule. The dice decide and the world keeps it.', [
      ['When to rule', ['1. Look for an offered action near it. Use that if there is one.',
        '2. Rule only what the player tried, in their words, where the company stands.',
        '3. Tell them the terms before the roll: the skill, how hard, what may come of it either way.',
        '4. An attempt is ruled once. Standing: true teaches the world the act, offered again there once a day.']],
      ['How hard', Object.entries(Checks.difficulties).map(([id, n]) => `- ${id}: ${n} to beat.`)
        .concat('- against: someone here who resists, ten and their best to beat, in place of a difficulty.',
          '- help: another of the company helps, two dice and the higher kept. hindrance: the lower kept.',
          '- strong and badly: what is said, and more of it, when the roll beats it or misses it by five.')],
      ['Skills', [BookPage.list(PlayRuling.skills) + '.']],
      ['A gain needs a check', this.phrases('gain')], ['A cost', this.phrases('cost')], ['Told, and no more', this.phrases('told')],
      ['What goes in the braces', Object.entries(holes).map(([id, said]) => `- {${id}}: ${said}.`)],
      ['The same in Kyr', ['One change to a line, of names alone, as "Assert grateful(hob, party)." These may be changed:',
        ...(['gain', 'cost', 'told'] as const).map(e => `- ${e}: ${BookPage.list(Object.keys(open).filter(k => open[k] === e))}.`)]],
      ['Limits', [`- One ruling moves ${caps.gold} gold at most, ${caps.items} things, and anyone's regard by ${caps.standing}: up `
          + 'and down together, over all its sides, what comes later among them.',
        '- Nobody\'s regard falls below nothing. Whoever thinks nothing of the company yet loses none by a failure: say no more to the player than that.',
        '- A failure costs or tells. It never rewards.', '- Nothing is ruled in a fight, or while one of the company lies fallen.',
        ...[...new Set(Object.values(PlayRuling.refused))].map(why => `- Refused: ${why}.`)]],
      ['One, whole', ['```json', JSON.stringify(this.example, undefined, 1), '```']]]);
  }
  private static phrases(effect: Effect): string[] {
    return PlayRuling.phrases().filter(p => this.effect(p) === effect).flatMap(p => p.readings).map(r => `- ${r}`);
  }
  // What a phrase does to the company, by the first change it makes.
  private static effect({ body }: Phrase): Effect {
    const [, kind, name, whose] = /\b(Assert|Retract|Increase|Decrease|Set|Give|Spend)\s+(\w+)(?:\((\w+))?/.exec(body)!;
    if (kind === 'Give') { return 'gain'; }
    if (kind === 'Spend') { return 'cost'; }
    // A debt is a cost to whoever owes it.
    if (name === 'inDebtTo') { return whose === 'who' ? 'cost' : 'gain'; }
    const open = RulingVet.open[name!]!, away = kind === 'Retract' || kind === 'Decrease';
    return open === 'told' || !away ? open : open === 'gain' ? 'cost' : 'gain';
  }
}
