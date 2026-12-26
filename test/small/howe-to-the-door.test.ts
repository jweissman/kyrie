import { describe, expect, it } from 'bun:test';
import { ScreenModel } from '../../src/ui/screen-model';
import { HoweAlone } from '../support/howe-alone';
import { Placed } from '../support/placed';

// Between the ridge and the king's door (OR-12040). The aim that brings a company up to the howe is done at the
// salvagers' camp, and the next is held only once it has stood before the door: a warrior of s8, led by the page
// alone, went twenty presses about the camp, the stones and the cairn with nothing in hand (OR-11793).
const door = /king's own door is past the standing stones/;
describe('the howe, from the camp to the king’s door', () => {
  it('gives the door as an aim to whoever has come up to the camp, until they stand before it', async () => {
    const j = await HoweAlone.at('lee'), aims = () => ScreenModel.build(j.campaign).objectives.join(' ');
    expect(aims()).toMatch(door);
    Placed.at(j, 'howe__forecourt');
    expect(aims()).not.toMatch(door);
    expect(aims()).toMatch(/his sword across his knees/);
  }, 30000);
});
