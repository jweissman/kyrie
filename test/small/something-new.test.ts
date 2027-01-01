import { describe, expect, it } from 'bun:test';
import { Delta, ModuleWriter } from 'kyr-lang';
import { Anew } from '../../src/presentation/anew';
import type { Choice } from '../../src/presentation/choice-list';
import { Knowing } from '../../src/presentation/knowing';
import { WaysShown } from '../support/ways-shown';
import { Tiny } from '../support/tiny';

// Whoever the company has met before and who has something new for it is on the place's first page, until they are
// spoken to (OR-12411): a blind player had kept a hunter's secret for him and come home, and the boy who plays at being
// him stood seven presses away under More, nothing telling that he had seen anything (returner-v3-1).
const green = `
  Place town "Oakhythe" is settlement.
  Place green "the green" is room within town outdoors.
  Place inn "the inn" is room within town outdoors.
  Place mill "the mill" is room within town outdoors.
  Place shrine "the shrine" is room within town outdoors.
  Place wharf "the wharf" is room within town outdoors.
  Passage door "the inn's door" is road between green and inn.
  Passage lane "the lane" is road between green and mill.
  Passage steps "the steps" is road between green and shrine.
  Passage slip "the slip" is road between green and wharf.
  Company party "You" of 1 at green.
  Relation kept(group). Relation ground(place). Relation cast(place).
  Discovery pelt "The pelt hangs on the hunter's door.".
  Discovery cave "The wolves came out of the cave.".
  Person garrick "Garrick, a hunter" at inn { Role "a hunter". Peaceable. }
  Person ada "Ada, a weaver" at inn { Role "a weaver". Peaceable. }
  Person wat "Wat, a boy" at green { Role "a boy". Peaceable.
    Greets "'Did you see him? He killed another!' shouts Wat." when kept(party).
    Greets "'I'm the wolf,' says Wat.". }
  Person nan "Nan, a goose-girl" at green { Role "a goose-girl". Peaceable. }
  Topic game with wat "Ask Wat about the wolf game" when true once { Says "'I'm always the wolf,' says Wat.". }
  Topic keep with garrick "Give Garrick the pelt" when true once { Says "'I'll say nothing,' says Garrick.". On discuss { Assert kept(actor). } }
  Topic told with ada "Ask Ada about the pelt" when true once { Says "'It is on his door,' says Ada.". On discuss { Assert knows(actor, pelt). } }
  Topic from with nan "Ask Nan where the wolves came from" when knows(actor, pelt) once { Says "'Up at the cave,' says Nan.". On discuss { Assert knows(actor, cave). } }
  Topic geese with nan "Ask Nan about her geese" when true once { Says "'They bite,' says Nan.". }
  Objective grind when not ground(mill) toward mill "Get to the mill.".
  Goal false.`;
const start = async () => {
  const t = await Tiny.start(green, { horizon: ['inhabitants', 'services', 'needs'], follow: 'grind', unread: true });
  await t.play('^Talk to Wat', '^Ask Wat about the wolf game', '^Talk to Nan');
  return t;
};
const led = (t: Tiny, who: string) => t.look().glance.acts.find(a => a.subject === `t__${who}`);
// The rows of the page's first four, by their words.
const page = (t: Tiny): string[] => { t.look(); return WaysShown.page(t)!.rows.map(r => r.label); };

describe('somebody met before with something new to say', () => {
  it('is on the first page once their words have changed, with no mark, until they are spoken to', async () => {
    const t = await start();
    await t.play('>t__inn', '>t__green');
    expect(led(t, 'wat')?.whys ?? []).not.toContain('anew');
    await t.play('>t__inn', '^Give Garrick the pelt', '>t__green');
    expect(led(t, 'wat')).toMatchObject({ why: 'anew', aspects: [], command: 'talk_to(t__wat)' });
    // Beside the aim's step, which is first still, and among no more than four.
    expect(t.look().glance.acts[0]).toMatchObject({ continues: true, command: 'go(t__lane,t__mill)' });
    expect(page(t).some(l => l.startsWith('Talk to Wat'))).toBe(true);
    expect(page(t).length).toBeLessThanOrEqual(4);
    await t.play('^Talk to Wat');
    expect(t.campaign.history.at(-1)!.voiced?.map(v => v.text).join()).toContain('He killed another!');
    await t.play('>t__inn', '>t__green');
    expect(led(t, 'wat')?.whys ?? []).not.toContain('anew');
  });
  it('is led to for a question that could not have been put to them then, drawn blue as it would teach something', async () => {
    const t = await start();
    // What could have been asked of her all along is nothing new.
    await t.play('>t__inn', '>t__green');
    expect(led(t, 'nan')?.whys ?? []).not.toContain('anew');
    await t.play('>t__inn', '^Ask Ada about the pelt', '>t__green');
    const nan = led(t, 'nan')!;
    expect(nan).toMatchObject({ why: 'anew', aspects: ['knowledge'] });
    expect(nan.inside).toContainEqual({ command: 't__from', aspects: ['knowledge'], whys: ['anew', 'asked'] });
    // Spoken to and not asked it, she has nothing newer to say.
    await t.play('^Talk to Nan', '>t__inn', '>t__green');
    expect(led(t, 'nan')?.whys ?? []).not.toContain('anew');
  });
  it('is no news of theirs that they are met again where they were, nor what was so before and is so again', async () => {
    const t = await start(), said = t.campaign.history.length;
    await t.play('>t__inn', '^Give Garrick the pelt', '>t__green');
    const { campaign } = t;
    // With them what is recorded of a body, which is no fact of the world's and cannot be put back in it.
    const hurt = Delta.made([{ sign: '+', name: 'creatureCondition', args: ['party', 'prone'] }]);
    const since = { deltas: [...campaign.history.slice(said).map(e => campaign.changed(e)), hurt],
      about: new Set(['t__wat', 'party']), back: new Set<string>() };
    const newly = (name: string, ...args: string[]) =>
      Knowing.of(campaign).newly(ModuleWriter.call(name, ...args), since);
    expect(newly('t__kept', 'party')).toBe(true);
    expect(newly('at', 'party', 't__green')).toBe(false);
    expect(newly('at', 't__wat', 't__green')).toBe(false);
  });
  // A led warrior was brought to the turf-cutter for a question his talk no longer held (pufopude, 27 December).
  it('leads to no one for a question their talk has no row for (DR-010)', () => {
    const ask = { id: 'q', command: 'q', label: 'Ask about the pelt', tone: 'talk' } as unknown as Choice;
    expect(Anew.led({ words: false, asked: ['q'] }, [])).toEqual({ whys: [], leaves: {} });
    expect(Anew.led({ words: false, asked: ['q'] }, [ask])).toEqual({ whys: ['anew'], leaves: { anew: 'q' } });
    expect(Anew.led({ words: true, asked: [] }, [])).toEqual({ whys: ['anew'], leaves: {} });
  });
});
