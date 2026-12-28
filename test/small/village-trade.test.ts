import { describe, expect, it } from 'bun:test';
import { CanonVocabulary } from '../../src/canon/canon-vocabulary';
import { ChoiceKind } from '../../src/presentation/choice-kind';
import { KyrTemplates } from '../../src/world/kyr-template';
import { RegionWriter } from '../../src/world/region-writer';
import { Village } from '../../src/world/village';
import { WorldAssembler } from '../../src/world/world-assembler';
import { Tiny } from '../support/tiny';

// What the village's trade is for (DR-510): whatever comes up from under its church is sold at its gate. Each of its
// people as a drawn country writes them, in a fragment of it.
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
    const values = { t: this.t, town: 'Hythe', heart: 'the green', w: 'below', site: 'the deep', old: 'nobody' };
    return Village.template.sections.filter(x => groups.includes(x.group))
      .flatMap(x => KyrTemplates.fill(x.lines, values)).join('\n');
  }
}
const { t } = Drawn;
const acts = (w: Tiny) => w.screen.people.flatMap(p => ChoiceKind.leaves(p.acts));
const does = (w: Tiny, act: string) => acts(w).filter(a => a.does === act && !a.disabled).map(a => a.label);
const coin = (w: Tiny) => w.journey.measure('quantity', 'party', 'gold');

describe('the trade of the village a life begins in', () => {
  it('sells the trader at the gate whatever lies under the church, all that is no use at once and the rest a thing at a time', async () => {
    let n = 0;
    // Every prize the crypt may be drawn with, and its silver.
    const prizes = Drawn.sections('prize').replaceAll(`${t}_crypt_prize`, () => `${t}_crypt_prize_${n++}`);
    const w = await Tiny.start(`Place ${t} "Hythe" is settlement. Place ${t}_shop "the gate" is room within ${t} outdoors.
      Place ${t}_crypt_vault "the founder's vault" is room within ${t} indoors.
      Passage steps "the steps" is steps between ${t}_shop and ${t}_crypt_vault.
      ${Drawn.person('merchant')}\n${prizes}\n${Drawn.sections('silver')}
      Company party "You" of 1 at ${t}_crypt_vault. Goal false.`,
    { party: [{ name: 'Wenna', classId: 'warrior', raceId: 'human' } as never], horizon: ['services', 'inhabitants', 'people'] });
    await w.play('^Gather up', '^To the gate|^Up to the gate');
    const found = w.world.related('recovered').map(r => r.args[0]!);
    expect(found).toHaveLength(8);
    const names = found.map(f => w.campaign.module.entities.find(e => e.id === f)!.name!);
    const sold = [...does(w, 'sell_valuable'), ...does(w, 'sell_ware')].join('\n');
    expect(names.filter(name => !sold.includes(`Sell ${name} `))).toEqual([]);
    expect(does(w, 'sell_finds')).toEqual(['Sell the 4 things you found — 66 coin']);
    await w.perform(acts(w).find(a => a.does === 'sell_finds')!.command!);
    expect([coin(w), does(w, 'sell_valuable'), does(w, 'sell_ware').some(l => l.includes('cloak'))]).toEqual([66, [], true]);
  });
});
