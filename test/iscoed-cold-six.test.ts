import { describe, expect, it } from 'bun:test';
import { RunnerOffer } from '../src/cli/runner-offer';
import { readFileSync } from 'node:fs';
import { PlayTool } from '../src/cli/play-tool';
import { Runner, type Said } from '../src/cli/runner';
import { BeforeRooms } from './support/before-rooms';

// The sixth cold play of the golden route (mission-22/cold/cold-6-report.md), replayed with the keeper's corrected
// SRD strike bonuses: Wenna is paralysed and badly hurt. Each strike is named in the telling rather than collapsed into
// one generic hit. Whether she lives through it is a throw of the dice, and not held: she wins half of such fights (741
// of 1500 since a stat block's blow does a point at the least, 28 December; 780 before).
const lines = readFileSync('doc/architecture/mission-22/cold/cold-6-lines.txt', 'utf8').split('\n').filter(Boolean);
describe('the golden route, after the sixth cold play', () => {
  it('tells a fight the one who plays had no turn in, blow by blow', async () => {
    const { journey } = await PlayTool.start(PlayTool.parse(['--world', 'iscoed', '--as', 'human/warrior/Wenna']));
    const r = new Runner(BeforeRooms.set(journey.session));
    let last: Said | undefined;
    for (const line of lines) {
      if (/^\{"act":"attack\(region__s1_u_keeper\)"\}$/.test(line)) {
        const s = await r.ask(line);
        if ('error' in s) { throw new Error(s.error); }
        last = s;
        break;
      }
      await r.ask(line);
    }
    // Held through the exchanges, on guard or waiting, until the keeper's touch takes her turn: on the dice keyed by
    // who draws them (OR-6302) its first exchange is a bared tooth, not the touch, so the one read is the first she had
    // no turn in.
    const text = (s: Said) => s.scene.lines.join(' ');
    for (let n = 0; n < 12 && last!.moment === 'fight' && !text(last!).includes('You cannot move.'); n++) {
      const rows = [...last!.offer.primary, ...last!.offer.rest];
      const guard = ['fight:wait'].map(x => rows.find(o => o.id.startsWith(x))).find(Boolean);
      const s = await r.ask(JSON.stringify({ act: guard?.id ?? 'fight:auto' }));
      if ('error' in s) { throw new Error(s.error); }
      last = s;
    }
    const told = text(last!);
    expect(told).toContain('You cannot move.');
    expect(told).toContain('The claws of the keeper of the vault catch you');
  }, 240000);
  // CL-54, CL-55 and CL-56, by the play's own lines to the book read and the undercroft lit: talk says something and is
  // one step; the man with the black candle has a question; the dead man's clues make an aim; his book is read; and
  // the lettered flag is an aim only once it is seen.
  it('talks in one step, and makes aims of what is found once it is found', async () => {
    const { journey } = await PlayTool.start(PlayTool.parse(['--world', 'iscoed', '--as', 'human/warrior/Wenna']));
    const r = new Runner(BeforeRooms.set(journey.session)), at: (Said | undefined)[] = [];
    // The torch let burn out before the undercroft, as it had in the play: the rooms are two minutes apart, no longer
    // ten (OR-12235), and she had come into it with light to see the flag by.
    const played = [...lines.slice(0, 37), '{"act":"wait_hour"}', ...lines.slice(37, 39)];
    for (const line of played) { const s = await r.ask(line); at.push('error' in s ? undefined : s); }
    const text = (n: number) => at[n - 1]!.scene.lines.join(' '), aims = (n: number) => at[n - 1]!.aims?.map(a => a.text)
      .join(' ') ?? '';
    expect(text(10)).not.toContain('someone else');
    // Among the engine's four, after its own lead to follow the held drover's aim (the runner had dropped that row:
    // MT-18, every client the engine's four).
    expect(at[9]!.offer.primary.map(o => RunnerOffer.act(o))).toContain('drove__clerk_short_t');
    // His own words for the hour the drover is let out (OR-12343: they were written, and never could be said).
    expect(text(18)).toBe('Owain is at your side at once. ‘He’s out,’ he says, and grins.');
    expect(aims(24)).toContain('Find out where Joss Hatherly was the night he drowned.');
    // The man with the black candle's question is among the four as the ossuary is come into, while his warning stands
    // (the engaged frame: no talk to him first), so the play's own talk_to (line 31) is no longer offered.
    expect(at[29]!.offer.primary.map(o => RunnerOffer.act(o))).toContain('region__s1_u_raiser_who');
    expect(text(34)).toContain('the warding line is left out');
    expect(aims(39)).not.toContain('lettered');
    expect(aims(39)).not.toContain('Something is under the floor');
    expect(aims(40)).toContain('Something is under the floor');
    // And the letters are pressed only where they can be seen: not in the undercroft's pitch dark, once the candle is.
    const all = (n: number) => [...at[n - 1]!.offer.primary, ...at[n - 1]!.offer.rest].map(o => RunnerOffer.act(o));
    expect(all(39)).not.toContain('region__s1_u_flag_pressed(party,region__s1_u_undercroft)');
    expect(all(40)).toContain('region__s1_u_flag_pressed(party,region__s1_u_undercroft)');
    // CL-55: the receipt, then what is read in it, in its own capitals; not read out again on coming back; the body,
    // then what it says.
    const receipt = at[3]!.scene.lines;
    expect(receipt[0]).toStartWith('RECEIVED OF THE FOLK OF PORTHALEN,');
    expect(receipt[1]).toBe('The lead seal is a wheel and nothing more: no wing, no name, no year.');
    expect(text(14)).not.toContain('a wheel and nothing more');
    expect(at[23]!.scene.lines[0]).toStartWith('Under the cloth: Joss Hatherly');
  }, 240000);
});
