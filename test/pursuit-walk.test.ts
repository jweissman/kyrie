import { describe, expect, it } from 'bun:test';
import { ModuleWriter } from 'kyr-lang';
import { Journey } from '../src/session/journey';
import { Pursuit } from '../src/session/pursuit';
import { PursuitWalk } from './support/pursuit-walk';

// One undertaking carried from the question a traveller comes with to its end, by the page's lead alone (OR-11106,
// OR-11287): who hangs off the gatehouse, what Wrayford does for its dead, the three cut down, each borne over the
// water, and laid in the earth. Before, a company led to the city walked its streets twenty acts with no aim held; and
// the three once cut down, the aim ended with them lying there.
describe('a traveller led to Wrayford', () => {
  const buried = ['wat', 'dunstan', 'joss'].map(who => ModuleWriter.call('wrayford__buried', `wrayford__${who}_dead`));
  it('is led from the question at the gate to three graves in the Acre', async () => {
    const { session } = await Journey.start('data/campaigns/the-third-night.campaign.json', 'wray',
      { pages: 'read' });
    const c = session.campaign;
    // As the world's own company comes there, nobody's child come home (company.kyr).
    const kin = ModuleWriter.call('wrayford__homecomer', 'party');
    c.commitWorld(c.world.apply([{ kind: 'retract', call: kin }]));
    Pursuit.follow(c, 'wrayford__see_the_rail');
    const walk = await PursuitWalk.of(session, () => buried.every(b => c.world.test(b)), 60);
    expect(buried.map(b => c.world.test(b))).toEqual([true, true, true]);
    expect(walk.aims.map(a => a.replace('wrayford__', '')))
      .toEqual(['see_the_rail', 'ask_the_widow', 'bury_the_dead', 'past_the_sergeant', 'off_the_leads', 'bear_them_over',
        'set_them_down', 'lay_them_down']);
    // Never lost: the sergeant who let them up is got round first, and the dead lie on the leads until they are taken
    // up (OR-11581; they had been in the reeve's yard within the minute, and the stair was locked behind the company).
    expect(walk.lost).toEqual([]);
  });
});
