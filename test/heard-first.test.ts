import { describe, expect, it } from 'bun:test';
import { ModuleWriter } from 'kyr-lang';
import { Tiny } from './support/tiny';
import { HonestPlayer } from './support/honest-player';

// Whoever is here with something of the company's to do is turned to before the page leads it on (OR-13850;
// HeardFirst), as a find is (OR-13070). A led life was taken past a boy dying in the vault, whom the same page told of,
// by the gold of an aim that had nothing to do with him.
const vault = `
  Place vault "the vault" is room indoors. Place mill "the old mill" is region outdoors.
  Place weir "the weir" is region outdoors. Passage bank "the bank" is path between mill and weir taking 60 minutes.
  Passage road "the road" is road between vault and mill taking 60 minutes.
  Company party "You" of 2 at vault.
  Person hob "Hob" at vault { Role "a miller". Ancestry human. Peaceable. Pronouns he. }
  Entity wish: fact "Hob has something to say.".
  Objective far when not been(party, mill) toward mill "Go to {mill}.".
  Objective on when not been(party, weir) toward weir "Go to {weir}.".
  Objective hear when at(hob, vault) until knows(party, wish) toward hob "Hear {hob}.".
  Topic says with hob "Hear {hob} out" when at(hob, vault) once { Says "'It is about the mill.'". On discuss { Assert knows(actor, wish). } }
  Goal false.`;
// And with something to ask, and what may come on them as they wait.
const asking = `  Topic light with hob "Leave {hob} a light, and go on" answering says when true { Says "'Go on.'". On discuss { Retract at(hob, vault). } }
  Place den "the den" is room indoors.
  Person wolves "the wolves" at den { Role "wolves". Species wolf. Numbers 2. Temperament wary. }
  Goal false.`;
const start = async (aim = 'far', kyr = vault) => (await Tiny.start(kyr, {
  horizon: ['services', 'inhabitants', 'people', ...kyr === vault ? [] : ['conflict', 'bonds']],
  party: ['Wenna', 'Thea'].map(name => ({ name, raceId: 'human', classId: 'warrior' })) })).follow(aim);
const four = (t: Tiny) => t.glance.acts.map(a => `${a.continues ? '*' : ''}${a.label}`);

describe('whoever is here with a story the company holds', () => {
  it('is turned to before the way on, which is gold all the same and next', async () => {
    const t = await start();
    expect(four(t).slice(0, 2)).toEqual(['Talk to Hob', '*To the old mill']);
    const h = new HonestPlayer(t.session);
    expect([await h.step(), t.journey.holds('knows', 'party', 't__wish'), t.where()]).toEqual([true, true, 't__vault']);
    await h.step();
    expect(t.where()).toBe('t__mill');
  });
  it('is led once: gone on from, stands second to the way on from then', async () => {
    const t = await start('on');
    expect(four(t)[0]).toBe('Talk to Hob');
    await t.play('^To the old mill');
    await t.play('^To the vault|^Back to the vault');
    expect(four(t).slice(0, 2)).toEqual(['*To the old mill', 'Talk to Hob']);
  });
  // Sat down by a boy who was dying, a led life was taken from him in the middle of what he said (OR-13857).
  it('is heard out: while they wait on an answer, that stands before the way on, and not once they are gone', async () => {
    const t = await start('far', vault.replace('  Goal false.', asking));
    await t.play('Hear Hob out');
    expect(four(t).slice(0, 2)).toEqual(['Talk to Hob', '*To the old mill']);
    await t.play('Leave Hob a light');
    expect([t.where('t__hob'), four(t)[0]]).toEqual([undefined, '*To the old mill']);
  });
  // One hurt past mending is said to be so, and each answer to them has a row, before the ways out (bonds.kyr's dying).
  it('has every answer on the page, where they are dying, and the page says that they are', async () => {
    const t = await start('far', vault.replace('  Goal false.', `  Entity lies: fact "under a beam".
      Initially Assert dying(hob, lies).
      Action stays(actor: group, site: place) "Stay with {hob}" { Speaker hob. Time 1 hour. Result "He is quiet.".
        Requires able(actor) and at(actor, site) and at(hob, site) and asks(hob, actor). On success { Retract at(hob, vault). } }
      Action bears(actor: group, site: place) "Carry {hob} up" { Speaker hob. Time 20 minutes. Result "He is up.".
        Requires able(actor) and at(actor, site) and at(hob, site) and asks(hob, actor). On success { Retract at(hob, vault). } }
      ${asking}`));
    expect((t.leaf.presence ?? []).join(' ')).toContain('Hob, a miller, lies here under a beam, and has not long.');
    await t.play('Hear Hob out');
    expect(t.glance.offer!.primary.map(o => o.label)).toEqual(['Talk to Hob', 'Stay with Hob', 'Carry Hob up', 'To the old mill']);
  });
  it('but never before a danger that has come on them', async () => {
    const t = await start('far', vault.replace('  Goal false.', asking));
    await t.play('Hear Hob out');
    t.campaign.commitWorld(t.world.apply([{ kind: 'assert', call: ModuleWriter.call('at', 't__wolves', 't__vault') }]));
    t.campaign.refreshProjection();
    await t.play('Wait a while');
    expect(t.glance.acts.map(a => a.why)).toContain('danger');
    expect(t.glance.acts[0]?.why).not.toBe('answer');
  });
});
