import { describe, expect, it } from 'bun:test';
import { PlayTool } from '../../../src/cli/play-tool';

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
  // The coast's first town stages it too, out past the foot of the headland (woods.kyrt's coastbase), its field the
  // frost country's (the trampled snow), never the barley of the woods' town.
  it('on a coast seed, lies past the foot of the headland in the trampled snow', async () => {
    const { journey } = await PlayTool.start(PlayTool.parse(['--world', 'coast2', '--as', 'human/warrior/Wenna',
      '--opening', 'none']));
    const c = journey.session.campaign;
    expect(c.installations.map(i => i.id)).toContain(grows);
    expect(c.module.entities.find(e => e.id === `${grows}__field`)?.name).toBe('the trampled snow');
  }, 60000);
});
