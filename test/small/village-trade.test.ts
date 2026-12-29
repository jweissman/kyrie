import { beforeAll, describe, expect, it } from 'bun:test';
import { CanonVocabulary } from '../../src/canon/canon-vocabulary';
import { QuestionAsked } from '../../src/frame/question-asked';
import { ChoiceKind } from '../../src/presentation/choice-kind';
import { ChoicePrice } from '../../src/presentation/choice-price';
import { KyrTemplates } from '../../src/world/kyr-template';
import { RegionWriter } from '../../src/world/region-writer';
import { Village } from '../../src/world/village';
import { WorldAssembler } from '../../src/world/world-assembler';
import { Played } from '../support/played';
import { Tiny } from '../support/tiny';

// What the village's trade is for (DR-510): whatever comes up from under its church is sold at its gate, and the coin
// buys ground by the green and a house on it. Each of its people as a drawn country writes them, in a fragment of it.
class Drawn {
  private static readonly region = WorldAssembler.region('talirawe', [0, 0]);
  static readonly town = Drawn.region.settlements[0]!;
  static readonly t = Drawn.town.id;
  private static readonly text = RegionWriter.source(Drawn.region, { size: 1, contacts: [] }, {},
    CanonVocabulary.context());
  // A person of the village, with their purse and what they deal in.
  static person(who: string): string {
    const id = `${this.t}_${who}`;
    return this.text.split('\n').filter(l => l.includes(`Person ${id} `) || l.includes(`purse(${id})`)).join('\n');
  }
  static sections(...groups: string[]): string {
    const values = { t: this.t, town: 'Hythe', heart: 'the green', w: 'below', site: 'the deep', old: 'nobody', big: 'Saltby', unwronged: '' };
    return Village.template.sections.filter(x => groups.includes(x.group))
      .flatMap(x => KyrTemplates.fill(x.lines, values)).join('\n');
  }
  // Every option of what lies in the crypt at once, each thing of it by a name of its own; no story that is told of one
  // (the founder's bushel's stage wants a church, and is test/founders-bushel's).
  static everything(...groups: string[]): string {
    return Village.template.sections.filter(x => groups.includes(x.group))
      .flatMap(x => KyrTemplates.fill(x.lines, { t: this.t }).filter(l => /^\s*(Kind|Item) /.test(l))
        .map(l => l.replace(/_crypt_(prize|[a-d])(_kind)?\b/g, `_crypt_$1_${x.option}$2`))).join('\n');
  }
}
const { t } = Drawn;
const acts = (w: Tiny) => w.screen.people.flatMap(p => ChoiceKind.leaves(p.acts));
const does = (w: Tiny, act: string) => acts(w).filter(a => a.does === act && !a.disabled).map(a => a.label);
const coin = (w: Tiny) => w.journey.measure('quantity', 'party', 'gold');
const told = (w: Tiny) => w.journey.taken.at(-1)?.told ?? '';
const led = (w: Tiny) => w.leaf.glance!.acts.filter(a => a.why === 'home').map(a => a.label);

