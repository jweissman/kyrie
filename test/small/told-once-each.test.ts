import { describe, expect, it } from 'bun:test';
import { Glanced } from '../support/glanced';
import { Tiny } from '../support/tiny';
import { SceneModel } from '../../src/presentation/scene';
import { QuestionAsked } from '../../src/frame/question-asked';
import { RowDepth } from '../../src/frame/row-depth';
import { QuietPeople } from '../../src/presentation/quiet-people';
import { SceneTold, type ToldPart } from '../../src/frame/scene-told';
import { FightBegun } from '../../src/presentation/fight-begun';
import { Glance } from '../../src/presentation/glance';
import { AlikeLines } from '../../src/alike-lines';
import type { Frame } from '../../src/creation/protocol';

// What eight lives' pages past the eightieth press said twice, said false or cut to nothing (the reading of 28
// December, OR-12973 to OR-12979), each a rule over any page.
const yard = `
  Place yard "the mill yard" is room outdoors.
  Company party "You" of 1 at yard.
  Person bask "Bask" at yard { Role "a corn-factor". Ancestry human. Peaceable. Pronouns he. }
  Goal false.`;
const start = async () => { const t = await Tiny.start(yard, { horizon: ['probing', 'inhabitants'] }); t.look(); return t; };
describe('a page says a thing once', () => {
  it('names a danger told of just above no second time in the roll of who is here', async () => {
    const t = await start();
    const setting = (life: string, roll: string, danger = true) => QuestionAsked.settle(t.session,
      { screen: t.screen, leaf: { ...t.leaf, roll, glance: { ...t.leaf.glance!,
        life: { text: life, ...danger ? { danger } : {} } } } } as unknown as Frame).told!
      .find((p): p is Extract<ToldPart, { kind: 'setting' }> => p.kind === 'setting')!;
    expect(setting('The snakes are here, each an adder. The rats are here.', 'The snakes are here. The rats are here.').roll)
      .toBeUndefined();
    expect(setting('The walled-up cantor is here: a mummy.', 'The walled-up cantor, a mummy, is here. Wynn is here.').roll)
      .toBe('Wynn is here.');
    // One told of by its look alone is still named; and somebody who is no danger, with what they are.
    expect(setting('A long, many-legged centipede.', 'The great centipede is here.').roll).toBe('The great centipede is here.');
    expect(setting('Bask is here, whistling.', 'Bask, a corn-factor, is here.', false).roll).toBe('Bask, a corn-factor, is here.');
  });
  // "The badger's bed is against the founder's slab.", in the danger's own box and again over the row that asks for a
  // life's first blow (the first hand photographed at 390, 29 December; OR-12472).
  it('asks how to meet a danger without telling again what its own box says it is doing', async () => {
    const t = await Tiny.start(`Place bones "the bone-house" is room.
      Person badger "the badger" at bones { Role "an old badger". Species badger. Numbers 1. Level 1.
        Temperament territorial. State held blocking "The badger's bed is against the founder's slab.". }
      Company party "You" of 1 at bones. Goal false.`, { horizon: ['inhabitants', 'conflict', 'canon'] });
    await t.session.command({ key: 'focus:ask:t__badger#look' });
    const asked = QuestionAsked.drawn(t.session, { screen: t.screen, leaf: t.leaf }).question!.place!;
    expect(SceneModel.build(t.screen).subjects.find(x => x.id === 't__badger')!.says).toEqual(["The badger's bed is against the founder's slab."]);
    expect(asked.says).toMatch(/^Badger; level 1; \d+ HP; unhurt\. /);
  });
  it('tells a thing of the place once, where somebody here is told by it', async () => {
    const t = await start(), scarf = 'A red scarf hangs on a nail by the door.';
    const setting = (presence: string) => QuestionAsked.settle(t.session,
      { screen: t.screen, leaf: { ...t.leaf, glanced: { situation: [scarf, 'The door is shut.'], held: [],
        presence: [presence] } } } as unknown as Frame).told!
      .find((p): p is Extract<ToldPart, { kind: 'setting' }> => p.kind === 'setting')!.lines
      .map(String);
    expect(setting(`${scarf} Bask wears one of the same wool.`)).toEqual(['The door is shut.']);
    expect(setting('Bask is mending a sack.')).toEqual([scarf, 'The door is shut.']);
  });
  it('says once that the company is weary, and then only what is to be done', () => {
    const need = (heard: string[], ...n: string[]) => SceneTold.needing(n, [{ kind: 'place', lines: heard }])
      .flatMap(p => p.kind === 'need' ? [p.text] : []);
    const rest = 'You are weary: rest before you go on.';
    expect(need(['You stopped short of the store. You are weary.'], 'Weary', rest)).toEqual(['Rest before you go on.']);
    expect(need(['The yard is quiet.'], 'Weary', rest)).toEqual([rest]);
    expect(need(['The yard is quiet.'], 'Weary')).toEqual(['Weary.']);
  });
  it('never says of somebody who has just spoken that they have nothing to say', async () => {
    const t = await Tiny.start(yard.replace('Goal false.', `
  Relation heardOut(group).
  Rule bask_speaks heard near bask when watch(clock) >= 1 and not heardOut(bask) says "'Dear,' says Bask." {
    Assert heardOut(bask).
  }
  Goal false.`), { horizon: ['probing', 'inhabitants'] });
    const g = Glanced.of(t.session), said: [boolean, boolean][] = [];
    for (let n = 0; n < 3; n++) {
      const told = JSON.stringify([g.leaf.presence, g.leaf.roll]);
      said.push([/no notice of you|nothing more to say to you now/.test(told), t.campaign.world.related('t__heardOut').length > 0]);
      await g.perform('wait');
    }
    expect(said).toEqual([[true, false], [false, true], [true, true]]);
  });
  // "Stand up to the robbers" stood on the page that said the two robbers had nothing to say to the company.
  it('nor of several whom a row of it names without their number', async () => {
    const said = async (act: string) => {
      const t = await Tiny.start(yard.replace('Goal false.', `
        Person robbers "the two robbers" at yard { Role "men of the road". Ancestry human. Numbers 2. Peaceable. }
        Action stand(actor: group, site: place) "${act}" { Requires at(actor, site) and at(bask, site). } Goal false.`),
      { horizon: ['probing', 'inhabitants'] });
      return QuietPeople.of(t.look().screen).has('t__robbers');
    };
    expect([await said('Stand up to the robbers'), await said('Sit on the wall')]).toEqual([false, true]);
  });
  it('opens a fight on a line once, whichever stop it ends on', () => {
    expect(FightBegun.once(['The cantor comes at you.', 'It goes the wrong way. The cantor comes at you!']))
      .toEqual(['It goes the wrong way. The cantor comes at you!']);
    expect(FightBegun.once(['The bats come at you.', 'The bats come at you!'])).toEqual(['The bats come at you!']);
  });
  it('says one line of two foes alike of both', () => {
    const paws = 'The pseudodragon paws the ground, gathering itself to charge.';
    expect(AlikeLines.said([paws, paws])).toEqual(['The pseudodragons paw the ground, gathering themselves to charge.']);
  });
  it('says an aim\'s words once under a row, however many colours it bears', () => {
    const ground = (aspect: string, said: string) => ({ aspect, said, source: 'memory', signal: 'latent' });
    const leaf = { command: 'x', witnesses: [{ aspects: ['undertaking', 'payoff', 'knowledge'],
      grounds: [ground('undertaking', 'Bring the bell up.'), ground('payoff', 'an errand for Clovis: Bring the bell up.'),
        ground('knowledge', 'an aim you hold: Bring the bell up.')] }] };
    const said = RowDepth.why([leaf] as unknown as Parameters<typeof RowDepth.why>[0]).map(w => w.said);
    expect(said.filter(s => s.includes('Bring the bell up.'))).toHaveLength(1);
    expect(said).toContain('an errand for Clovis');
  });
});
describe('a key answers', () => {
  it('a journey stopped before its first step, with why', async () => {
    const g = (await start()).leaf.glance!;
    expect(Glance.came(g, { to: 'the landing', arrived: false, stopped: 'Something lies in wait beyond the pipe gallery',
      legs: [] }).came).toBe('You do not set out for the landing. Something lies in wait beyond the pipe gallery.');
  });
  it('with whom it asks, where two could be asked the same', () => {
    expect(RowDepth.of('Joyce Lamb: whether she would come along').intent).toBe('Ask Joyce to come along');
    expect(RowDepth.of('Ask Emeny Read whether she would come along').intent).toBe('Ask Emeny to come along');
    expect(RowDepth.of('Orym: whether she would come along').intent).toBe('Orym: whether she would come along');
  });
  it('a row by a name that names something: never a part of what was cut from it', () => {
    const cut = (t: string) => RowDepth.of(t).intent;
    expect(cut('Into the foot of the sounding-shaft')).toBe("Into the sounding-shaft's foot");
    expect(cut('Put an ear to the stone that lies apart')).toBe('Put an ear to the stone');
    expect(cut('Back to the head of the stair behind the pivot-door')).toBe('Back to the head of the stair');
  });
});
