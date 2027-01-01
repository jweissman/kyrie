import { describe, expect, it } from 'bun:test';
import { PlayTool } from '../src/cli/play-tool';
import { Undertakings } from '../src/presentation/undertakings';
import { Called } from './support/called';

// A notice gives leads, not aims (HP-01, the maturity track's step L): reading the well-post's notice had made each
// job on it a held aim at once, three new aims from one look. Now the notice is a lead in the Notes, the jobs said on
// it by name, and a job is an aim only when the one who gives it is asked. To a company that holds no aim, one comes of
// reading it, till a first job is taken: whom to ask, and where (OR-12910; it had stood on the green with nothing led
// to); a company that has its own keeps to it (the owner, 18 November, OR-74; test/stories-apart, test/wanderer-work).
// Each giver's question is offered without the notice, so every job can still be found.
describe('the notice on the well-post', () => {
  it('teaches leads, and asking a giver makes that job an aim', async () => {
    const { journey: j } = await PlayTool.start(PlayTool.parse(['--world', 'a1', '--as', 'human/warrior/Aud']));
    const held = () => Undertakings.held(j.campaign).map(o => o.id);
    // Re-pinned on purpose: OR-8722's rename in the library's Common (Lowmouth is Riverview).
    await j.step('To the landing at Riverview');
    const before = held();
    await j.step('Read the notice');
    expect(before).not.toEqual([]);
    expect(held()).toEqual(before);
    expect(j.screen().knowledge.map(k => k.text))
      .toContainEqual(expect.stringMatching(/^A notice on the post by the well/));
    for (const step of ['To {merchant}\'s salt-house', 'Talk to {merchant}', 'Ask {merchant} about the rats']) {
      await j.step(Called.town(j).say(step));
    }
    expect(held().filter(id => !before.includes(id))).toEqual(['region__s1_u_rats_job_aim']);
    // Every job's question waits on the notice, or on the trouble seen for oneself (OR-370: the first town's jobs
    // uncovered, not handed out; it had been asked of its giver by anyone who walked in).
    const asks = j.campaign.module.actions.filter(a => /_u_\w+_job_ask$/.test(a.id));
    expect(asks.length).toBeGreaterThanOrEqual(3);
    for (const a of asks) { expect(JSON.stringify(a.requires)).toContain('_u_notice'); }
  }, 120000);
});
