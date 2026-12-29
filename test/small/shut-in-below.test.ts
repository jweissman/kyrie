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
  // worked before it. It goes by no climb that asks for a rope, either way.
  static shut(purpose: DeepPurpose, { levels, links }: DeepLayout, worked: boolean): string[] {
    const wet = new Set(worked ? [] : levels.filter(l => l.flooded).flatMap(l => l.rooms.map(r => r.id)));
    const ways = links.filter(l => !l.needs && (worked || l.mechanism !== 'seal') && (l.between || !wet.has(l.a))).flatMap(l => {
      const geared = !worked && l.mechanism === 'winch', up = !l.oneWay && (!geared || !!purpose.mechanisms?.winch?.lift);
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
const words = DeepPurposes.all.water!.mechanisms!.winch!;
const works = `
  Place town "Holm" is settlement.
  Place yard "the yard" is room within town outdoors.
  Place works "the cisterns" is site.
  Place mouth "the doorway" is room within works outdoors.
  Place head "the head of the stair" is room within works indoors.
  Place foot "the foot of the stair" is room within works indoors.
  Place pillars "the colonnade" is room within works indoors.
  Place pipes "the pipe gallery" is room within works indoors.
  Passage track "the track" is path between yard and mouth.
  Passage hall "the hall" is path between mouth and head.
  Passage drop "the great pipe" is shaft between mouth and pipes one way.
  Passage conduit "the conduit" is path between foot and pillars.
  Passage walk "the walkway" is path between pillars and pipes.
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
        return [false, true].flatMap(worked => Below.shut(purpose, layout, worked).map(room => `${art} ${k}: ${room}`));
      }))).toEqual([]);
  });
  it('the gate is led to and worked from below, and the company comes up by it', async () => {
    const said = { ...words, lift: `"${words.lift}"`, lifted: `"${words.lifted}"`, ...Below.winch, name: 'the stair behind the bronze gate', minutes: '3' };
    const gate = ['winch', 'winchbelow'].flatMap(s => KyrTemplates.group(KyrTemplates.parse(mechanisms), s, said as never, 'shut in'));
    const t = (await Tiny.start(`${works}\n${gate.join('\n').replaceAll('t__', '')}`,
      { horizon: ['services', 'inhabitants', 'probing'], party: [{ name: 'Osric', raceId: 'human', classId: 'cleric' }] })).follow('ask');
    await t.perform('go(t__drop,t__pipes)');
    const pressed: string[] = [];
    for (let i = 0; i < 8 && t.where() !== 't__head'; i++) {
      const first = t.look(true).glance.offer!.primary[0]!;
      pressed.push(first.label);
      await t.perform(first.command!);
    }
    expect(pressed).toEqual(['To the colonnade', 'To the foot of the stair', words.lift!, 'To the head of the stair']);
  });
});
