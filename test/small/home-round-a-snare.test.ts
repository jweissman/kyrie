import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';
import { Wounded } from '../support/wounded';

// The way to a bed goes round a snare the company knows from wherever it stands (Homeward.way). In the old halls the
// quick way from the long gallery to the stair is by the hall of the bones, a glyph on the way out of it, and a slower
// one goes straight there: hurt, a cleric's company was led from the gallery into the hall, toward a bed, and from the
// hall, whose page goes over no snare, round by the gallery, to and fro for as long as they pressed
// (test/gold-rounds-c, tazegoze; OR-12895).
const halls = (glyph: boolean) => `
  Place town "Hythe" is settlement.
  Place green "the green" is room within town outdoors.
  Place foot "the foot of the stair" is room underground 1 down.
  Place gallery "the long gallery" is room underground 1 down.
  Place hall "the hall of the bones" is room underground 1 down.
  Place far "the king's door" is room underground 1 down.
  Passage stair "the stair" is stair between green and foot taking 10 minutes.
  Passage slow "the slow way" is path between foot and gallery taking 10 minutes.
  Passage arch "the arch" is path between gallery and hall taking 1 minute.
  Passage quick "the quick way" is path between hall and foot taking 1 minute.
  Passage door "the door" is path between gallery and far taking 10 minutes.
  ${glyph ? `Hazard glyph_fire "A burst of fire" means "Deal (1d4) fire damage to ally unless dexterity save against (11).".
  Thing glyph "the glyph" on quick {
    State waiting dangerous "A glyph is cut in the sill.".
    State burned "The glyph is burned out.".
    Hurts with glyph_fire when waiting then burned.
  }` : ''}
  Company party "You" of 2 at green.
  Initially Set quantity(party, rations) to 4.
  Objective onward when not been(party, far) toward far "Go on to the king's door.".`;
class Halls {
  // In the gallery, the halls gone through and one of the company down, whose wounds nobody here could bind.
  static async carrying(glyph: boolean): Promise<Tiny> {
    const party = ['Wenna', 'Thea'].map(name => ({ name, raceId: 'human' as const, classId: 'warrior' as const }));
    const t = await Tiny.start(halls(glyph), { party, seed: 'shock0',
      horizon: ['care', 'needs', 'services', 'belongings', 'conflict', 'probing'] });
    await t.play('To the foot of the stair', 'To the long gallery', 'To the hall of the bones', 'To the long gallery');
    Wounded.company(t.campaign, c => c.name === 'Thea' ? 0 : c.state.hp);
    t.follow('onward');
    t.campaign.forced = 'fail';
    await t.play(t.gold[0]!.label);
    t.campaign.forced = undefined;
    return t.look();
  }
}

describe('the way to a bed, a snare on the quick way', () => {
  it('goes the other way from two rooms off, as it does from beside it', async () => {
    const t = await Halls.carrying(true);
    expect(t.gold.map(a => a.label)).toEqual(['To the foot of the stair']);
    await t.play('To the hall of the bones');
    expect(t.gold.map(a => a.label)).toEqual(['To the long gallery']);
    await t.play('To the long gallery');
    expect(t.gold.map(a => a.label)).toEqual(['To the foot of the stair']);
  }, 30000);
  it('is the quick way, with none', async () => {
    const t = await Halls.carrying(false);
    expect(t.gold.map(a => a.label)).toEqual(['To the hall of the bones']);
    await t.play('To the hall of the bones');
    expect(t.gold.map(a => a.label)).toEqual(['To the foot of the stair']);
  }, 30000);
});
