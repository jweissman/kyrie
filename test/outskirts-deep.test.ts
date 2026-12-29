import { describe, expect, it } from 'bun:test';
import { DrawnWorld } from '../src/composition/drawn-world';
import { NodeBundleSource } from '../src/campaign/node-bundle-source';
import { Journey } from '../src/session/journey';
import { Placed } from './support/placed';
import { Undertakings } from '../src/presentation/undertakings';
import { WorldAssembler } from '../src/world/world-assembler';
import { RegionOutskirts } from '../src/world/region-outskirts';

const start = async (classId = 'warrior', seed = 'kahitude') => Journey.of(await DrawnWorld.start(seed,
  { origin: 'debt', party: [{ name: 'Ralf', raceId: 'human', classId }] }, NodeBundleSource.shared));
const r = (id: string) => `region__${id}`;
const key = async (j: Journey) => {
  await j.play('>s1_manor_kitchen', 'Ask Orla Pennick what is the matter with the cellar', '>s1_manor_cellar');
  await j.fight('Attack');
  await j.play('>s1_manor_kitchen', 'Tell Orla Pennick the cellar is clear', 'Ask Orla Pennick about the muniment press',
    'press key: Take', '>s1_manor_library', 'Unlock the press-door');
};

// The Hall below stairs and in its papers, and the old stones below the dome (outskirts-deep.kyrt):
// a cook with a cellar of rats and a key, a boy who hums, a gamekeeper at a chain, a reeve with a grievance, and an
// Imperial grant that settles the quarrel over the road-wood. Played by the page's own words from the Hall's forecourt.
describe('the Hall, below stairs and in its papers', () => {
  it('pays a cook for her rats, gives up the old press key, and opens the muniment room by it', async () => {
    const j = await start();
    await j.play('>s1_manor_kitchen');
    expect(j.offers('Ask Orla Pennick about the muniment press')).toBe(false);
    await key(j);
    expect(Placed.holds(j, 'state', r('s1_manor_press'), 'region__open')).toBe(true);
    expect(j.campaign.world.related('state').some(x => x.args[0] === r('s1_manor_press') && x.args[1] === 'region__open')).toBe(true);
    await j.play('>s1_manor_muniments');
    expect(j.campaign.world.one('at', 'party')).toBe(r('s1_manor_muniments'));
  }, 180000);

  it('lets a thief in without the cook: the press-door is broken, the house notices, and the steward reads it all the same', async () => {
    const j = await start('thief');
    await j.play('>s1_manor_library');
    expect(j.offers('Unlock the press-door with the old key')).toBe(false);
    await j.play('Pick the press-door\'s lock');
    expect(Placed.holds(j, 'state', r('s1_manor_press'), 'region__broken')).toBe(true);
    await j.play('>s1_manor_hall', 'Ask the steward of the Hall to read the parchment in the press');
    expect(Placed.holds(j, 'knows', 'party', r('s1_roadwood_grant'))).toBe(true);
  }, 180000);

  it('settles the road-wood by the Empire’s grant, read aloud by the steward: reeve pays, Hall thanks, keeper joins, town remembers', async () => {
    const j = await start();
    await key(j);
    await j.play('>s1_manor_hall', 'Ask the steward of the Hall to read the parchment in the press');
    expect(Placed.holds(j, 'knows', 'party', r('s1_roadwood_grant'))).toBe(true);
    await j.play('>s1_green', 'Ask Aldous Fenn about the chain at the Hall', 'Read Aldous Fenn the grant');
    expect(Placed.holds(j, 'region__s1_roadwood_shared', 'party')).toBe(true);
    await j.play('>s1_manor_hall', 'Show the steward of the Hall the grant', '>s1_manor_front');
    expect(j.offers('Ask Wystan Hale to join the company')).toBe(true);
    await j.play('Ask Wystan Hale to join the company');
    expect(j.campaign.world.related('travelsWith').some(x => x.args[0] === r('s1_manor_keeper'))).toBe(true);
    // What he says of his corporal is an act the record keeps, and the reeve, whose father that was, has it too (OR-13601).
    const rag = 'Ask Aldous Fenn about the rag on the old tree', green = r('s1_green');
    expect(['s1_manor_keeper', 's1_reeve'].map(who => Placed.holds(j, 'witnessed', r(who), r('s1_corporal_rag'))))
      .toEqual([true, true]);
    expect(j.offers(rag)).toBe(false);
    Placed.at(j, r('s1_stones_tree'));
    await j.play('==+1');
    expect(Placed.holds(j, 'region__s1_manor_keeper_q3_asked', 'party')).toBe(true);
    Placed.at(j, green);
    await j.play('==+1', rag);
  }, 240000);

  // Said to any stranger who asks, and an aim once the company has been where the chain hangs (OR-11930).
  it('has the reeve say there is always a paper, and the search for it an aim from the forecourt', async () => {
    const j = await start(), held = () => Undertakings.held(j.campaign).map(o => o.id);
    await j.play('>s1_green', 'Ask Aldous Fenn about the chain at the Hall');
    expect(Placed.holds(j, 'region__s1_roadwood_open', 'party')).toBe(true);
    expect(held()).not.toContain('region__s1_roadwood_aim_read');
    await j.play('>s1_manor_front');
    expect(held()).toContain('region__s1_roadwood_aim_read');
  }, 120000);

  it('leaves the keeper at his chain, and the reeve sour, if the grant is given to the Hall alone', async () => {
    const j = await start();
    await key(j);
    await j.play('>s1_manor_hall', 'Ask the steward of the Hall to read the parchment in the press',
      'Give the steward of the Hall the grant, and say nothing to the reeve');
    expect(Placed.holds(j, 'region__s1_roadwood_hall', 'party')).toBe(true);
    await j.play('>s1_green');
    expect(j.offers('Read Aldous Fenn the grant')).toBe(false);
    await j.play('>s1_manor_front');
    expect(j.offers('Ask Wystan Hale to join the company')).toBe(false);
  }, 240000);
});

