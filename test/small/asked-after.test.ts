import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';
import type { CreatureStore } from '../../src/creature-store';
import { QuestionAsked } from '../../src/frame/question-asked';
import type { Frame } from '../../src/creation/protocol';

// Talk as a query of the world (the owner, 12 December: "using dialogue to query the system ('what's the nearest
// x?')"; 28 December: "conversation as a query-mechanism for the world"; DR-215, DR-528, OR-13319). A company with one
// of it laid low and no healer known asks anybody it can speak with after one. Each answers by their own knowledge:
// their own town's healer by name and place; the next town's by hearsay, from one with the road's talk; else a name
// to ask. The place told is kept by the world, and the page leads there.
// A village on the kernel and the services: a green, a lane, a shrine two doors off and an inn.
const holm = `
  Place holm "Holm" is settlement. Initially Assert townSize(holm, size_village).
  Place green "the green" is room within holm outdoors.
  Place lane "Tanner's Lane" is room within holm outdoors.
  Place shrine "the shrine" is room within holm.
  Place taproom "the Stag's taproom" is room within holm.
  Passage walk "the lane" is path between green and lane taking 2 minutes.
  Passage porch "the shrine door" is path between lane and shrine taking 1 minute.
  Passage door "the Stag's door" is path between green and taproom taking 1 minute.
  Person hob "Hob Ware" at green { Role "a drover". Ancestry human. Peaceable. Pronouns he. }
  Person ansa "Ansa Pell" at green { Role "a carter". Ancestry human. Peaceable. Pronouns she. }
  Person oswy "Oswy Hart" at taproom { Role "the innkeeper". Ancestry human. Peaceable. Pronouns he. }
  Initially Assert hearsTalk(oswy, holm, inn_talk).
  Company party "You" of 2 at green. Initially Set quantity(party, gold) to 9.
  Place far "the far end of the path" is room outdoors.
  Passage on_path "the path on" is path between taproom and far taking 10 minutes.
  Objective onward when not been(party, far) toward far "Go on to the far end of the path.".`;
const ruth = `
  Person ruth "Ruth Coll" at shrine { Role "priestess". Ancestry human. Peaceable. Pronouns she.
    Offers healing "a dressing, and a prayer said over it" for 2 coin. }`;
// The next town, whose word comes to Holm, and its healer.
const wick = `
  Place wick "Wick" is settlement. Initially Assert townSize(wick, size_village).
  Place wick_shrine "the shrine at Wick" is room within wick.
  Person mara "Mara Venn" at wick_shrine { Role "a bonesetter". Ancestry human. Peaceable. Pronouns she.
    Offers healing "a splint and a bandage" for 2 coin. }
  Initially Assert wordGoes(wick, holm).`;
const party = [{ name: 'Tam', raceId: 'human' as const, classId: 'warrior' as const },
  { name: 'Wenna', raceId: 'human' as const, classId: 'warrior' as const }];
