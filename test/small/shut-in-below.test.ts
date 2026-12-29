import { describe, expect, it } from 'bun:test';
import { DeepBelow } from '../../src/world/deep/deep-below';
import { DeepLayouts, type DeepLayout } from '../../src/world/deep/deep-layout';
import { DeepPurposes, type DeepPurpose } from '../../src/world/deep/deep-purposes';
import { KyrTemplates } from '../../src/world/kyr-template';
import mechanisms from '../../data/generation/deep/mechanisms.kyrt' with { type: 'text' };
import { Tiny } from '../support/tiny';

// Down a way with no way back, a company with no rope and no climber is shut in nowhere (OR-13496). Pufopude's cleric
// was led down the great pipe of the cisterns to the level below the bronze gate, whose wheel is above it, and the gap
// over it wants climbing: some twenty-five presses went to and fro between three rooms, and no press could have
// brought them out.
class Below {
  // The rooms a company with no gear and no trade can come down to and not come back up from: the works as they are
  // found, no seal broken, the drowned ways under water and the winch's gate worked from below alone; or all of them
  // worked before it. It goes by no climb that asks for a rope, either way; or, climber or rope lost below (lost), it
  // has gone down by them, and comes up only where anybody can make a way (OR-13530).
  static shut(purpose: DeepPurpose, { levels, links }: DeepLayout, worked: boolean, lost: boolean): string[] {
    const wet = new Set(worked ? [] : levels.filter(l => l.flooded).flatMap(l => l.rooms.map(r => r.id)));
    const ways = links.filter(l => (lost || !l.needs) && (worked || l.mechanism !== 'seal') && (l.between || !wet.has(l.a))).flatMap(l => {
      const geared = !worked && l.mechanism === 'winch', { winch, holds } = purpose.mechanisms ?? {};
      const up = !l.oneWay && (!geared || !!winch?.lift) && (!l.needs || !!holds);
      return [...geared ? [] : [[l.a, l.b]], ...up ? [[l.b, l.a]] : []];
    });
    const from = (edges: string[][]) => {
      const met = new Set([levels[0]!.rooms[0]!.id]);
      for (const at of met) { for (const [a, b] of edges) { if (a === at) { met.add(b!); } } }
      return met;
    };
    const back = from(ways.map(([a, b]) => [b!, a!]));
    return [...from(ways)].filter(id => !back.has(id));
  }
  static readonly winch = { id: 't__stair', a: 't__head', b: 't__foot', gear: 't__wheel' };
}
const { winch, holds } = DeepPurposes.all.water!.mechanisms! as Required<DeepPurpose['mechanisms'] & object>;
const words = winch as Required<typeof winch>;
const works = `
  Place town "Holm" is settlement.
  Place yard "the yard" is room within town outdoors.
  Place works "the cisterns" is site.
  Place mouth "the doorway" is room within works outdoors.
  Place head "the head of the stair" is room within works indoors.
  Place foot "the foot of the stair" is room within works indoors.
  Place pillars "the colonnade" is room within works indoors.
  Place pipes "the pipe gallery" is room within works indoors.
  Place shore "the shore" is room within works indoors.
  Passage track "the track" is path between yard and mouth.
  Passage hall "the hall" is path between mouth and head.
  Passage drop "the great pipe" is shaft between mouth and shore one way.
  Passage conduit "the conduit" is path between foot and pillars.
  Passage walk "the walkway" is path between pillars and pipes.
  Passage wall "the steps in the wall" is climb between pipes and shore taking 6 minutes needing climbing or rope.
  Company party "You" of 1 at mouth.
  Person carter "Cedric" at yard { Peaceable. Role "the carter". }
  Relation told(group). Relation securedBy(entity, place). Relation secureWhen(entity, condition).
  Objective ask when not told(party) toward carter "Ask Cedric about the bucket of mud.".
  Goal false.`;
describe('down a way with no way back', () => {
  it('every deep site drawn has a way up again that asks for no gear', () => {
    const keys = Array.from({ length: 6 }, (_, i) => `k${i}`);
    expect(Object.entries(DeepPurposes.all).flatMap(([art, p]) =>
      keys.flatMap(k => {
        const purpose = DeepBelow.extend(p, k), layout = DeepLayouts.make(purpose, 'site', k);
        return [false, true].flatMap(worked => [false, true].flatMap(lost =>
          Below.shut(purpose, layout, worked, lost).map(room => `${art} ${k}: ${room}`)));
      }))).toEqual([]);
  });
  it('a way up the wall is made and the gate is worked, each from below by anybody, and both are led to', async () => {
    const q = JSON.stringify, params = { ...words, lift: q(words.lift), lifted: q(words.lifted), ...Below.winch,
      name: 'the stair behind the bronze gate', minutes: '3' };
    const wall = { ...holds, id: 't__wall', a: 't__pipes', b: 't__shore', make: q(holds.make), made: q(holds.made) };
    const made = [...['winch', 'winchbelow'].map(s => [s, params] as const), ['holds', wall] as const]
      .flatMap(([s, given]) => KyrTemplates.group(KyrTemplates.parse(mechanisms), s, given as never, 'shut in'));
    const t = (await Tiny.start(`${works}\n${made.join('\n').replaceAll('t__', '')}`,
      { horizon: ['services', 'inhabitants', 'probing'], party: [{ name: 'Osric', raceId: 'human', classId: 'cleric' }] })).follow('ask');
    await t.perform('go(t__drop,t__shore)');
    const pressed: string[] = [];
    for (let i = 0; i < 8 && t.where() !== 't__head'; i++) {
      const { command } = t.look(true).glance.offer!.primary[0]!;
      pressed.push(command!);
      await t.perform(command!);
    }
    expect(pressed).toEqual(['t__wall_cut(party,t__shore)', 'go(t__wall_holds,t__pipes)', 'go(t__walk,t__pillars)',
      'go(t__conduit,t__foot)', 't__stair_lift(party,t__foot)', 'go(t__stair,t__head)']);
  });
});
