import { describe, expect, it } from 'bun:test';
import { Tiny } from './support/tiny';

// Whoever gives an aim says so where its fight is beyond the company as it stands, be it one or several (DR-707): two
// thieves had been sent after a cat's bell into a boar's wallow with no word of it, for only one alone was warned.
const country = (numbers: number) => `
  Place holm "Holm" is settlement.
  Place green "the green" is room within holm outdoors.
  Place mill "the mill" is room within holm indoors.
  Place wallow "the wallow" is room outdoors.
  Passage lane "the lane" is path between green and wallow taking 30 minutes.
  Passage mill_door "the mill door" is door between green and mill.
  Entity gone_bell: fact "The bell was lost at {wallow}.".
  Entity hung: fact "The bell hangs by a rope at {wallow}.".
  Person tib "Tib" at green { Role "a shopkeeper". Ancestry human. Calling commoner. Peaceable. Pronouns she. }
  Person wolves "the wolves" at wallow { Role "wolves". Species wolf. Numbers ${numbers}. Level 1. Temperament territorial. Lair wallow. }
  Topic ask_bell with tib "Ask about the bell" when not knows(actor, gone_bell) once {
    Says "'It was lost,' says {tib}.". On discuss { Assert knows(actor, gone_bell). } }
  Topic ask_rope with tib "Ask how it hangs" when knows(actor, gone_bell) once {
    Says "'By a rope,' says {tib}.". On discuss { Assert knows(actor, hung). } }
  Objective bell when knows(party, gone_bell) and not been(party, wallow) toward wallow "Look for the bell at {wallow}.".
  Objective hangs when knows(party, hung) and not been(party, wallow) toward wallow "Take a knife to {wallow}.".`;
const hireling = `
  Person hob "Hob" at mill { Role "a hired hand". Ancestry human. Calling warrior. Peaceable. Pronouns he. }
  Initially Assert willing(hob, party). Initially Set hire(hob) to 4. Initially Set quantity(party, gold) to 14.
  Initially Assert established(hob_there). Initially Assert knows(party, hob_there). Entity hob_there: fact "{hob} is at {mill}.".
  Initially Assert tellsWhere(hob_there, hob, mill).`;
const asked = async (names: string[], { numbers = 3, more = '', leaving = ['wait', 'wait'] } = {}) => {
  const t = await Tiny.start(`${country(numbers)}${more}
  Company party "You" of ${names.length} at green. Goal false.`, {
    horizon: ['conflict', 'belongings', 'inhabitants', 'bonds', 'services'],
    party: names.map(name => ({ name, raceId: 'human', classId: 'warrior' })) });
  const told: (string | undefined)[] = [];
  for (const act of ['t__ask_bell', 't__ask_rope', ...leaving]) {
    await t.perform(act);
    const said = t.leaf.exchange!.lines.map(l => l.text).join(' ');
    told.push(/(?:As you go, )?‘(?:Don’t go there|You are too few)[^‘]*‘[^’]*’/.exec(said)?.[0]);
  }
  return told;
};
const alone = '‘Don’t go there on your own,’ says Tib. ‘Find someone to go with you.’';
const few = '‘You are too few to go there,’ says Tib. ', none = [undefined, undefined];
// The talk's own pages hold the answer, its aim and what can be said next: the warning is told on the first page after
// the talk, once (it had stood on the answer's page, before the aim that it is about). The second answer gives another
// aim at the same foe, and is not warned of again.
describe('whoever gives an aim whose fight is beyond the company', () => {
  it('warns one alone, once, as the talk is left', async () => {
    expect(await asked(['Alma'])).toEqual([...none, alone, undefined]);
  }, 60000);
  it('warns as the company goes, where it walks off from the talk', async () => {
    expect(await asked(['Alma'], { leaving: ['go(t__mill_door,t__mill)', 'wait'] }))
      .toEqual([...none, `As you go, ${alone}`, undefined]);
  }, 60000);
  it('warns two of them too, once, and says who is to be had', async () => {
    const two = ['Alma', 'Bo'];
    expect(await asked(two, { numbers: 6 })).toEqual([...none, `${few}‘Take another along with you.’`, undefined]);
    expect(await asked(two, { numbers: 6, more: hireling }))
      .toEqual([...none, `${few}‘Hob at the mill is looking for work.’`, undefined]);
  }, 60000);
  it('names nobody to as many as may go', async () => {
    expect(await asked(['Alma', 'Bo', 'Cy', 'Dee'], { numbers: 20 }))
      .toEqual([...none, '‘Don’t go there yet,’ says Tib. ‘It is more than you can take as you are.’', undefined]);
  }, 60000);
  it('says nothing to a company that can do it', async () => {
    expect(await asked(['Alma', 'Bo', 'Cy', 'Dee'], { numbers: 1 })).toEqual([...none, ...none]);
  }, 60000);
});
