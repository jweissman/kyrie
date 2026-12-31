import { describe, expect, it } from 'bun:test';
import { Earned, ModuleWriter } from 'kyr-lang';
import { SituationsMet } from '../../../scripts/census/situations-met';
import { PlayTool } from '../../../src/cli/play-tool';
import { GeneratedWorld } from '../../support/generated';
import { Glanced } from '../../support/glanced';

// The Room That Grows on the reference loop (OR-5950; data/situations/growing-room, staged below the old woods by
// data/generation/town/woods.kyrt): on s0, nothing is in the last field below the woods on the way down; come up
// from the stair, a room of glass lies there; left for the town and come back by the same edge hours later, it has
// grown, and the return sees it; left again, it grows again. Its growth is the world's, not the telling's: a life that
// comes back meets new ground.
const grows = 'regions1grows', glass = `${grows}__glass_room`;
describe('the room in the barley', () => {
  it('on s0, grows between the company\'s visits, and each return sees it grown', async () => {
    const { journey } = await PlayTool.start(PlayTool.parse(['--world', 's0', '--as', 'human/warrior/Wenna',
      '--opening', 'none']));
    const knows = (fact: string) => journey.holds('knows', 'party', `${grows}__${fact}`);
    expect(journey.session.campaign.installations.map(i => i.id)).toContain(grows);
    await journey.play('>s1_wood_edge');
    expect(knows('glass_seen')).toBe(false);
    await journey.play('>s1_wood_stones', '>s1_ud', '>s1_wood_edge');
    expect(knows('glass_seen')).toBe(true);
    expect(journey.measure(`${grows}__grown`, glass)).toBe(0);
    // Home by evening, and out again next morning.
    await journey.play('>s1_green', '==day 1 20:00', '>s1_wood_edge');
    expect(journey.measure(`${grows}__grown`, glass)).toBe(1);
    expect(knows('grew_first')).toBe(true);
    await journey.play('>s1_green', '==day 2 09:00', '>s1_wood_edge');
    expect(journey.measure(`${grows}__grown`, glass)).toBe(2);
    expect(knows('grew_second')).toBe(true);
  }, 60000);
  // A company that goes down and comes up by the church is never at the field's edge: it is told of it at home, by
  // whoever has the field or buys the drawings, unasked (OR-14071).
  it('on s0, is spoken of in the village to a company that never went by the field', async () => {
    const { journey } = await PlayTool.start(PlayTool.parse(['--world', 's0', '--as', 'human/warrior/Wenna',
      '--opening', 'none']));
    const knows = () => journey.holds('knows', 'party', `${grows}__glass_seen`);
    GeneratedWorld.put(journey.session, 's1_ud');
    await journey.play('Wait a while');
    GeneratedWorld.put(journey.session, 's1_taproom');
    for (let day = 2; day < 6 && !knows(); day++) { await journey.play(`==day ${day} 12:00`, '>s1_green', '>s1_taproom'); }
    expect(knows()).toBe(true);
    expect(journey.latest).toMatch(/There is a room of green glass in the flattened barley/);
  }, 60000);
  // The coast's first town stages it too, out past the foot of the headland (woods.kyrt's coastbase), its field the
  // frost country's (the trampled snow), never the barley of the woods' town.
  it('on a coast seed, lies past the foot of the headland in the trampled snow', async () => {
    const { journey } = await PlayTool.start(PlayTool.parse(['--world', 'coast2', '--as', 'human/warrior/Wenna',
      '--opening', 'none']));
    const c = journey.session.campaign;
    expect(c.installations.map(i => i.id)).toContain(grows);
    expect(c.module.entities.find(e => e.id === `${grows}__field`)?.name).toBe('the trampled snow');
  }, 60000);
  // How near a story is to a life, and whether it was told of it, as the night's census reads them (scripts/census/
  // situations-met.ts; OR-14073): on this country the arcology is four hexes off, and what the country itself has told
  // of a story is that story said.
  it('is near by the census, where a story past the edge of the first hex is not until the map is had', async () => {
    const { journey: { session: s } } = await PlayTool.start(PlayTool.parse(['--world', 's0',
      '--as', 'human/warrior/Wenna', '--opening', 'none']));
    const c = s.campaign, met = new SituationsMet(c), page = (n: number) => { met.page(n, Glanced.of(s)); };
    page(0);
    expect(Earned.of(c.world, 'party')).not.toContain('the_map');
    expect([met.reached['growing-room']?.near, met.reached.arcology]).toEqual([0, { here: 0 }]);
    expect(met.reached['pound-heifer']?.said).toBeUndefined();
    c.commitWorld(c.world.apply([{ kind: 'assert',
      call: ModuleWriter.call('knows', 'party', 'region__home_pinfold_pinder_told') }]));
    page(1);
    expect(met.reached['pound-heifer']?.said).toBe(1);
    Earned.grant(c);
    page(2);
    expect(met.reached.arcology?.near).toBe(2);
  }, 60000);
});
