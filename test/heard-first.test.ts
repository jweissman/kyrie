import { describe, expect, it } from 'bun:test';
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
const start = async (aim = 'far') => (await Tiny.start(vault, { horizon: ['services', 'inhabitants', 'people'],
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
});
