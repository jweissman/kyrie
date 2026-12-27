import { beforeAll, describe, expect, it } from 'bun:test';
import { Narrator } from '../../src/presentation/narrator';
import { Pursuit } from '../../src/session/pursuit';
import { Undertakings } from '../../src/presentation/undertakings';
import { ScreenModel } from '../../src/ui/screen-model';
import type { Journey } from '../../src/session/journey';
import { Alone } from '../support/alone';

// The players' reckoning as an aim (OR-12440). It had named the town alone, and a new life that took it up on its
// seventh press, eleven coin in its purse and eight asked, was answered "This is where your aim is, but nothing that
// would further it can be done here now": it is paid at the inn. What the page leads to follows the purse and what has
// been learned: whoever keeps the inn; Lem, once somebody has said where he went; Gosse, with his hat in hand.
// And it is no aim for hearing Gosse out, who asks for nothing: it is one once somebody has been asked how they might
// be freed (the owner, 24 November: first quests folded behind investigation, not given out; the world gate's handed).
const host = `
  Place town "Hythe" is settlement.
  Place green "the green" is room within town outdoors.
  Place taproom "the Bell" is room within town.
  Place shrine "the shrine" is room within town.
  Place common "the common" is room within town outdoors.
  Passage bell_door "the door of the Bell" is door between green and taproom taking 1 minute.
  Passage shrine_door "the shrine's door" is door between green and shrine taking 1 minute.
  Passage common_lane "the lane to the common" is path between green and common taking 5 minutes.
  Person keeper "Mag" at taproom { Role "who keeps the inn". Ancestry human. Peaceable. Pronouns she. }
  Person priest "Father Ned" at shrine { Role "the priest". Ancestry human. Peaceable. Pronouns he. }
  Person trader "Wat" at common { Role "a merchant". Ancestry human. Peaceable. Pronouns he. }
  Company party "You" of 1 at green.`;
const errand = (j: Journey) => Undertakings.held(j.campaign).map(o => o.id).filter(id => id.startsWith('players__'));
// The rows the page draws in the aim's gold.
const gold = (j: Journey): string[] => {
  const c = j.campaign;
  Pursuit.follow(c, errand(j)[0]!);
  return Narrator.leaf(c, ScreenModel.build(c)).glance!.acts.filter(a => a.continues).map(a => a.label);
};
describe('the players\' reckoning, taken up', () => {
  let j: Journey;
  beforeAll(async () => {
    j = (await Alone.start({ id: 'players', bundle: '../../data/goings-on/players/module.json', host,
      exports: ['town', 'green', 'taproom', 'common', 'keeper', 'priest', 'trader'],
      imports: { town: 'town', green: 'green', edge: 'common', inn: 'taproom', keeper: 'keeper', priest: 'priest',
        trader: 'trader' } })).journey;
    j.coin(11);
    await j.play('Ask Gosse what has happened');
  }, 60000);
  it('is no aim for hearing Gosse out, until his prompter is asked, who says what is owed and to whom', async () => {
    expect(errand(j)).toEqual([]);
    expect(await j.play('Ask Hepzibah about Lem')).toContain('eight to Mag');
    expect(errand(j)).toEqual(['players__players']);
  });
  it('leads whoever can pay it to the inn, and to its keeper there', async () => {
    expect(gold(j)).toEqual(['To the Bell']);
    j.put('party', 'taproom');
    expect(gold(j)).toEqual(['Talk to Mag']);
  });
  it('leads one with too little to Lem once somebody has said where he went, and with the hat home to Gosse', async () => {
    j.coin(3); j.put('party', 'green');
    expect(errand(j)).toEqual(['players__players']);
    j.assert('knows', 'party', 'lem_where');
    expect(errand(j)).toEqual(['players__players_hat']);
    expect(gold(j)).toEqual(['To the old lime-kiln on the common']);
    j.give('hat');
    expect(errand(j)).toEqual(['players__players_home']);
    expect(gold(j).join()).toMatch(/Gosse/);
  });
});
