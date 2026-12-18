import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';
import { ToldWalk } from '../support/told-walk';
import { ToldFight } from '../support/told-fight';
import type { Battle } from '../../src/battle';
import type { Command } from '../../src/model';
import type { Campaign, CampaignEvent } from '../../src/campaign/campaign';
import type { ExchangeLine } from '../../src/presentation/narrator';
import type { PlayerSnapshot } from '../../src/presentation/player-view';

// The fight and the body told true by the record, in tiny worlds, under the telling's contract extended for them
// (ToldFight, held at every turn of ToldWalk): the impatient presser's run (impatient-presser-v3-1) met each of these.
const flee = (b: Battle): Promise<Command> => Promise.resolve(b.legalCommands().find(x => x.ability === 'flee')!);
describe('the fight and the body, told by the record', () => {
  // P141 (OR-10185): an ambusher and a bear at the foot of the winze; the company runs from the ambusher's fight, and
  // the bear's charge, said by its warning running out as the company fought, had been told over the place it ran to,
  // and nothing came of it. Run from one, it is run from both: neither comes on, and neither is said to.
  it('tells no charge of one the company ran from, and comes to none', async () => {
    const t = await Tiny.start(`
      Place hall "the head of the winze" is room at 0, 0 underground.
      Place lair "the foot of the winze" is room at 1, 0 underground.
      Passage arch "the winze" is passage between hall and lair.
      Person stalker "the hollow-stalker" at lair { Role "a stalker". Species spider. Level 3. Temperament ambush. Lair lair. }
      Person bear "the sturdy bear" at lair { Role "a bear". Species bear. Level 3. Temperament defensive. Lair lair. }
      Company party "You" of 1 at hall.
      Goal false.`, { party: [{ name: 'Tam', raceId: 'human', classId: 'warrior' }] });
    const walk = new ToldWalk(t.journey);
    await walk.fought('foot of the winze', flee);
    expect([t.journey.at('party'), /drive you off|comes at you/.test(t.journey.latest), walk.breaches])
      .toEqual(['t__hall', false, []]);
  }, 20000);
  // P68, P134 (OR-10184): a ration eaten is said where it is eaten, in the flow, the last of them too.
  it('says each ration eaten, the last too', async () => {
    const t = await Tiny.start(`
      Place yard "the yard" is room at 0, 0 outdoors.
      Company party "You" of 1 at yard.
      Initially Set quantity(party, rations) to 2.
      Goal false.`, { party: [{ name: 'Tam', raceId: 'human', classId: 'warrior' }] });
    const walk = new ToldWalk(t.journey), eaten: string[] = [];
    for (const words of ['Wait until dark', 'Wait until first light', 'Wait until dark']) {
      await walk.played(words);
      t.look(true);
      eaten.push(...(t.campaign.history.at(-1)?.consequences ?? []).flatMap(o => 'of' in o ? [o.of] : []));
    }
    expect(eaten).toEqual(['rations', 'rations']);
    expect(walk.breaches).toEqual([]);
  }, 20000);
  // The contract catches each family where the telling lies or is silent (each by its record, never the words).
  it('catches a wound unsaid, a charge to nothing, a level unsaid and goods spent in the log alone', () => {
    const c = { readout: { partyIds: ['tam'] }, playerActor: 'party', history: [],
      world: { one: () => 'hall', test: () => false } } as unknown as Campaign;
    const fought = { action: 'attack(party,wolves,adit)', combat: [
      { type: 'damage', turn: 1, actor: 'wolf', target: 'tam', rolled: 5, amount: 5, hp: 11 },
      { type: 'heal', turn: 2, actor: 'tam', target: 'tam', rolled: 5, amount: 5, hp: 16 },
      { type: 'end', turn: 3, outcome: 'fighters', reason: 'elimination', unhurt: true },
      { type: 'gain', turn: 0, actor: 'tam', target: 'tam', detail: 'experience', amount: 200 }],
    perceptions: [{ id: 'temper_defends@bear,party,lair,words', text: 'The bear comes at you to drive you off.' }],
    } as unknown as CampaignEvent;
    const lines = [{ text: 'The bear comes at you to drive you off.', kind: 'event' },
      { text: 'You give up 1 ration (0 left).', kind: 'event', update: true,
        consequences: [{ kind: 'spent', of: 'rations', quantity: 1, left: 0, name: 'ration', handled: 'told' }] },
    ] as ExchangeLine[];
    const m = { id: 'tam', name: 'Tam', level: 1 };
    const at = { snapshot: { party: [{ ...m, experience: 900 }] }, after: { party: [{ ...m, experience: 1100 }] } } as
      unknown as { snapshot: PlayerSnapshot; after: PlayerSnapshot };
    expect(ToldFight.breaches(c, fought, lines, at).map(b => `${b.kind}: ${b.change.split(' ')[0]}`))
      .toEqual(['lie: the', 'lie: bear\'s', 'untold: Tam\'s', 'untold: 1']);
  });
});
