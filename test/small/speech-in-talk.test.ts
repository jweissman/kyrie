import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';
import { SpeechCensus } from '../../src/cli/speech-census';
import { Attending } from '../../src/presentation/attending';
import { SceneModel } from '../../src/presentation/scene';

// What is said to someone is said in their talk (OR-9500; the owner, 21 December: "I'd rather expand conversation to
// handle multiple speakers than have conversation that isn't semantically conversation in the engine!"). The rules'
// words to a person (asking them to join, to come along, for care, telling them news) are spoken with whoever they
// bind (Speaker recruit: Operator.addressee), as an authored act `with` someone is; the census counts what is still
// said outside a talk, and the rules' own acts left outside it each say why. Its count on s0: test/consequence-census.
const inn = `
  Place taproom "the taproom" is room at 0, 0.
  Company party "You" of 1 at taproom.
  Person cyril "Cyril" at taproom { Role "a scholar for hire". Ancestry human. Calling cleric. Peaceable. Pronouns she. }
  Person nell "Nell Arkle" at taproom { Role "a herb-wife". Ancestry human. Peaceable. Pronouns she. }
  Initially Assert willing(cyril, party). Initially Set hire(cyril) to 0.
  Relation rue(group).
  Action beg_rue(actor: group, site: place) "Ask Nell for a sprig of rue" at taproom { On success { Assert rue(actor). } }
  Action ask_rue(actor: group, site: place) "Ask Nell for rue for the road" with nell { On success { Assert rue(actor). } }
  Topic weather with nell "Ask Nell about the weather" when true { Says "'Rain by dark,' says Nell.". }
  Goal false.`;
const start = () => Tiny.start(inn, { party: [{ name: 'Ama', raceId: 'human', classId: 'warrior' }], horizon: ['services'] });

describe('what is said to someone', () => {
  it('is counted where an act says it outside their talk, and the rules\' own outside it each say why', async () => {
    const t = await start();
    expect(SpeechCensus.counted(t.campaign.module).map(a => a.id)).toEqual(['t__beg_rue']);
    const kernel = SpeechCensus.census(t.campaign.module).filter(a => a.kernel);
    expect(kernel.every(a => !!a.kept)).toBe(true);
    // Each of the rules' words to a person is said to whoever its parameter binds.
    const said = new Map(t.campaign.module.actions.filter(a => a.addressee).map(a => [a.id, a.addressee]));
    expect(Object.fromEntries(['recruit', 'lead', 'call_on', 'send_off', 'take_healing', 'take_raising', 'take_restoration',
      'tell', 'ask'].map(id => [id, said.get(id)]))).toEqual({ recruit: 'recruit', lead: 'companion', call_on: 'retainer',
      send_off: 'companion', take_healing: 'healer', take_raising: 'healer', take_restoration: 'healer',
      tell: 'recipient', ask: 'informant' });
  });
  it('asks someone to join in their talk, spoken with them, the talk going on', async () => {
    const t = await start();
    const offered = t.campaign.offered().find(o => o.schema === 'recruit');
    expect(offered?.speaker).toBe('t__cyril');
    const talk = Attending.talk(SceneModel.build(t.screen), 't__cyril');
    expect(talk?.replies.map(c => c.label)).toContain('Ask Cyril to join the company');
    await t.perform('talk_to(party,t__cyril,t__taproom)');
    await t.perform(offered!.id);
    expect(t.campaign.events.at(-1)?.speaker).toBe('t__cyril');
    expect(t.world.test({ kind: 'call', name: 'travelsWith', args: ['t__cyril', 'party'] })).toBe(true);
    expect(t.session.focus).toMatchObject({ kind: 'talk', with: 't__cyril' });
  }, 30000);
});