describe('the trade of the village a life begins in', () => {
  // The gate, and under it every prize the crypt may be drawn with and every lot of silver, all taken up.
  let gate: Tiny;
  beforeAll(async () => {
    gate = await Tiny.start(`Place ${t} "Hythe" is settlement. Place ${t}_shop "the gate" is room within ${t} outdoors.
      Place ${t}_crypt_vault "the founder's vault" is room within ${t} indoors.
      Passage steps "the steps" is steps between ${t}_shop and ${t}_crypt_vault.
      ${Drawn.person('merchant')}\n${Drawn.sections('dear')}\n${Drawn.everything('prize', 'silver')}
      Company party "You" of 1 at ${t}_crypt_vault. Goal false.`,
    { party: [{ name: 'Wenna', classId: 'warrior', raceId: 'human' } as never], horizon: ['services', 'inhabitants', 'people'] });
    await gate.play('^Gather up', '^To the gate|^Up to the gate');
  });
  // A first trip's coin had bought the dearest thing in the village, and a second's nothing more (the purse's reading,
  // 29 December: nineteen lives in a hundred; DR-510).
  it('has five things at its gate worth saving for, told of once there is coin to think of them, each saying what it does', async () => {
    const w = gate, shown = "sees you look at the wand, the boots, the ring and the belt. 'From Saltby, and not for looking at.'";
    const again = async (purse: number) => {
      w.journey.coin(purse);
      await w.play("^(To|Down to) the founder's vault", '^To the gate|^Up to the gate');
      return told(w).includes(shown);
    };
    expect([await again(99), await again(200), await again(200)]).toEqual([false, true, false]);
    for (const press of [`focus:talk:t__${t}_merchant`, 'focus:trade:on']) { await Played.perform(w.session, press); }
    const rows = QuestionAsked.drawn(w.session, { screen: w.look().screen, leaf: w.leaf }).question.talk!.rows;
    await Played.perform(w.session, 'focus:place');
    const dear = rows.filter(r => (r.priced?.coin ?? 0) >= 100);
    expect(dear.map(r => [r.label, r.priced!.coin, ChoicePrice.beside(r)])).toEqual([
      ['A wand of bless', 150, 'casts Bless, up to 5 times'], ['Boots of swiftness', 200, 'worn: Dexterity +2'],
      ['A ring of protection', 300, 'worn: 2 harder to hit'], ['Gauntlets of ogre power', 400, 'worn: Strength +2'],
      ['A belt of giant strength', 2500, 'worn: Strength +6']]);
  });
  it('sells the trader at the gate whatever lies under the church, all that is no use at once and the rest a thing at a time', async () => {
    const w = gate;
    w.journey.coin(0);
    w.look();
    const found = w.world.related('recovered').map(r => r.args[0]!);
    expect(found).toHaveLength(32);
    const names = found.map(f => w.campaign.module.entities.find(e => e.id === f)!.name!);
    const sold = [...does(w, 'sell_valuable'), ...does(w, 'sell_ware')].join('\n');
    expect(names.filter(name => !sold.includes(`Sell ${name} `))).toEqual([]);
    expect(does(w, 'sell_finds')).toEqual(['Sell the 24 things you found — 395 coin']);
    await w.perform(acts(w).find(a => a.does === 'sell_finds')!.command!);
    expect([coin(w), does(w, 'sell_valuable'), does(w, 'sell_ware').some(l => l.includes('cloak'))]).toEqual([395, [], true]);
  });
  it('sells ground by the green, and the smith puts a house on it, slept in as one\'s own and built on to', async () => {
    const w = await Tiny.start(`Place ${t} "Hythe" is settlement. Place ${t}_green "the green" is room within ${t} outdoors.
      ${Drawn.sections('smithy')}\n${Drawn.person('smith')}\n${Drawn.sections('plot')}
      Company party "You" of 1 at ${t}_green. Initially Set quantity(party, gold) to 140. Goal false.`,
    { horizon: ['houses', 'inhabitants', 'people'] });
    // Said at the smith's door, and not on the green, where a life begins.
    expect(w.leaf.situation.join(' ')).not.toMatch(/for sale|coin/);
    await w.play('^To the smithy');
    expect(told(w)).toContain('there is ground for sale by the green, thirty coin.');
    expect([does(w, 'buy_plot'), does(w, 'raise_house'), led(w)])
      .toEqual([['Buy the ground by the green, 30 coin'], [], [expect.stringMatching(/^Talk to /)]]);
    await w.play('^Buy the ground');
    expect([coin(w), told(w)]).toEqual([110, expect.stringContaining('The ground by the green is yours, to put a house on.')]);
    expect([does(w, 'buy_plot'), does(w, 'raise_house'), led(w)])
      .toEqual([[], ['Have a house put up on the ground by the green, 60 coin'], [expect.stringMatching(/^Talk to /)]]);
    await w.play('^Have a house put up');
    expect([coin(w), told(w), does(w, 'raise_house')]).toEqual([50, expect.stringContaining('a roof, a hearth and a bed'), []]);
    await w.play('?^Take your leave', '^To the green', '^To your house');
    expect(told(w)).toContain('The house smells of sap and new thatch.');
    expect(led(w)).toContain('Sleep in your own room');
    await w.play('^Sleep in your own room');
    expect(w.screen.clock).toStartWith('Day 2');
    // Something left in its chest stays there, and the smith builds on to it.
    await w.play('^Put in a ten-foot pole');
    expect(w.world.related('inside').filter(r => /newchest/.test(r.args[1]!))).toHaveLength(1);
    await w.play('^To the green', '^To the smithy', '^Have a still-room built on to your house');
    expect(w.world.related('roomOf').map(r => r.args[1])).toEqual([`t__${t}_plot`, `t__${t}_plot`]);
  });
});
