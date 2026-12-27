import { describe, expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { Tiny } from '../support/tiny';
import { PlaySession } from '../../src/session/play-session';
import { Journey } from '../../src/session/journey';
import { ScreenModel } from '../../src/ui/screen-model';

// BX-01's separation proof (BRIEF §5D, §11.6): a non-Westernesse scenario through the platform's public lifecycle.
// Thornfield Allotment Society's annual meeting (test/fixtures/boundary/allotment.kyr): money in pounds, not gold; a
// plot-holder of no adventuring calling, carrying only what the campaign gives; no night of Imbar's, no canon, no
// fight; conversation that moves votes, and a vote. Installed, a life made, its frame drawn and acted on by the words
// a player sees, its receipts kept, saved and taken up again to the same game; and without the petition read, the
// motion carries.
const kyr = readFileSync(join(import.meta.dir, '../fixtures/boundary/allotment.kyr'), 'utf8');
// On the shared rules' kernel alone (BX-02; its horizon names no package, OR-407): places and ways, people and talk,
// and what is known; nothing of a fight's, of care, belongings, trade or rule over places.
const start = () => Tiny.start(kyr, { own: true, currency: 'pound', night: 'none', horizon: [],
  party: [{ name: 'Robin Ashe', raceId: 'human', classId: 'commoner', outfit: 'own' }] });
// The committee talked round, up to the vote: subs paid, the petition read, the chair won.
const canvassed = ['To the plots', 'Talk to Stan Mullery', 'Ask Stan Mullery about plot 14', 'Take your leave',
  'To the society\'s hut', 'Talk to Derek Hales', 'Pay Derek Hales your subs', 'Take your leave', 'Talk to Joan Pryor',
  'Ask Joan Pryor to read the spring petition', 'Take your leave', 'Talk to Pauline Okonjo',
  'Tell Pauline Okonjo what the plot is worth', 'Take your leave'], vote = 'Ask the chair to put the motion to a vote';
const labels = (t: Tiny) => t.journey.choices().map(c => c.label);

describe('the allotment society, on the platform alone', () => {
  it('installs no canon, and makes its plot-holder of no calling, carrying nothing it was not given', async () => {
    const t = await start();
    expect(t.campaign.installed).toEqual(['t']);
    const canon = /^(imbar|dun_ri)$|^plane_(fire|water|air|earth)/;
    expect(t.campaign.module.entities.map(e => e.id).filter(id => canon.test(id))).toEqual([]);
    expect(t.campaign.readout.creatures.find(c => c.name === 'Robin Ashe')?.classId).toBe('commoner');
    expect(labels(t).filter(l => /torch|candle|pole|battleaxe|mail|attack|fight/i.test(l))).toEqual([]);
    expect(labels(t).filter(l => /dark|night/i.test(l))).toEqual([]);
    // Nothing of a fight (OR-1580), care, belongings or rule over places installed under its talk.
    expect(t.campaign.module.actions.map(a => a.id)
      .filter(id => /^(attack|assail|yield|take_item|eat|rest|buy|sell)/.test(id)))
      .toEqual([]);
    expect(t.campaign.module.actions.length).toBeLessThan(40);
  });
  it('is played by talk and a vote to its end, its receipts kept, saved and taken up again as it was', async () => {
    const t = await start();
    await t.play('To the plots', 'Talk to Stan Mullery', 'Ask Stan Mullery about plot 14', 'Take your leave',
      'To the society\'s hut', 'Talk to Derek Hales', 'Pay Derek Hales your subs', 'Take your leave');
    expect(t.journey.measure('quantity', 'party', 'gold')).toBe(8);
    await t.play('Talk to Joan Pryor', 'Ask Joan Pryor to read the spring petition', 'Take your leave',
      'Talk to Pauline Okonjo', 'Tell Pauline Okonjo what the plot is worth', 'Take your leave');
    expect(t.journey.measure('votes', 'party')).toBe(3);
    const s = t.journey.session, saved = JSON.stringify(s.checkpoint()), receipts = s.receipts.length;
    expect(receipts).toBeGreaterThan(10);
    expect(s.receipts.every(r => r.outcome !== 'undone')).toBe(true);
    // Taken up again from what was kept, it is the same game, and goes on to the vote.
    const again = PlaySession.resume(JSON.parse(saved));
    expect(again.canonical()).toBe(s.canonical());
    await t.play('Ask the chair to put the motion to a vote');
    expect([t.journey.holds('t__motionDefeated', 'party'), t.journey.holds('t__motionCarried', 'party')])
      .toEqual([true, false]);
  });
  it('carries the motion where no one was talked round', async () => {
    const t = await start();
    await t.play('To the plots', 'To the society\'s hut', 'Talk to Derek Hales', 'Pay Derek Hales your subs',
      'Take your leave', 'Ask the chair to put the motion to a vote');
    expect([t.journey.holds('t__motionDefeated', 'party'), t.journey.holds('t__motionCarried', 'party')])
      .toEqual([false, true]);
  });
  // The runtime-to-player contract's lifecycle on a world without the canon (OR-10374): taken up again, it is played
  // on by the resumed session and no other; played again from its steps, it is the same game; and its objective is
  // followed as a command and read off the session's own frame.
  it('is played on by the session taken up again, to the same game as the one never put down', async () => {
    const t = await start();
    await t.play(...canvassed);
    const again = Journey.of(PlaySession.resume(JSON.parse(JSON.stringify(t.session.checkpoint()))), true);
    const kept = t.session.transcript.steps.length, offered = labels(t);
    expect(again.choices().map(c => c.label)).toEqual(offered);
    await again.play(vote);
    expect([again.holds('t__motionDefeated', 'party'), t.journey.holds('t__motionDefeated', 'party')])
      .toEqual([true, false]);
    // Its receipt is the resumed session's own, its step after those it was resumed with.
    expect(again.session.receipts.map(r => r.outcome)).toEqual(['success']);
    expect(again.session.transcript.steps).toHaveLength(kept + 1);
    await t.play(vote);
    expect(again.session.canonical()).toBe(t.session.canonical());
  });
  it('is the same game played again from its steps, a step\'s record that differs refused', async () => {
    const t = await start();
    await t.play(...canvassed, vote);
    const { steps } = t.session.transcript, again = await start();
    expect(steps.every(s => s.digest)).toBe(true);
    await again.session.replay(steps);
    expect(again.session.canonical()).toBe(t.session.canonical());
    const other = await start();
    await expect(other.session.replay([{ ...steps[0]!, digest: 'another' }, ...steps.slice(1)]))
      .rejects.toThrow('The replay came out otherwise');
  });
  it('has its objective followed by a command, led by, kept through a resume, and gone once it is met', async () => {
    const t = await start(), aim = 't__keep';
    const read = (s: PlaySession) => ScreenModel.of(s.framed()).aims?.find(a => a.id === aim);
    expect(read(t.session)).toMatchObject({ text: 'Keep plot 14 from being sold at tonight\'s meeting.' });
    expect(read(t.session)?.followed).toBeUndefined();
    expect(t.gold).toEqual([]);
    const before = t.world, done = await t.session.command({ key: `follow:${aim}` });
    expect([done.receipt?.outcome, done.step?.command, t.world === before]).toEqual(['success', `follow:${aim}`, true]);
    expect(ScreenModel.of(done.projection()).aims?.find(a => a.id === aim)?.followed).toBe(true);
    // At the plots, the one who knows of the petition is the step, since the votes want it read (OR-11332: led straight
    // on, the hut was come to with nothing to say there, and the motion carried); and once he has told of it, from
    // where the hut is in reach, the page leads to it for the aim's sake, and to nothing else.
    await t.play('To the plots');
    expect(t.gold.map(g => [g.label, g.continues])).toEqual([['Talk to Stan Mullery', true]]);
    await t.play(...canvassed.slice(1, 4));
    expect(t.gold.map(g => [g.label, g.note, g.continues])).toEqual([['To the society\'s hut', 'your aim', true]]);
    const again = PlaySession.resume(JSON.parse(JSON.stringify(t.session.checkpoint())));
    expect(read(again)?.followed).toBe(true);
    await t.play(...canvassed.slice(4), vote);
    expect(read(t.session)).toBeUndefined();
    await expect(t.session.command({ key: `follow:${aim}` })).rejects.toThrow(`No aim ${aim} is held`);
  });
});
