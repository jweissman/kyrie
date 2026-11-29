import neighbours from '../../data/generation/town/neighbours.kyrt' with { type: 'text' };
import { KyrTemplates } from '../../src/world/kyr-template';
import { Tiny } from './tiny';
import type { CreatureGenerationContext } from '../../src/content';

// The window table (data/generation/town/neighbours.kyrt's table) alone, in the smallest world it can be dealt in: a
// taproom, the green outside it, and a company of one with a purse, on the arcana's horizon (OR-2531, OR-2533). Its
// ids are the fragment's own (t__inn_taproom, t__inn_cards).
export class WindowTable {
  static kyr(coin = 40): string {
    const lines = KyrTemplates.parse(neighbours).sections.filter(s => s.group === 'table').flatMap(s => s.lines);
    return ['Place inn_green "the green" is room at 0, 0 outdoors.',
      'Place inn_taproom "the taproom" is room at 1, 0 indoors.',
      'Passage inn_door "the taproom door" is door between inn_green and inn_taproom.',
      'Company party "You" of 1 at inn_taproom.', `Initially Set quantity(party, gold) to ${coin}.`,
      ...KyrTemplates.fill(lines, { t: 'inn' }), 'Goal false.'].join('\n');
  }
  // A company of one, who carries what it is given (a card of the arcana, or none).
  static async sit(gear: string[] = [], options: { seed?: string; coin?: number; calling?: string } = {}):
    Promise<Tiny> {
    const party: CreatureGenerationContext[] = [{ name: 'Aud', raceId: 'human', classId: options.calling ?? 'thief',
      gear }];
    return Tiny.start(this.kyr(options.coin), { horizon: ['arcana', 'inhabitants', 'belongings', 'probing'], party,
      seed: options.seed ?? 'table' });
  }
  // One move by its words: the first row whose label begins so, or none where none is offered.
  static async move(t: Tiny, words: RegExp): Promise<boolean> {
    const row = t.journey.choices().find(c => words.test(c.label));
    if (!row) { return false; }
    await t.play(row.label);
    return true;
  }
  // Whether a hand is dealt: laying it down is offered only then.
  static dealt(t: Tiny): boolean { return t.journey.choices().some(c => /^Lay your cards down/.test(c.label)); }
  // Hands played honestly, one after another while she deals: watch her hands until she is caught at it, then play
  // straight; a hand is over at two tricks either way. What came of each: won, lost, or the card taken from the pack.
  static async hands(t: Tiny, count: number): Promise<Tally> {
    const tally: Tally = { played: 0, won: 0, lost: 0, taken: 0 };
    const cards = this.carried(t).length;
    for (let i = 0; i < count; i++) {
      const coin = WindowTable.coin(t);
      if (!await this.move(t, /^Sit down across from Morwen Ashlock/)) { break; }
      tally.played++;
      for (let trick = 0; trick < 3 && this.dealt(t); trick++) {
        if (!await this.move(t, /^Play the trick straight, now she has stopped/)) {
          await this.move(t, /^Watch her hands this trick/);
        }
      }
      // A hand won with a black card she saw: won, and the card taken (the share counts it won).
      if (this.carried(t).length < cards) { tally.won++; tally.taken++; break; }
      if (this.coin(t) > coin) { tally.won++; } else { tally.lost++; }
    }
    return tally;
  }
  // The cards of the arcana the company carries, by kind.
  static carried(t: Tiny): string[] {
    return (t.campaign.readout.creatures[0]!.state.inventory ?? []).map(i => i.definition)
      .filter(d => WindowTable.cards.includes(d));
  }
  static readonly cards = ['masked_heart', 'horned_bride', 'bonfire', 'the_fool'];
  static coin(t: Tiny): number {
    return t.world.number({ kind: 'call', name: 'quantity', args: ['party', 'gold'] });
  }
  // Many hands over many tables (each its own seed, a dozen hands a day at most before she goes down to her boat):
  // the share won, carrying what is given (OR-2533: a card's effect on the odds, measured by play).
  static async odds(gear: string[], tables: number, each = 8): Promise<Tally & { share: number }> {
    const all: Tally = { played: 0, won: 0, lost: 0, taken: 0 };
    for (let n = 0; n < tables; n++) {
      const t = await this.sit(gear, { seed: `odds-${n}` }), one = await this.hands(t, each);
      for (const k of Object.keys(all) as (keyof Tally)[]) { all[k] += one[k]; }
    }
    return { ...all, share: all.played ? all.won / all.played : 0 };
  }
}
export interface Tally { played: number; won: number; lost: number; taken: number }
