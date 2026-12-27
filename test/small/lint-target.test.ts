import { describe, expect, it } from 'bun:test';
import { existsSync, readdirSync } from 'node:fs';
import { LintTarget } from '../../src/cli/lint-target';

// `kyrie lint` had taken any file for a campaign, and answered a .kyr with a JSON parse error and a missing one with
// the system's own words (The Bumping at Fendley's friction, OR-12296).
describe('what lint is asked of', () => {
  it('is an adventure\'s campaign, asked by its id or by any file of it', () => {
    const id = readdirSync('data/adventures').find(a => existsSync(`data/campaigns/${a}.campaign.json`))!;
    const own = `data/campaigns/${id}.campaign.json`, folder = `data/adventures/${id}`;
    for (const asked of [id, folder, `${folder}/module.json`, own]) {
      expect([asked, LintTarget.of(asked)]).toEqual([asked, own]);
    }
  });
  it('is never one file of a module: refused, with what reads it', () => {
    expect(() => LintTarget.of('data/rules/core.kyr')).toThrow(/^data\/rules\/core\.kyr: one file of a module.*--world s0/);
    expect(() => LintTarget.of('nosuch.json')).toThrow('nosuch.json: there is no such file');
  });
  it('is a file of templates as it stands', () => {
    expect(LintTarget.of('data/generation/works/renewal.kyrt')).toBe('data/generation/works/renewal.kyrt');
  });
  it('gives play a campaign by its adventure\'s id, and nothing for any other word', () => {
    expect(LintTarget.campaign('tethys')).toEndWith('/tethys.campaign.json');
    expect([LintTarget.campaign('nosuch'), LintTarget.campaign('data/x.json'), LintTarget.campaign()])
      .toEqual([undefined, undefined, undefined]);
  });
});