describe('the old stones, below the dome', () => {
  // The undercroft's keeper is drawn (under: revenant, bats or quiet): the cup is taken past the revenant, which e1's
  // first town draws; kahitude's draws the bats since keyed draws (MT-14), six of them, more than a lone warrior lives
  // through.
  it('has an undercroft whose cup, set back in its niche, mends the boy at the Hall; and a tunnel from the cellar to it', async () => {
    const j = await start('warrior', 'e1');
    await j.play('>s1_manor_cellar').catch(() => '');
    await j.fight('Attack').catch(() => '');
    await j.play('light a torch', 'Search here');
    expect(j.takes('Into the old stones')).toBe(true);
    Placed.at(j, r('s1_stones_under'));
    await j.play('cup of the old stones: Take').catch(() => '');
    await j.fight('Attack').catch(() => '');
    expect(Placed.carried(j, r('s1_stones_cup'))).toBe(true);
    await j.play('Set the bronze cup back in its ring of dust');
    expect(Placed.holds(j, 'region__s1_boy_well', 'party')).toBe(true);
  }, 240000);

  it('shows the cup as laid out for the dead before it is taken, and says what taking it has done', async () => {
    const j = await start();
    const seen = await j.play('>s1_manor_kitchen');
    expect(seen).toMatch(/horn lantern hangs by the kitchen door/);
    Placed.at(j, r('s1_stones_under'));
    // Read where the company stands, not waited for: what is down here warns it off, and while it does there is no
    // wait but standing its ground (OR-163: Engaged).
    const told = () => j.screen().prose.join(' ');
    expect(told()).toMatch(/To lift it would be to take from the dead\./);
    const taken = await j.play('cup of the old stones: Take').catch(() => '');
    expect(Placed.carried(j, r('s1_stones_cup'))).toBe(true);
    expect(`${taken} ${told()}`).toMatch(/the quiet is not the same/);
  }, 240000);

  it('gives the wax from the chime somewhere to go: the girl at the landing casts a bell, and the bell, rung, opens the way under the hill', async () => {
    const j = await start();
    Placed.at(j, r('s1_stones_under'));
    expect(await j.play('Wait a while')).toMatch(/bell-wright, you think, would give a good deal/);
    await j.play('Press a strip of soft wax to the chime');
    expect(j.takes('Into the old stones')).toBe(false);
    Placed.at(j, r('s1_green'));
    await j.play('Show Hesper Lowe the wax from the chime');
    expect(Placed.holds(j, 'region__s1_bell_cast', 'party')).toBe(true);
    await j.play('Wait a while');
    const rung = await j.play('Ring the new bell');
    expect(rung + await j.play('Wait a while')).toMatch(/a brick falls out of a wall/);
    expect(Placed.holds(j, 'knows', 'party', r('s1_tunnel_found'))).toBe(true);
  }, 240000);
});

// The colony under the old stones is as many as the company can meet (keyed draws' review, 20 November): six bats
// had killed a lone first-level warrior in kahitude's undercroft, where the undertown's packs are two for one alone.
describe('the bats under the old stones', () => {
  it('are two for one who came alone and six for a company', () => {
    const region = WorldAssembler.region('kahitude', [0, 0]), town = region.settlements[0]!;
    const told = (n: number) => RegionOutskirts.lines(region, town, n).find(l => /Species bat\./.test(l)) ?? '';
    expect([told(1), told(3)].map(l => /Numbers (\d+)\./.exec(l)?.[1])).toEqual(['2', '6']);
  });
});
