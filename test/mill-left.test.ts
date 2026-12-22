import { describe, expect, it } from 'bun:test';
import { PlayTool } from '../src/cli/play-tool';
import { Undertakings } from '../src/presentation/undertakings';
import { Processes } from '../src/process';
import { Pursuit } from '../src/session/pursuit';
import type { Journey } from '../src/session/journey';
import { Glanced } from './support/glanced';
import { armed, rolled } from './support/mill-journey';

// One undertaking, from its declaration in the oubliette's script to what the player follows (OR-10480): the mill at
// the ford, got out of with Morrow still in it, is left and not over. It stands as an aim of the company's, which taken
// up leads back there, and is met by putting him out; its history is the situation's, across both visits. Whole lives.
const left = 'oubliette__mill_held_left', road = 'exit:region__s1_oubliette_yard';
const out = async (check: 'pass' | 'fail'): Promise<Journey> => {
  const { journey: j } = await PlayTool.start(PlayTool.parse(['--world', 's0', '--as', 'human/warrior/Aud',
    '--opening', 'oubliette']));
  await armed(j);
  expect(Processes.held(j.campaign).some(p => p.id === left)).toBe(false);
  await rolled(j, check, 'Slip out through the wheel-slot to the ford');
  expect(Undertakings.held(j.campaign).find(o => o.id === left)?.text).toMatch(/^Captain Morrow still holds the mill/);
  Pursuit.follow(j.campaign, left);
  return j;
};
const mill = (j: Journey) => Processes.find(j.campaign, left)!;
describe('the mill at the ford, left with Morrow in it', () => {
  it('is gone back to by the one who slipped out, and is done with when he is tricked out of the yard', async () => {
    const j = await out('pass');
    expect([mill(j).kind, mill(j).phase]).toEqual(['situation', 'left']);
    expect(Glanced.of(j.session).glance.following).toContain(road);
    await j.play('To the mill yard');
    await rolled(j, 'pass', 'Tell Morrow the silver lies in the toll-pit');
    expect(j.holds('holds', 'oubliette__captain', 'region__s1_oubliette_yard')).toBe(false);
    expect(Processes.held(j.campaign).some(p => p.id === left)).toBe(false);
    const moved = mill(j).history.flatMap(h => h.moved);
    expect(moved.some(m => m.to === 'left')).toBe(true);
    expect(moved.at(-1)!.from).toBe('left');
  }, 60000);
  it('is shut by day to the one caught and warned off, and open by night', async () => {
    const j = await out('fail'), back = () => j.choices().some(c => c.label.startsWith('To the mill yard'));
    expect([j.holds('dark'), back()]).toEqual([false, false]);
    for (let n = 0; n < 100 && !j.holds('dark'); n++) { await j.play('Wait a while'); }
    expect([j.holds('dark'), back()]).toEqual([true, true]);
    expect(Glanced.of(j.session).glance.acts.find(a => a.continues)?.choice ?? '').toContain('oubliette_yard');
  }, 60000);
});
