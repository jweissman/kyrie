import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';

// With nothing to see by, the way into the dark is not the aim's next step, and the company is told why: a lone
// ranger whose candle had burned down was led down into the dark cellar and back up four times over (the laboratory's
// lost turns, Gate 1).
const store = `
  Place store "the corn-store" is room indoors.
  Place cellar "the cellar" is room underground.
  Passage trapdoor "the trapdoor" is stair between store and cellar.
  Initially Assert unlit(cellar).
  Company party "You" of 1 at store.
  Objective rats when true toward cellar "Clear the rats out of {cellar}.".
  Goal false.`;

// The lights burned down or lost.
class Dark {
  static out(t: Tiny) {
    const lights = new Set(t.world.related('lightsUp').map(r => r.args[0]!));
    const c = t.campaign as unknown as { world: { apply(c: unknown[]): unknown }; commit(w: unknown): void };
    c.commit(c.world.apply(t.world.related('ownedItem').filter(r => lights.has(t.world.one('itemKind', r.args[0]!) ?? ''))
      .map(r => ({ kind: 'retract', call: { kind: 'call', name: 'ownedItem', args: r.args } }))));
  }
}
describe('the way into the dark, with nothing to see by', () => {
  it('is not gold, and the need says why', async () => {
    const t = await Tiny.start(store, { horizon: ['belongings'] });
    Dark.out(t);
    t.follow('rats');
    expect(t.gold).toEqual([]);
    expect(t.glance.need ?? []).toContain('No light');
    expect([t.costs.region, t.costs.world]).toEqual([undefined, undefined]);
  });
  it('is gold with a light to hand', async () => {
    const t = await Tiny.start(store, { horizon: ['belongings'] });
    const lights = new Set(t.world.related('lightsUp').map(r => r.args[0]!));
    expect(t.world.related('ownedItem').some(r => lights.has(t.world.one('itemKind', r.args[0]!) ?? ''))).toBe(true);
    t.follow('rats');
    expect(t.gold.map(a => a.label)).toEqual([expect.stringMatching(/cellar/)]);
  });
  it('leads by whoever sells a light', async () => {
    const t = await Tiny.start(`${store.replace('Goal false.', '')}
      Place shop "the chandler's" is room indoors.
      Passage shop_door "the chandler's door" is door between store and shop.
      Person nell "Nell" at shop { Role "a chandler". Ancestry human. Peaceable. Pronouns she. Sells candle for 1 coin from 9. }
      Initially Set quantity(party, gold) to 2.
      Goal false.`, { horizon: ['services', 'inhabitants'] });
    // Been in the chandler's already, doing nothing there: still the way to a light (a monk in the laboratory).
    for (let n = 0; n < 2; n++) {
      await t.perform('go(t__shop_door,t__shop)');
      await t.perform('go(t__shop_door,t__store)');
      t.follow();
    }
    Dark.out(t);
    t.follow('rats');
    expect(t.gold.map(a => a.label)).toEqual([expect.stringMatching(/chandler/)]);
  });
  // In the dark already, the way out is through it: fled to the undercroft with the candle gone, the way up toward
  // the one the aim names had not been gold (the laboratory).
  it('leads out through the dark, from the dark', async () => {
    const t = await Tiny.start(`
      Place town "Lowmouth" is settlement.
      Place green "the landing" is room within town outdoors.
      Place shop "Mik's salt-house" is room within town indoors.
      Place cellar "the cellar" is room within town underground 1 down.
      Place under "the undercroft" is room within town underground 2 down.
      Passage shop_door "the shop door" is door between green and shop.
      Passage stair "the stair" is stair between green and cellar.
      Passage arch "the arch" is passage between cellar and under.
      Initially Assert unlit(cellar). Initially Assert unlit(under).
      Company party "You" of 1 at green.
      Person mik "Mik" at shop { Role "a salter". Ancestry human. Peaceable. Pronouns he. }
      Objective job when true toward mik "Ask Mik about the rats.".
      Goal false.`, { horizon: ['belongings'], unread: true });
    await t.perform('go(t__stair,t__cellar)');
    await t.perform('go(t__arch,t__under)');
    Dark.out(t);
    t.follow('job');
    expect(t.gold.map(a => a.label)).toEqual(['Out to the landing, for a light']);
  });
  // Two steps off by the town's ways, the chandler's is still the way to a light: a monk in the laboratory, out of
  // light in the corn-store with coin in hand, had been led nowhere (Gate 1).
  it('leads to the light-seller across the town', async () => {
    const t = await Tiny.start(`
      Place town "Lowmouth" is settlement.
      Place green "the landing" is room within town outdoors.
      Place store "the corn-store" is room within town indoors.
      Place shop "the chandler's" is room within town indoors.
      Place cellar "the cellar" is room within town underground.
      Passage store_door "the store door" is door between green and store.
      Passage shop_door "the chandler's door" is door between green and shop.
      Passage trapdoor "the trapdoor" is stair between store and cellar.
      Initially Assert unlit(cellar).
      Company party "You" of 1 at green.
      Person nell "Nell" at shop { Role "a chandler". Ancestry human. Peaceable. Pronouns she. Sells candle for 1 coin from 9. }
      Initially Set quantity(party, gold) to 2.
      Objective rats when true toward cellar "Clear the rats out of {cellar}.".
      Goal false.`, { horizon: ['services'], unread: true });
    await t.perform('go(t__shop_door,t__shop)');
    await t.perform('go(t__shop_door,t__green)');
    await t.perform('go(t__store_door,t__store)');
    Dark.out(t);
    t.follow('rats');
    expect(t.gold.map(a => a.label)).toEqual([expect.stringMatching(/chandler|landing/)]);
  });
  // At a mine's mouth, the light burned out and more of it unseen within: the gold goes out toward the town, where a
  // light is had, and no row leads back into the dark (a lone warrior had been led in and out of one five times over).
  it('leads out toward the town from the mouth of the dark', async () => {
    const t = await Tiny.start(`
      Place town "Lowmouth" is settlement.
      Place green "the landing" is room within town outdoors.
      Place road "the cart road" is room outdoors.
      Place mine "the old workings" is site.
      Place mouth "the mouth" is room within mine outdoors.
      Place adit "the adit" is room within mine underground.
      Place stope "the stope" is room within mine underground.
      Passage cart "the ruts" is path between green and road.
      Passage track "the track" is path between road and mouth.
      Passage timber "the timbers" is passage between mouth and adit.
      Passage fall "the fall" is passage between adit and stope.
      Initially Assert unlit(adit). Initially Assert unlit(stope).
      Company party "You" of 1 at green.
      Objective ore when true toward stope "See {stope}.".
      Goal false.`, { horizon: ['belongings'], unread: true });
    await t.through(...['cart,t__road', 'track,t__mouth', 'timber,t__adit', 'timber,t__mouth'].map(way => `go(t__${way})`));
    Dark.out(t);
    t.follow('ore');
    expect(t.gold.map(a => a.label)).toEqual([expect.stringMatching(/cart road/)]);
    expect(t.glance.need ?? []).toContain('No light');
    expect(t.glance.acts.filter(a => /adit/.test(a.label) && a.why !== 'way')).toEqual([]);
  });
  // Nor from the town, of a site it has been in and found dark: a warrior with no torch left was led from the landing
  // down to the barrow's court, and out of it again, three trips, nothing new in the last (OR-12188).
  it('is not set out for from the town, the way to a light the step instead', async () => {
    const t = await Tiny.start(`
      Place town "Lowmouth" is settlement.
      Place green "the landing" is room within town outdoors.
      Place shop "the chandler's" is room within town indoors.
      Place road "the cart road" is room outdoors.
      Place mine "the old workings" is site.
      Place mouth "the mouth" is room within mine outdoors.
      Place adit "the adit" is room within mine underground.
      Place stope "the stope" is room within mine underground.
      Passage shop_door "the chandler's door" is door between green and shop.
      Passage cart "the ruts" is path between green and road.
      Passage track "the track" is path between road and mouth.
      Passage timber "the timbers" is passage between mouth and adit.
      Passage fall "the fall" is passage between adit and stope.
      Initially Assert unlit(adit). Initially Assert unlit(stope).
      Person nell "Nell" at shop { Role "a chandler". Ancestry human. Peaceable. Pronouns she. Sells candle for 1 coin from 9. }
      Company party "You" of 1 at green. Initially Set quantity(party, gold) to 2.
      Objective ore when not been(party, stope) toward mine "See the end of {mine}.".
      Goal false.`, { horizon: ['services', 'exploring'], unread: true });
    await t.through(...['shop_door,t__shop', 'shop_door,t__green', 'cart,t__road', 'track,t__mouth', 'timber,t__adit',
      'timber,t__mouth', 'track,t__road', 'cart,t__green'].map(way => `go(t__${way})`));
    t.follow('ore');
    expect(t.gold.map(a => a.label)).toEqual([expect.stringMatching(/old workings/)]);
    Dark.out(t);
    t.follow('ore');
    expect(t.gold.map(a => a.label)).toEqual([expect.stringMatching(/chandler/)]);
    expect(t.glance.acts.filter(a => /old workings/.test(a.label))).toEqual([]);
  });
});
