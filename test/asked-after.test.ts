import { describe, expect, it } from 'bun:test';
import { Tiny } from './support/tiny';
import type { CreatureStore } from '../src/creature-store';
import { Outing } from '../src/presentation/outing';
import { QuestionAsked } from '../src/frame/question-asked';
import type { Frame } from '../src/creation/protocol';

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
const ways = ['plead_need', 'coin_down', 'press_for'];
class Village {
  static async start(more: string, hurt = true): Promise<Tiny> {
    const t = await Tiny.start(`${holm}${more}`, { party, horizon: ['care', 'needs', 'services', 'belongings'] });
    return hurt ? this.down(t) : t;
  }
  // Wenna down and Tam at three, her wounds' binding tried and failed: a healer, now.
  static hurt(t: Tiny, hp: number[]): Tiny {
    const store = (t.campaign as unknown as { creatures: CreatureStore }).creatures;
    const lease = store.acquire([...t.campaign.readout.partyIds]);
    try { hp.forEach((n, i) => { lease.creatures[i]!.state.hp = n; }); lease.commit(lease.creatures); }
    finally { lease.release(); }
    t.campaign.refreshProjection();
    return t.follow('onward');
  }
  static async down(t: Tiny): Promise<Tiny> {
    this.hurt(t, [3, 0]);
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
  static async kept(): Promise<Tiny> {
    const t = await Village.start(`${ruth} Initially Assert manner(hob, manner_grim).
      Topic hob_cattle with hob "Ask Hob Ware about the cattle" when true once { Says "'Thin,' says Hob Ware.". }`);
    expect(await Village.ask(t, 'Hob Ware')).toBe('‘Who is asking?’ says Hob Ware.');
    return t;
  }
  static won(t: Tiny): string[] { return t.campaign.offered().filter(o => ways.includes(o.schema ?? '')).map(o => o.name); }
  static async by(t: Tiny, schema: string): Promise<string> {
    await t.perform(t.campaign.offered().find(o => o.schema === schema)!.id);
    return (t.leaf.exchange?.lines ?? []).map(l => l.text).join(' ');
  }
  static coin(t: Tiny): number { return t.world.number({ kind: 'call', name: 'quantity', args: ['party', 'gold'] } as never); }
}
describe('asking after a healer', () => {
  it('is asked of nobody by a company that is whole, and of anybody by one with somebody laid low', async () => {
    expect(Village.asked(await Village.start(ruth, false))).toEqual([]);
    const t = await Village.start(ruth);
    expect(Village.asked(t)).toEqual(['Ask Hob Ware after a healer', 'Ask Ansa Pell after a healer']);
    await t.play('Talk to Hob Ware');
    // (Ansa Pell is asked on the place's page, and not among what is said to Hob: DR-591.)
    // And the way on from the talk is the hour beside Wenna that stops the bleeding (OR-14239, OR-13285).
    expect(Village.talk(t)).toEqual(['Ask after a healer', 'Bind Wenna\'s wounds']);
  });
  // The son asleep on a wet sail had been asked first of all for a bed (OR-14403).
  it('is asked of nobody who is asleep, nor of one who has lain down and wakes to be spoken with', async () => {
    const t = await Village.start(`${ruth} Initially Assert asleep(hob). Initially Assert restsAbed(ansa).`);
    expect(Village.asked(t)).toEqual([]);
  });
  it('is answered with their own town\'s healer by name and place, which the world keeps, and asked no more', async () => {
    const t = await Village.start(ruth);
    expect(t.glance.continuance?.said).toBe('Wenna is down, and no healer is known: somebody here may know of one.');
    expect(t.gold.map(a => [a.label, a.for])).toEqual([['Talk to Hob Ware', 'ask_after(t__hob,want_healer)']]);
    expect(await Village.ask(t, 'Hob Ware')).toBe('‘Ruth Coll,’ says Hob Ware. ‘At the shrine.’');
    // It is what is told of the asking, as a topic's answer is, and no event by the way.
    expect(t.leaf.exchange?.lines.map(l => l.kind)).toEqual(['telling']);
    expect(Village.told(t)).toEqual([['t__ruth', 't__shrine']]);
    expect(Village.asked(t)).toEqual([]);
    t.look();
    // And the page leads there, by a place it has never stood in.
    expect(t.gold.map(a => a.label)).toEqual(['To Tanner\'s Lane']);
    expect(t.glance.continuance?.said).toBe('Wenna is down, and nothing here mends them: carried to a healer, first.');
  });
  // Nobody down, and Tam at three: to turn back is the same promise (Outing), and with nobody known to mend him the
  // page asks, says why, and once told leads there.
  it('is asked by one only hurt, whom the page leads to ask and then to the healer told of', async () => {
    const t = Village.hurt(await Village.start(ruth, false), [3]);
    expect(t.glance.turn).toMatchObject({ why: 'hurt', choice: 't__hob#talk',
      said: 'You are hurt, and no healer is known: somebody here may know of one.' });
    expect(t.gold.map(a => [a.label, a.for])).toEqual([['Talk to Hob Ware', 'ask_after(t__hob,want_healer)']]);
    await Village.ask(t, 'Hob Ware');
    expect(t.look().gold.map(a => a.label)).toEqual(['To Tanner\'s Lane, toward a bed']);
    expect(t.glance.turn?.said).toBe(Outing.hurt);
  });
  // A town keeps a priest and a leech, and an inn, a shop and a shrine all hear its talk: one of them is named.
  it('names one, where there are two to name', async () => {
    const two = await Village.start(`${ruth}
      Person mab "Mab Orr" at shrine { Role "a leech". Ancestry human. Peaceable. Pronouns she.
        Offers healing "a poultice" for 1 coin. }`);
    expect(await Village.ask(two, 'Hob Ware')).toBe('‘Ruth Coll,’ says Hob Ware. ‘At the shrine.’');
    const talk = await Village.start(`
      Person nell "Nell Hart" at taproom { Role "a merchant". Ancestry human. Peaceable. Pronouns she. }
      Initially Assert hearsTalk(nell, holm, shop_talk).`);
    expect(await Village.ask(talk, 'Hob Ware')).not.toContain('Nell Hart');
    expect(Village.told(talk)).toEqual([['t__oswy', 't__taproom']]);
  });
  it('is answered in the manner of the one asked', async () => {
    const glad = await Village.start(`${ruth} Initially Assert manner(hob, manner_cheerful).`);
    expect(await Village.ask(glad, 'Hob Ware')).toBe('‘Ruth Coll, at the shrine,’ says Hob Ware. ‘Say I sent you.’');
    const short = await Village.start(`${ruth} Initially Assert manner(hob, manner_grim). Initially Assert wonOver(hob, party).`);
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
// The close-mouthed keep a known answer back (DR-524, OR-13324). The need plainly told wins it, or misses and leaves
// only the purse; a coin wins it surely; a hard word wins it or shuts them to that company for good.
describe('an answer kept back', () => {
  it('is kept by one close-mouthed, who tells nothing and sends nobody on, and is won three ways', async () => {
    const t = await Village.kept();
    expect([Village.told(t), Village.won(t)]).toEqual([[],
      ['Tell Hob Ware the need plainly', 'Put a coin down for Hob Ware', 'Press Hob Ware for it']]);
    // They are the company's answers to his question, and the page till one is given, with the way on from him in the
    // aim's gold (OR-14163): his cattle, which nobody sent the company to ask about, wait. The two words say how they
    // look, and that each is tried once.
    await t.play('Talk to Hob Ware');
    const frame = { screen: t.screen, leaf: t.leaf } as Frame;
    expect((QuestionAsked.settle(t.session, frame).talk?.rows ?? []).map(r => r.label)).toEqual([
      'Tell Hob Ware the need plainly · an even chance · one try', 'Put a coin down for Hob Ware',
      'Press for it · an even chance · one try', 'Take your leave']);
  });
  it('is bought for a coin, which he keeps, and he answers that company from then on', async () => {
    const t = await Village.kept(), had = Village.coin(t);
    expect(await Village.by(t, 'coin_down')).toContain('‘Ruth Coll,’ says Hob Ware, and nods toward the shrine.');
    expect([Village.coin(t), Village.told(t), Village.won(t)]).toEqual([had - 1, [['t__ruth', 't__shrine']], []]);
  });
  it('is won by the need plainly told, or lost by it: then only the purse is left with him, and another may be asked',
    async () => {
      const won = await Village.kept();
      won.journey.roll('pass');
      expect(await Village.by(won, 'plead_need')).toContain('nods toward the shrine');
      const lost = await Village.kept();
      lost.journey.roll('fail');
      expect(await Village.by(lost, 'plead_need')).toContain('‘Not my trouble,’ says Hob Ware.');
      expect([Village.told(lost), Village.won(lost), Village.asked(lost)])
        .toEqual([[], ['Put a coin down for Hob Ware'], ['Ask Ansa Pell after a healer']]);
      expect(await Village.by(lost, 'coin_down')).toContain('nods toward the shrine');
    });
  it('is pressed out of him by a hard word, or he is shut to that company for good', async () => {
    const t = await Village.kept();
    t.journey.roll('pass');
    expect(await Village.by(t, 'press_for')).toContain('nods toward the shrine');
    const shut = await Village.kept();
    shut.journey.roll('fail');
    expect(await Village.by(shut, 'press_for')).toContain('Hob Ware looks at you, and says nothing.');
    expect([Village.told(shut), Village.won(shut)]).toEqual([[], []]);
  });
  it('is let go when another has given it: no way is left with him of winning what the company knows', async () => {
    const t = await Village.kept();
    expect(await Village.ask(t, 'Ansa Pell')).toBe('‘Ruth Coll,’ says Ansa Pell. ‘At the shrine.’');
    expect(Village.won(t)).toEqual([]);
  });
});
