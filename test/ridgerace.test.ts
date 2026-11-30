import { describe, expect, it } from 'bun:test';
import { Journey } from '../src/session/journey';
import { KyrLint } from '../src/cli/kyr-lint';
import steps from './fixtures/ridgerace/journey.json';

// The Ridge Race, played by the labels a player sees. The flag falls at watch 168 (noon on the second day); Fenn
// Peverel touches the cock at 182, or at 174 once Dorcas Hollin has opened her attic to the Ridge.
const campaign = 'data/campaigns/ridgerace.campaign.json';
const S: typeof steps & Record<string, string[]> = steps;
describe("The Ridge Race", () => {
  const start = async (...parts: string[]) => {
    const j = await Journey.start(campaign, "ridgerace");
    for (const p of parts) { await j.play(...S[p]!); }
    return j;
  };
  const reached = (j: Journey) => j.campaign.world.related('reached').map(r => r.args[0]).join();
  // What stands on the slope is drawn at install: each draw has its own act and its own skill.
  const answer = ['Join the wedding', 'Duck and roll', 'Walk the geese', 'Pick a way over the tarred'];
  const clearSlope = async (j: Journey) => { j.roll('pass'); await j.play("To the tanners' slope", answer[j.measure('onSlope', 'onSlopeMark') - 1]!); };
  const run = async (j: Journey) => { await clearSlope(j); await j.play(...S.finish); };

  it('lints clean', async () => {
    expect((await KyrLint.campaign(campaign)).filter(f => f.level === 'error' || f.level === 'warning')).toEqual([]);
  }, 60000);

  it('draws what stands on the slope, one of four, each with an act of its own', async () => {
    const j = await start('arrive');
    expect([1, 2, 3, 4]).toContain(j.measure('onSlope', 'onSlopeMark'));
    await j.play(...S.scout.slice(0, 2));
    expect(j.takes('To the roof-garden')).toBe(true);
    await j.play(...S.flag.map(s => s));
    expect(j.takes('To the roof-garden')).toBe(false);
    expect(j.matches(answer[j.measure('onSlope', 'onSlopeMark') - 1]!).length).toBe(1);
  }, 120000);

  it('the company that enters, stands at the gable at the flag, and is running', async () => {
    const j = await start('arrive', 'enter', 'scout', 'prepare', 'backToGable', 'flag');
    expect(j.holds('running', 'party')).toBe(true);
    expect(j.at('wickes')).toBe('ridgerace__tithe_gable');
  }, 120000);

  it('a company that did not enter is not running, though it stands at the gable', async () => {
    const j = await start('arrive', 'scout', 'backToGable', 'flag');
    expect(j.holds('raceOn', 'party')).toBe(true);
    expect(j.holds('running', 'party')).toBe(false);
  }, 120000);

  it('Pip sells the flue, which goes under the slope', async () => {
    const j = await start('arrive');
    await j.play('Pay Pip two coin', 'To the tithe barn gable', "To the tanners' slope");
    expect(j.takes("To the roof-garden — down the Larkins' flue") || j.takes('flue')).toBe(true);
  }, 120000);

  it('the hives are quiet before the flag and rouse at it unless smoked', async () => {
    const j = await start('arrive', 'scout');
    expect(j.holds('state', 'hives', 'calm')).toBe(true);
    await j.play(...S.backToGable, ...S.flag, 'Wait a while');
    expect(j.holds('state', 'hives', 'roused')).toBe(true);
  }, 120000);

  it('Wickes at the cock: the winner asks that a cellar-born child may run', async () => {
    const j = await start('arrive', 'enter', 'scout', 'prepare', 'backToGable', 'flag');
    await run(j);
    expect(j.holds('raceWon', 'party')).toBe(true);
    await j.play('Ask that any child of Thackrow');
    expect(reached(j)).toMatch(/e_pip/);
  }, 180000);

  it('the purse is forty crowns and an ending of its own', async () => {
    const j = await start('arrive', 'enter', 'scout', 'prepare', 'backToGable', 'flag');
    await run(j);
    await j.play('Take the purse the Race keeps');
    expect(reached(j)).toMatch(/e_purse/);
  }, 180000);

  it('asking for nothing lets the Cup go round', async () => {
    const j = await start('arrive', 'enter', 'scout', 'prepare', 'backToGable', 'flag');
    await run(j);
    await j.play('Ask for nothing');
    expect(reached(j)).toMatch(/e_cup/);
  }, 180000);

  it('the winner may ask that the town go to Dorcas Hollin, if nobody has yet', async () => {
    const j = await start('arrive', 'enter', 'scout', 'prepare', 'backToGable', 'flag');
    await run(j);
    await j.play('Ask that the town go to Dorcas');
    expect(reached(j)).toMatch(/e_door/);
    expect(j.holds('state', 'shutter', 'open')).toBe(true);
  }, 180000);

  it('Fenn and Dorcas: learning Abel, then Fenn, then bringing him in opens the attic and quickens him', async () => {
    const j = await start('arrive', 'scout', 'backToMarket', 'learnAbel', 'winFenn');
    expect(j.holds('hollinOpen', 'party')).toBe(true);
    expect(j.holds('state', 'shutter', 'open')).toBe(true);
    expect(j.measure('fennAt', 'onSlopeMark')).toBe(174);
    expect(j.at('fenn')).toBe('ridgerace__taproom');
  }, 180000);

  it('a company that did not enter watches Fenn go through the attic: Fenn Goes Through', async () => {
    const j = await start('arrive', 'scout', 'backToMarket', 'learnAbel', 'winFenn');
    await j.play('=180');
    expect(reached(j)).toMatch(/e_fenn_door/);
  }, 180000);

  it('a company that does nothing watches Fenn win round by the stacks: Six', async () => {
    const j = await start('arrive');
    await j.play('=190');
    expect(reached(j)).toMatch(/e_fenn\b/);
  }, 120000);

  it('the street is a pedestrian: it is quicker, and it forfeits the Wish', async () => {
    const j = await start('arrive', 'enter', 'scout', 'prepare', 'backToGable', 'flag');
    await j.play('To Thackrow market', 'To the Minster yard');
    expect(j.holds('grounded', 'party')).toBe(true);
    await j.play('To the Minster leads', 'To the top of the spire');
    expect(j.holds('raceWon', 'party')).toBe(false);
    await j.play('=190');
    expect(reached(j)).toMatch(/e_grounded/);
  }, 180000);

  it('the attic, once open, is a way across that spares the Gap', async () => {
    const j = await start('arrive', 'scout', 'backToMarket', 'learnAbel', 'winFenn');
    await j.play('Out to Thackrow market', 'To the tithe barn gable', "To the tanners' slope", 'To the roof-garden');
    expect(j.takes("To Mistress Hollin's attic")).toBe(true);
  }, 180000);

  it('and a failed hurdle after reconciling loses the Race to Fenn: the slack is gone', async () => {
    const j = await start('arrive', 'enter', 'scout', 'prepare', 'backToMarket', 'learnAbel', 'winFenn');
    await j.play('Out to Thackrow market', 'To the tithe barn gable', '=168');
    await j.play("To the tanners' slope", 'Go round the long way by the gutter-lead');
    expect(reached(j)).toMatch(/e_fenn_door/);
  }, 180000);

  const helpFenn = async () => {
    const j = await start('arrive', 'enter', 'scout', 'prepare', 'backToGable', 'flag');
    await clearSlope(j);
    await j.play('To the roof-garden');
    expect(j.at('fenn')).toBe('ridgerace__bee_terrace');
    j.roll('pass');
    await j.play('Talk Fenn over the Gap');
    expect(j.holds('fennHelped', 'party')).toBe(true);
    return j;
  };
  it('Fenn stands frozen at the Gap in a running Race; helping him costs three watches, and the Race is won by a hair', async () => {
    const j = await helpFenn();
    await j.play('To the Minster leads', 'To the top of the spire');
    expect(j.holds('raceWon', 'party')).toBe(true);
    expect(j.watch()).toBeLessThan(j.measure('fennAt', 'onSlopeMark'));
  }, 180000);

  it('the winner who helped him may give him the Wish, and he asks for the door', async () => {
    const j = await helpFenn();
    await j.play('To the Minster leads', 'To the top of the spire', 'Give the Wish to Fenn');
    expect(reached(j)).toMatch(/e_fenn_given/);
    expect(j.holds('state', 'shutter', 'open')).toBe(true);
  }, 180000);

  it('a helped Fenn who wins asks for the door himself: What Fenn Asked', async () => {
    const j = await helpFenn();
    await j.play('=190');
    expect(reached(j)).toMatch(/e_fenn_helped/);
    expect(j.holds('state', 'shutter', 'open')).toBe(true);
  }, 180000);

  it('reconciling is a cost to the runner: Fenn is quicker, the attic is quicker still', async () => {
    const j = await start('arrive', 'enter', 'scout', 'prepare', 'backToMarket', 'learnAbel', 'winFenn');
    await j.play('Out to Thackrow market', 'To the tithe barn gable', '=168');
    await clearSlope(j);
    await j.play('To the roof-garden');
    await j.play("To Mistress Hollin's attic", 'To the Minster leads', 'To the top of the spire');
    expect(j.holds('raceWon', 'party')).toBe(true);
    expect(j.watch()).toBeLessThan(174);
  }, 180000);
});
