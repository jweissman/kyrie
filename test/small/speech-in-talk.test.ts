import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';
import { SpeechCensus } from '../../src/cli/speech-census';
import { Attending } from '../../src/presentation/attending';
import { SceneModel } from '../../src/presentation/scene';
import type { Frame } from '../../src/creation/protocol';
import { SceneTold } from '../../src/frame/scene-told';
import { EngineAside } from '../../web/engine/engine-aside';

// What is said to someone is said in their talk (OR-9500; the owner, 21 December: "I'd rather expand conversation to
// handle multiple speakers than have conversation that isn't semantically conversation in the engine!"). The rules'
// words to a person (asking them to join, to come along, for care, telling them news) are spoken with whoever they
// bind (Speaker recruit: Operator.addressee), as an authored act `with` someone is; the census counts what is still
// said outside a talk, and the rules' own acts left outside it each say why. Its count on s0: test/consequence-census.
const inn = `
  Place taproom "the taproom" is room.
  Company party "You" of 1 at taproom.
  Person cyril "Cyril" at taproom { Role "a scholar for hire". Ancestry human. Calling cleric. Peaceable. Pronouns she. }
  Person nell "Nell Arkle" at taproom { Role "a herb-wife". Ancestry human. Peaceable. Pronouns she. }
  Initially Assert willing(cyril, party). Initially Set hire(cyril) to 0.
  Relation rue(group).
  Action beg_rue(actor: group, site: place) "Ask Nell for a sprig of rue" at taproom { On success { Assert rue(actor). } }
  Action ask_rue(actor: group, site: place) "Ask Nell for rue for the road" with nell { On success { Assert rue(actor). } }
  Topic weather with nell "Ask Nell about the weather" when true { Says "'Rain by dark,' says Nell.". }
  Goal false.`;
const start = (more = '') => Tiny.start(inn.replace('  Goal false.', `${more}  Goal false.`), { party: [{ name: 'Ama', raceId: 'human', classId: 'warrior' }], horizon: ['services'] });

// Something still to be said to Cyril once she has come along, and her talk goes on.
const road = `Topic road with cyril "Ask Cyril about the road" when true once { Says "'Long,' says Cyril.". }`;
const beside = (t: Tiny) => new EngineAside(() => ({ session: t.session, screen: t.screen, acting: false }),
  () => undefined, { heard: () => Promise.resolve(), *near() { /* none read */ } });
const asked = (t: Tiny, aside = beside(t)) => aside.asked(t.session,
  { screen: t.screen, leaf: t.leaf } as unknown as Frame).question!;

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
  it('asks someone to join in their talk, spoken with them, the talk going on while there is more to say', async () => {
    const t = await start(road);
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
  // "Take your leave" had been all of a page after it (two readers of drawn lives, 28 December).
  it('is over once they have come along with no more to say, their answer told where the company is', async () => {
    const t = await start();
    await t.perform('talk_to(party,t__cyril,t__taproom)');
    await t.perform(t.campaign.offered().find(o => o.schema === 'recruit')!.id);
    expect(t.session.focus).toEqual({ kind: 'place' });
    const told = SceneTold.drawn(asked(t).told!).map(l => l.text);
    expect([told.filter(l => l.includes('says Cyril')).length, told.at(-1)]).toEqual([1, 'Cyril joins you.']);
  });
  // "You ask Averne Notley to join the company. 'I paid a woman at a fair to tell my fortune,' says Hamo … 'For that,
  // I'll go as far as you like,' says Averne Notley." And the page after the talk told all of it again (OR-12916).
  it('has their answer before what anyone else then says, and is not told again on the page it is left for', async () => {
    const t = await start(`${road} Rule hail when travelsWith(cyril, party) once says "'Hail coming,' says Nell." { Assert rue(party). }`);
    const aside = beside(t), joins = t.campaign.offered().find(o => o.schema === 'recruit')!;
    await t.perform('talk_to(party,t__cyril,t__taproom)');
    await t.perform(joins.id);
    const said = asked(t, aside).talk!.lines.map(l => l.text);
    const at = (words: string) => said.findIndex(x => x.includes(words));
    expect(at('says Cyril')).toBeGreaterThan(0);
    expect(at('Hail coming')).toBeGreaterThan(at('says Cyril'));
    const left = await aside.again(t.session, 'focus:place', () => undefined);
    expect(SceneTold.drawn(left!.question!.told!).map(l => l.text)).toEqual(['‘Hail coming,’ says Nell.',
      'Cyril joins you.']);
  }, 30000);
  // The wager won, "'That was only the door,' says Elara" stood in her talk, and again on the page it was left for
  // (the blind play wanderer-c, turns 76 and 77: OR-14123).
  it('is not told again on that page where a rule had them say it', async () => {
    const t = await start(`${road} Rule glad when travelsWith(cyril, party) once says "'Glad of it,' says Cyril." said by cyril { Assert rue(party). }`);
    const aside = beside(t), joins = t.campaign.offered().find(o => o.schema === 'recruit')!;
    await t.perform('talk_to(party,t__cyril,t__taproom)');
    await t.perform(joins.id);
    expect(asked(t, aside).talk!.lines.map(l => l.text)).toContain('‘Glad of it,’ says Cyril.');
    const left = await aside.again(t.session, 'focus:place', () => undefined);
    expect(SceneTold.drawn(left!.question!.told!).map(l => l.text)).toEqual(['Cyril joins you.']);
  }, 30000);
});
