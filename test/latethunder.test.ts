import { describe, expect, it } from 'bun:test';
import { Journey } from '../src/session/journey';
import { KyrLint } from '../src/cli/kyr-lint';
import steps from './fixtures/latethunder/journey.json';

// The Late Thunder, played by the labels a player sees: a thunder eleven years late walks down the Long Field, and
// reaches Brattle green on the third evening. Each ending is a journey of its own.
describe("The Late Thunder", () => {
  const campaign = 'data/campaigns/latethunder.campaign.json';
  const start = async () => Journey.start(campaign, "latethunder");
  const lt = (id: string) => 'latethunder__' + id;
  const reached = (j: Journey, e: string) => j.holds('reached', lt(e));
  const knows = (j: Journey, f: string) => j.holds('knows', 'party', lt(f));

  it('lints clean', async () => {
    expect((await KyrLint.campaign(campaign)).filter(f => f.level === 'error')).toEqual([]);
  }, 60000);

  it('is played from the road to the green, where a woman sits with her back to the village', async () => {
    const j = await start();
    await j.play(...steps.arrive);
    expect(j.at('party')).toBe(lt('green'));
    expect(j.page).toContain('Gert Mirelow');
  }, 60000);

  it('hears a girl laughing at the edge of the front, and only then does Drice say what he hears', async () => {
    const j = await start();
    await j.play(...steps.arrive, ...steps.field);
    expect(j.offers('Tell Drice you have listened')).toBe(false);
    await j.play('Listen at it');
    expect(knows(j, 'laugh_known')).toBe(true);
    await j.play('Tell Drice you have listened');
    expect(knows(j, 'words_known')).toBe(true);
    expect(j.holds('driceSpoke', 'party')).toBe(true);
  }, 60000);

  it('shows the girl in the standing light at the top of the Rise', async () => {
    const j = await start();
    await j.play(...steps.arrive, ...steps.field, 'To the Hanging Oak');
    expect(j.page).toContain('a girl hangs in the climb');
    expect(knows(j, 'bease_held')).toBe(true);
  }, 60000);

  it('answers the thunder: Drice tells his mother, she calls, and Bease comes down', async () => {
    const j = await start();
    await j.play(...steps.arrive, ...steps.field, 'Listen at it', 'Tell Drice you have listened', 'To Brattle green', 'Talk to Gert', 'Tell Gert, with Drice', "Into Ashgrove's mill", 'Talk to Evert', 'Tell Evert what is in the edge', 'Out to Brattle green');
    expect(j.holds('gertWilling', 'party')).toBe(true);
    expect(j.holds('evertStopped', 'party')).toBe(true);
    await j.play('=day 3 16:00');
    expect(j.offers('Stand with Gert at the edge of the green')).toBe(true);
    await j.play('Stand with Gert at the edge of the green');
    expect(reached(j, 'tea_on')).toBe(true);
    expect(j.page).toContain('Did I miss it?');
    expect(j.at('bease')).toBe(lt('green'));
  }, 120000);

  it('answers the thunder too when the company has stood in the front itself and talks Gert round', async () => {
    const j = await start();
    await j.play(...steps.arrive, ...steps.field);
    j.roll('pass');
    await j.play('Step a yard into the front');
    expect(knows(j, 'words_known')).toBe(true);
    expect(j.holds('driceSpoke', 'party')).toBe(false);
    j.roll('pass');
    await j.play('To Brattle green', 'Talk to Gert', 'Tell Gert that you have stood');
    expect(j.holds('gertWilling', 'party')).toBe(true);
    await j.play('=day 3 16:00', 'To the Long Field', 'Haul the wool-wall down', 'To Brattle green', 'Stand with Gert at the edge of the green');
    expect(reached(j, 'tea_on')).toBe(true);
  }, 120000);

  it('rings the thunder into the bell once Hawin has been shown its face; the Ash takes the bell unless Maugh is told', async () => {
    const j = await start();
    await j.play(...steps.arrive, ...steps.field, 'Listen at it', 'To Brattle green', "Into St Merewen's belfry", 'Talk to Hawin', 'Ask Hawin about the bell', 'Ask Hawin to ring Great Tuesday', 'Out to Brattle green', "Into Ashgrove's mill", 'Talk to Evert', 'Tell Evert what is in the edge', 'Out to Brattle green');
    expect(j.holds('hawinWilling', 'party')).toBe(true);
    await j.play('=day 3 16:00', "Into St Merewen's belfry");
    expect(j.offers('Cut the sack from Great Tuesday')).toBe(true);
    await j.play('Cut the sack from Great Tuesday');
    expect(reached(j, 'bell_taken')).toBe(true);
    expect(j.at('bease')).toBe(lt('green'));
  }, 120000);

  it('refuses to ring until Hawin has been told what is in the thunder', async () => {
    const j = await start();
    await j.play(...steps.arrive, 'Into St Merewen\'s belfry', 'Talk to Hawin', 'Ask Hawin about the bell', 'Ask Hawin to ring Great Tuesday');
    expect(j.holds('hawinWilling', 'party')).toBe(false);
    expect(j.page).toContain('face of');
  }, 60000);

  it('keeps the bell from the Ash when Maugh has been told it is a girl', async () => {
    const j = await start();
    await j.play(...steps.arrive, ...steps.field, 'Listen at it', 'Tell Drice you have listened', 'To Brattle green', 'Talk to Maugh', 'Tell Maugh what the thunder is');
    expect(j.holds('maughSatisfied', 'party')).toBe(true);
    await j.play("Into St Merewen's belfry", 'Talk to Hawin', 'Ask Hawin about the bell', 'Ask Hawin to ring Great Tuesday', 'Out to Brattle green', "Into Ashgrove's mill", 'Talk to Evert', 'Tell Evert what is in the edge', 'Out to Brattle green', '=day 3 16:00', "Into St Merewen's belfry", 'Cut the sack from Great Tuesday');
    expect(reached(j, 'bell_kept')).toBe(true);
  }, 120000);

  it('raises Evert\'s wool by the third noon, and the wall holds the thunder at dusk with the girl still in the light', async () => {
    const j = await start();
    await j.play(...steps.arrive, '=day 3 13:00');
    expect(j.holds('state', lt('wall'), lt('built'))).toBe(true);
    await j.play('=day 3 19:00');
    expect(reached(j, 'walled')).toBe(true);
    expect(j.holds('freed', 'party')).toBe(false);
  }, 120000);

  it('leaves the wool in the mill when Evert has his doubts and someone has promised to answer', async () => {
    const j = await start();
    await j.play(...steps.arrive, ...steps.field, 'Listen at it', 'Tell Drice you have listened', 'To Brattle green', 'Talk to Gert', 'Tell Gert, with Drice', "Into Ashgrove's mill", 'Talk to Evert', 'Tell Evert what is in the edge');
    expect(j.holds('evertStopped', 'party')).toBe(true);
    await j.play('=day 3 13:00');
    expect(j.holds('state', lt('wall'), lt('built'))).toBe(false);
  }, 120000);

  it('lets it break on the village, with the girl freed, when nothing is done and the wool is pulled down', async () => {
    const j = await start();
    await j.play(...steps.arrive, '=day 3 13:00', 'To the Long Field', 'Haul the wool-wall down', '=day 4 00:00');
    expect(reached(j, 'arrived')).toBe(true);
    expect(j.at('bease')).toBe(lt('green'));
  }, 120000);
});
