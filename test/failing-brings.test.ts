import { describe, expect, it } from 'bun:test';
import { ChoiceList, type Choice } from '../src/presentation/choice-list';
import { Tiny } from './support/tiny';

// A row whose failure may bring on a fight says so, and how hard a one, in the words a foe is judged by (OR-14109):
// whom the failure sets on the company, and who lets it be there no longer and warns it off.
const yard = (level: number, fails: string) => `
  Place yard "the yard" is room.
  Person men "the men of the yard" at yard { Role "carters". Ancestry human. Calling warrior. Numbers 3.
    Level ${level}. Temperament territorial. }
  Initially Assert tolerates(men, party).
  Action lift "Lift the corner of the sheet" at yard {
    Time 1 minute. Resolve check(actor, stealth, dc_fair).
    On failure { ${fails} }
    Result "It lifts.". Otherwise "It does not.". }
  Company party "You" of 1 at yard.
  Goal false.`;
const row = async (level: number, fails: string): Promise<Choice> => {
  const t = await Tiny.start(yard(level, fails), { party: [{ name: 'Aud', raceId: 'human', classId: 'thief' }],
    horizon: ['inhabitants', 'conflict'] });
  const leaves = (c: Choice): Choice[] => c.children?.flatMap(leaves) ?? [c];
  return ChoiceList.explore(t.screen).flatMap(s => s.choices).flatMap(leaves).find(c => c.label.startsWith('Lift'))!;
};
describe('a try that may bring on a fight', () => {
  it('says so, where they fall on the company at once', async () => {
    expect((await row(6, 'Assert assails(men, actor).')).fails).toBe('fail, and you fight: beyond you');
  }, 30000);
  it('says so, where they let it be there no longer', async () => {
    expect((await row(6, 'Retract tolerates(men, actor).')).fails).toBe('fail, and you go or fight: beyond you');
  }, 30000);
  it('says nothing of a fight where failing brings none', async () => {
    expect((await row(6, '')).fails).toBeUndefined();
  }, 30000);
});
