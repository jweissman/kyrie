import { describe, expect, it } from 'bun:test';
import { Tiny } from '../../support/tiny';
import type { Battle } from '../../../src/battle';
import { PlaySession } from '../../../src/session/play-session';
import { Pressing } from '../../../src/pressing';
import { CombatModel } from '../../../src/ui/combat-model';
import { ChoiceList } from '../../../src/presentation/choice-list';
import { Played } from '../../support/played';

// Feature pins: see test/features/choice/consequence.pin.test.ts. Conflict › The banshees' fight turns (OR-1971; cold
// round F6, 28 November, on the deployed page: Ulf, a warrior alone, fought the hall of the bones' three swift banshees
// some 27 rounds, 24 of them "Let Ulf fight this turn", most of his blows missing and those landed half shrugged off.
// The engine had turned by the fourth round, the way out moved beside the blow for ten rounds; but the page never said
// why, the runner led with the fight's pace alone, and pressing on never stopped for it). The hall of the bones and its
// banshees as the reference dungeon lays them, on the inhabitants' horizon: each of the company's turns as the page's
// host frames it (CombatModel, ChoiceList.combat: the frame every client draws), fought by the company's own tactics as
// that key does. By the third round the fight says the blows barely bite and offers Flee among the ways out, saying
// why; pressed on, it stops there once, as it stops for a fall, and pressed on again it goes on.
const hall = `
  Place mound "the barrow under the beeches" is site.
  Place halls "the halls of the dead" is level within mound.
  Place bones "the hall of the bones" is room within halls.
  Person banshees "the swift banshees" at bones { Role "mourners who never stopped mourning". Species banshee.
    Aspect swift. Numbers 3. Level 1. Temperament savage. Lair bones. }
  Company party "You" of 1 at bones.
  Goal false.`;
const party = [{ name: 'Ulf', raceId: 'human', classId: 'warrior' }];
interface Turn { round: number; grind?: string; away: string[]; about?: string }
// The fight begun by its Attack, each of the company's turns read as the page frames it (and as pressing on reads it,
// where it is), then fought by the company's own tactics.
const fight = async (seed: string, pressed?: (battle: Battle) => void) => {
  const t = await Tiny.start(hall, { party, seed, horizon: ['inhabitants', 'canon'] });
  const turns: Turn[] = [];
  const attack = t.journey.choices().find(c => /^attack\(/.test(c.command))!.command;
  await Played.leg(t.session, attack, battle => {
    pressed?.(battle);
    const screen = CombatModel.build(battle, undefined, undefined, { quick: true });
    const away = ChoiceList.combat(screen).find(s => s.id === (screen.grind ? 'out' : 'away'))?.choices ?? [];
    turns.push({ round: screen.round, ...screen.grind ? { grind: screen.grind } : {}, away: away.map(c => c.id),
      ...away[0]?.about ? { about: away[0].about } : {} });
    return PlaySession.auto(battle);
  });
  return turns;
};
// Since their blows land as often as the SRD says (OR-11018) he is down by the sixth round in most: bones10 stands for
// bones3, a second that lasts. And since a turn nobody chose for spends no second wind, had once a day (OR-14105), he
// is down by the sixth in bones1 and bones2 too: bones16 and bones17, which last, stand for them.
const seeds = ['bones0', 'bones10', 'bones16', 'bones17'];
// A fight that lasts past its fourth round, where a turn can be said. Since the danger round of 5 December the
// banshees strike at the SRD's rate, and in some seeds they put a lone warrior down by the fifth round, before any
// grind: that fight is not a grind to tell, and is not counted (bones2 fell at the fifth, bones3 had no turn).
const lasting = (turns: Turn[]) => turns.length > 5 ? 1 : 0;
const words = 'Your blows barely bite them, and they keep most of their strength';

describe('Conflict › The banshees\' fight turns', () => {
  it('says by the third round that the blows barely bite, with Flee among the ways out, as the page frames it', async () => {
    let turned = 0, long = 0;
    for (const seed of seeds) {
      const turns = await fight(seed);
      long += lasting(turns);
      // Never before the third round of blows.
      expect(turns.filter(x => x.round < 3 && x.grind)).toEqual([]);
      const first = turns.find(x => x.grind);
      if (!first) { continue; }
      turned++;
      expect(first.grind).toStartWith(words);
      expect(first.away).toEqual(['ability:flee']);
      expect(first.about).toContain(words);
    }
    // The banshees shrug off the warrior's blows, or he misses them: the fight turns in most of those that last.
    expect(turned).toBeGreaterThanOrEqual(Math.max(2, long - 1));
  }, 60000);
  it('stops pressing on at the turn, once, and goes on when pressed on again', async () => {
    let stopped = 0, long = 0;
    for (const seed of seeds) {
      const pressing = new Pressing(), halts: string[] = [];
      // Pressed on from the start, as a fight foregone or "Press on to the end" is; handed back, pressed on again.
      long += lasting(await fight(seed, battle => {
        const halted = pressing.next(battle, true).halted;
        if (halted) { halts.push(halted); }
      }));
      const at = halts.filter(h => h.startsWith(words));
      expect(at.length).toBeLessThanOrEqual(1);
      stopped += at.length;
    }
    expect(stopped).toBeGreaterThanOrEqual(Math.max(2, long - 1));
  }, 60000);
});
