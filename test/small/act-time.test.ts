import { describe, expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import { ModuleParser, Transitions } from 'kyr-lang';
import { Tiny } from '../support/tiny';
import { ActionTime } from '../../src/time/action-time';
import { KyrTemplates } from '../../src/world/kyr-template';

// Time in Kyr (the language lane's brief, lang5-1201 item 3): an act's time and cost, said in Kyr (`Time 2.`, `Time 3
// minutes.`, `Time until hour 6.`, `Time travelTime(way).`, `Cost 4.`), are its transition's (Takes), carried through
// the IR both ways (Transitions.ofOperator and operator), and the host's clock reads them only from it
// (Transitions.takes: ActionTime, the planner's cost). The smallest proof on a first-hour act: the shrine-keeper's
// rite in the old woods (a Riddle, data/generation/town/woods.kyrt), whose recall takes a minute, says it on its
// transition and not on its offer, and spends that minute as the host plays it.
const timed = ModuleParser.parse(`Module t "t" {
  Kind way. Measure travelTime(way). Entity lane: way "the lane".
  Place yard "the yard" is room. Company party "You" of 1 at yard.
  Action wait(actor: group) "Wait" { Time 2. Cost 4. }
  Action look(actor: group) "Look" { Time 3 minutes. }
  Action sleep(actor: group) "Sleep" { Time until hour 6. }
  Action walk(actor: group, by: way) "Walk" { Time travelTime(by). }
  Goal false.
}`);
const woods = KyrTemplates.whole(readFileSync('data/generation/town/woods.kyrt', 'utf8')).split('\n');
const from = woods.findIndex(l => l.startsWith('  Entity {t}_rite_asks')), to = woods.findIndex(l => /^ {2}Riddle /.test(l));
const rite = woods.slice(from, woods.indexOf('  }', to) + 1).join('\n').replaceAll('{{t}_priest}', 'Mother Ash')
  .replaceAll('{t}_', '').replaceAll('{w}_', 'barrow_').replaceAll('{site}', 'the barrow');
const shrine = `Place shrine "the shrine" is room. Company party "You" of 1 at shrine.
  Person priest "Mother Ash" at shrine { Role "the shrine-keeper". Ancestry human. Peaceable. Pronouns she. }
  Place wood_stones "the fallen stones" is room.
  Entity wood_stones_known: fact "the stones". Entity barrow_named: fact "the barrow". Entity wood_door: fact "a door".
  Entity wood_mark: fact "a mark". Initially Assert established(wood_stones_known).
  Initially Assert knows(party, wood_stones_known).
  ${rite}`;
describe('an act\'s time, carried by its transition', () => {
  it('is said in Kyr and carried by the transition both ways', () => {
    const takes = Object.fromEntries(timed.actions.map(a => [a.id, Transitions.ofOperator(a).takes]));
    expect(takes).toEqual({ wait: { cost: 4, watches: 2 }, look: { cost: 1, watches: 1, minutes: 3 },
      sleep: { cost: 1, watches: 1, until: { hour: 6 } },
      walk: { cost: 1, watches: 1, duration: { kind: 'call', name: 'travelTime', args: ['by'] } } });
    for (const a of timed.actions) {
      const { cost, time, duration, minutes, until } = Transitions.operator(Transitions.ofOperator(a), { description: '' });
      expect({ cost, time, duration, minutes, until }).toEqual({ cost: a.cost, time: a.time, duration: a.duration,
        minutes: a.minutes, until: a.until });
    }
    // Given its way, the walk's time is that way's.
    expect(Transitions.specialized(Transitions.ofOperator(timed.actions[3]!), { by: 'lane' }).takes?.duration)
      .toEqual({ kind: 'call', name: 'travelTime', args: ['lane'] });
  });
  it('is the first hour\'s rite\'s: its recall takes a minute on its transition, and spends it as it is played', async () => {
    const t = await Tiny.start(shrine, { horizon: [] });
    const recall = t.campaign.module.actions.find(a => a.id === 't__rite_recall')!;
    expect(Transitions.ofOperator(recall).takes).toEqual({ cost: 1, watches: 1, minutes: 1 });
    await t.play('Talk to Mother Ash', 'what lies under the fallen stones');
    const act = t.campaign.operators.applicable(t.world, 'party').find(o => o.schema === recall.id)!;
    expect(ActionTime.minutes(act, t.world)).toBe(1);
    expect(ActionTime.of(act, t.world)).toBe(1);
    const minutes = () => t.campaign.tickState.current.minutes ?? 0, before = minutes();
    t.journey.roll('pass');
    await t.play('Think what is told of the makers');
    expect((minutes() - before + 10) % 10).toBe(1);
    expect(t.journey.holds('knows', 'party', 't__barrow_named')).toBe(true);
  }, 30000);
});
