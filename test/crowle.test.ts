import { describe, expect, it } from 'bun:test';
import { Journey } from '../src/session/journey';
import { KyrLint } from '../src/cli/kyr-lint';

// The Egg at Crowle, played by the labels a player sees. The company arrives at eight on the first morning (watch 0);
// the egg hatches at the dusk bell of the second day (hour 18, watch 204).
const campaign = 'data/campaigns/crowle.campaign.json';
const quarle = ['^To Crowle green', '^To .*well', 'Ask whether a toad', 'Ask how to kill'];
const examiner = ['^To Crowle green', '^To .*barn', 'Ask what becomes', 'Ask why he is afraid'];
const toLoft = ['^To Crowle green', '^To Tamsin', '^Into the henhouse'];
const ending = (j: Journey) => j.campaign.world.related('reached').map(r => String(r.args[0]));
const start = () => Journey.start(campaign, 'crowle');

describe('The Egg at Crowle', () => {
  it('lints clean', async () => {
    expect((await KyrLint.campaign(campaign)).filter(f => f.level === 'error')).toEqual([]);
  }, 60000);

  it('puts a hen under the egg once the Examiner sees what his test does, and Sexton crows the chick home', async () => {
    const j = await start();
    await j.play(...quarle, ...examiner, 'Put Quarle', 'Tell Vellacott what the toad');
    expect(j.holds('henTrial', 'party')).toBe(true);
    await j.play('^To Crowle green', '^To Tamsin', 'Ask Tamsin Marl to lend', '^Into the henhouse', 'Sit down in the hay',
      'Ask Wick for the egg', '^Out to Tamsin', 'Set the egg under Gammer', '=192', 'Carry Gammer', '^To Crowle green', '^To .*barn', '=204');
    expect(j.holds('hatchBegun', 'party')).toBe(true);
    await j.play('Take the cloth off Sexton');
    expect(ending(j).join()).toContain('e_fowl_crow');
    expect(j.holds('wickBetrayed', 'party')).toBe(false);
    expect(j.check('state(sexton, spared)')).toBe(true);
  }, 120000);

  it('hatches a cockatrice if the egg is given to the Examiner, and a crow kills it', async () => {
    const j = await start();
    await j.play(...toLoft, 'Sit down in the hay', 'Ask Wick for the egg', '^Out to Tamsin', '^To Crowle green', '^To .*barn', 'Give Vellacott the egg');
    expect(j.check('state(egg, custody)')).toBe(true);
    await j.play('=204');
    expect(j.holds('hatchBegun', 'party')).toBe(true);
    await j.play('Take the cloth off Sexton');
    expect(ending(j).join()).toContain('e_crow');
    expect(j.check('state(sexton, spared)')).toBe(true);
  }, 120000);

  it('burns Sexton when the glass is held and no penance is offered, and spares him when someone bears it', async () => {
    const burn = await start();
    await burn.play(...toLoft, 'Sit down in the hay', 'Ask Wick for the egg', '^Out to Tamsin', '^To Crowle green', '^To .*barn', 'Give Vellacott the egg', '=204', 'Stand back');
    expect(ending(burn).join()).toContain('e_mirror');
    expect(burn.check('state(sexton, burned)')).toBe(true);
    const spare = await start();
    await spare.play(...examiner, 'Ask whether the sentence could fall');
    await spare.play('Tell Vellacott that you will bear', '^To Crowle green', ...toLoft.slice(1), 'Sit down in the hay', 'Ask Wick for the egg', '^Out to Tamsin',
      '^To Crowle green', '^To .*barn', 'Give Vellacott the egg', '=204', 'Stand back');
    expect(ending(spare).join()).toContain('e_mirror');
    expect(spare.check('state(sexton, spared)')).toBe(true);
  }, 120000);

  it('lets a boy sing the chick to sleep', async () => {
    const j = await start();
    await j.play(...toLoft, 'Sit down in the hay', 'Ask Wick what he has under', 'Ask what he does for it', '=192', 'Take Wick to the barn', '^Out to Tamsin', '^To Crowle green', '^To .*barn', '=204');
    expect(j.holds('hatchBegun', 'party')).toBe(true);
    await j.play('Tell Wick to sing');
    expect(ending(j).join()).toContain('e_boy');
  }, 120000);

  it('ends in thirty gold when the egg is sold, and in a cold egg when it is carried too long', async () => {
    const sold = await start();
    await sold.play(...toLoft, 'Sit down in the hay', 'Ask Wick for the egg', '^Out to Tamsin', '^To Crowle green', '^To Pettibone', 'Sell Pettibone', '=206');
    expect(ending(sold).join()).toContain('e_sold');
    expect(sold.holds('wickBetrayed', 'party')).toBe(true);
    const cold = await start();
    await cold.play(...toLoft, 'Sit down in the hay', 'Ask Wick for the egg', '=190', '=206');
    expect(cold.check('state(egg, cold)')).toBe(true);
    expect(ending(cold).join()).toContain('e_cold');
  }, 120000);

  it('lets Tamsin Marl walk to Gaunt, and keeps the egg from a priest-less company', async () => {
    const j = await start();
    await j.play(...examiner, 'Ask whether the sentence could fall', '^To Crowle green', '^To Tamsin', 'Ask whether she would walk');
    expect(j.holds('marlWalks', 'party')).toBe(true);
    await j.play('^To Crowle green', '^To .*barn', 'Tell Vellacott that Tamsin Marl');
    expect(j.holds('penanceMarl', 'party')).toBe(true);
    expect(j.offers('Tell Vellacott that you will bear')).toBe(false);
  }, 120000);

  it('takes the chick away hooded, or lets the Examiner freeze, or lets the dusk pass with no egg', async () => {
    const hood = await start();
    await hood.play(...toLoft, 'Sit down in the hay', 'Ask Wick for the egg', '^Out to Tamsin', '^To Crowle green', '^To .*barn', 'Give Vellacott the egg', '=204', 'Throw your cloak');
    expect(ending(hood).join()).toContain('e_hood');
    expect(hood.holds('holding', 'party', 'hooded_chick')).toBe(true);
    const stiff = await start();
    await stiff.play(...toLoft, 'Sit down in the hay', '=192', 'Ask Wick what he has under', 'Take Wick to the barn', '^Out to Tamsin', '^To Crowle green', '^To .*barn', '=204', 'Let Vellacott raise');
    expect(ending(stiff).join()).toContain('e_stiff');
    const none = await start();
    await none.play('=216');
    expect(ending(none).join()).toContain('e_absent');
  }, 120000);
});