class Village {
  static async start(more: string, hurt = true): Promise<Tiny> {
    const t = await Tiny.start(`${holm}${more}`, { party, horizon: ['care', 'needs', 'services', 'belongings'] });
    return hurt ? this.down(t) : t;
  }
  // Wenna down and Tam at three, her wounds' binding tried and failed: a healer, now.
  static async down(t: Tiny): Promise<Tiny> {
    const store = (t.campaign as unknown as { creatures: CreatureStore }).creatures;
    const lease = store.acquire([...t.campaign.readout.partyIds]);
    try { lease.creatures[1]!.state.hp = 0; lease.creatures[0]!.state.hp = 3; lease.commit(lease.creatures); }
    finally { lease.release(); }
    t.campaign.refreshProjection();
    t.follow('onward');
    t.campaign.forced = 'fail';
    await t.play(t.gold[0]!.label);
    t.campaign.forced = undefined;
    return t.look();
  }
  static asked(t: Tiny): string[] {
    return t.campaign.offered().filter(o => o.schema === 'ask_after').map(o => o.name);
  }
  static async ask(t: Tiny, whom: string): Promise<string> {
    await t.perform(t.campaign.offered().find(o => o.schema === 'ask_after' && o.name.includes(whom))!.id);
    return (t.leaf.exchange?.lines ?? []).map(l => l.text).join(' ');
  }
  static told(t: Tiny): string[][] { return t.world.related('toldWhere').map(r => r.args.slice(1)); }
  static talk(t: Tiny): string[] {
    const frame = { screen: t.screen, leaf: t.leaf } as Frame;
    return (QuestionAsked.settle(t.session, frame).talk?.rows ?? []).map(r => r.label.split(' · ')[0]!);
  }
}
describe('asking after a healer', () => {
  it('is asked of nobody by a company that is whole, and of anybody by one with somebody laid low', async () => {
    expect(Village.asked(await Village.start(ruth, false))).toEqual([]);
    const t = await Village.start(ruth);
    expect(Village.asked(t)).toEqual(['Ask Hob Ware after a healer', 'Ask Ansa Pell after a healer']);
    await t.play('Talk to Hob Ware');
    expect(Village.talk(t)).toEqual(['Ask after a healer', 'Take your leave']);
  });
  it('is answered with their own town\'s healer by name and place, which the world keeps, and asked no more', async () => {
    const t = await Village.start(ruth);
    expect(t.glance.continuance?.said).toBe('Wenna is down, and no healer is known: somebody here may know of one.');
    expect(t.gold.map(a => [a.label, a.for])).toEqual([['Talk to Hob Ware', 'ask_after(t__hob,want_healer)']]);
    expect(await Village.ask(t, 'Hob Ware')).toBe('‘Ruth Coll,’ says Hob Ware. ‘At the shrine.’');
    expect(Village.told(t)).toEqual([['t__ruth', 't__shrine']]);
    expect(Village.asked(t)).toEqual([]);
    t.look();
    // And the page leads there, by a place it has never stood in.
    expect(t.gold.map(a => a.label)).toEqual(['To Tanner\'s Lane']);
    expect(t.glance.continuance?.said).toBe('Wenna is down, and nothing here mends them: carried to a healer, first.');
  });
  it('is answered in the manner of the one asked', async () => {
    const glad = await Village.start(`${ruth} Initially Assert manner(hob, manner_cheerful).`);
    expect(await Village.ask(glad, 'Hob Ware')).toBe('‘Ruth Coll, at the shrine,’ says Hob Ware. ‘Say I sent you.’');
    const short = await Village.start(`${ruth} Initially Assert manner(hob, manner_grim).`);
    expect(await Village.ask(short, 'Hob Ware')).toBe('‘Ruth Coll,’ says Hob Ware, and nods toward the shrine.');
  });
  it('sends the company on to the keeper of the road\'s talk, and the keeper has heard of the next town\'s healer', async () => {
    const t = await Village.start(wick);
    expect(await Village.ask(t, 'Hob Ware'))
      .toBe('‘Not me,’ says Hob Ware. ‘Ask Oswy Hart, at the Stag’s taproom. All the talk of the road comes there.’');
    // Sent to the innkeeper, the company asks nobody else on the green.
    expect([Village.told(t), Village.asked(t)]).toEqual([[['t__oswy', 't__taproom']], []]);
    await t.play('To the Stag\'s taproom');
    expect(Village.asked(t)).toEqual(['Ask Oswy Hart after a healer']);
    expect(await Village.ask(t, 'Oswy Hart')).toBe('‘None here,’ says Oswy Hart. ‘They speak of Mara Venn, over at Wick.’');
    expect(Village.told(t)).toContainEqual(['t__mara', 't__wick_shrine']);
    expect(Village.asked(t)).toEqual([]);
  });
  it('is answered no when nobody has heard of one, and is not asked again that day', async () => {
    const t = await Village.start('');
    await Village.ask(t, 'Hob Ware');
    await t.play('To the Stag\'s taproom');
    expect(await Village.ask(t, 'Oswy Hart')).toBe('‘No,’ says Oswy Hart. ‘None here, and none near that I have heard of.’');
    await t.play('To the green');
    expect(Village.asked(t)).toEqual([]);
  });
});
describe('a want of a world\'s own', () => {
  it('is asked after as a healer is, and answered by the people set to answer it', async () => {
    const ferry = `${ruth}
  Entity want_ferry: want "a way over the river".
  Person pike "Old Pike" at shrine { Role "the ferryman". Ancestry human. Peaceable. Pronouns he. }
  Initially Assert answersWant(pike, want_ferry). Initially Assert inNeedOf(party, want_ferry).`;
    const t = await Village.start(ferry, false);
    expect(Village.asked(t)).toEqual(['Ask Hob Ware after a way over the river', 'Ask Ansa Pell after a way over the river']);
    expect(await Village.ask(t, 'Ansa Pell')).toBe('‘Old Pike,’ says Ansa Pell. ‘At the shrine.’');
    expect(Village.told(t)).toEqual([['t__pike', 't__shrine']]);
  });
});
