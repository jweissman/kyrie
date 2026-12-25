import { describe, expect, it } from 'bun:test';
import { Processes } from '../../src/process';
import { Tiny } from '../support/tiny';

// Which way an act goes for an aim, and not only what it touches (Bearing; OR-11125, OR-11256): a bard's page had led
// her to put her sister's pin back in the casket she had it from, and to take it out again, each a step of the aim.
const yard = `Place hall "the hall" is room at 0, 0 indoors. Place yard "the yard" is room at 1, 0 outdoors.
  Passage door "the yard door" is door between hall and yard.
  Company party "You" of 1 at hall.
  Entity pin: entity "the pin". Entity casket: entity "the casket".
  Relation held(entity). Relation inside(entity, entity). Relation shown(group). Measure nails(group).
  Initially Assert inside(pin, casket). Initially Set nails(party) to 1.
  Action take(actor: group) "Take the pin out" { Requires inside(pin, casket).
    On success { Retract inside(pin, casket). Assert held(pin). } }
  Action put(actor: group) "Put the pin in" { Requires held(pin).
    On success { Retract held(pin). Assert inside(pin, casket). } }
  Rule home when held(pin) and at(party, yard) { Assert shown(party). }
  Objective bring when not shown(party) toward yard "Bring the pin home.".
  Action draw(actor: group) "Draw a nail" { Requires at(actor, hall). On success { Increase nails(actor) by 1. } }
  Action drive(actor: group) "Drive a nail" { Requires nails(actor) >= 1. On success { Decrease nails(actor) by 1. } }
  Objective gather when nails(party) < 4 toward hall "Gather four nails.".
  Goal false.`;
const steps = (t: Tiny, aim: string) => {
  const p = Processes.find(t.campaign, aim)!;
  return [t.campaign.offered().filter(a => p.advancedBy(a)).map(a => a.schema ?? a.id),
    [...p.advancesBy].filter(a => a.startsWith('t__'))];
};
describe('the way an aim wants a thing', () => {
  it('is on: what it was got from is where it is taken out of, never where it is put back', async () => {
    const t = await Tiny.start(yard, { horizon: [] });
    expect(steps(t, 't__bring')).toEqual([['t__take'], ['t__take']]);
    await t.play('Take the pin out');
    expect(steps(t, 't__bring')).toEqual([[], ['t__take']]);
  });
  it('is more, where it is counted: one gathered, never one spent', async () => {
    const t = await Tiny.start(yard, { horizon: [] });
    expect(steps(t, 't__gather')).toEqual([['t__draw'], ['t__draw']]);
  });
});
