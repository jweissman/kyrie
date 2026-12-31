import { describe, expect, it } from 'bun:test';
import { HonestPlayer } from './support/honest-player';
import { Tiny } from './support/tiny';

// In the dark one answer is given, and it helps (OR-13925): on to the daylight; a light that will show something here;
// one that can be had; a lit place that a way goes on from. Else the page says what is in the way, and leads by nothing
// that would change nothing. Each place in miniature, as a player met it, and what follows the page led from it.
const land = 'Place land "the land" is region. Place vale "the vale" is wilderness within land.';
const mere = 'Place mere "Mere" is settlement. Place green "the green" is room within mere outdoors.';
const under = (at: string, ...rooms: [string, string][]) => rooms.map(([id, name]) =>
  `Place ${id} "${name}" is room within ${at} underground 1 down. Initially Assert unlit(${id}).`).join('\n');
class Dark {
  static async at(kyr: string, to: string[], gear?: string[]): Promise<Tiny> {
    const t = await Tiny.start(`${kyr} Goal false.`, { seed: 'shock0',
      party: [{ name: 'Wenna', raceId: 'human', classId: 'warrior', ...gear ? { gear } : { outfit: 'own' } }] as never,
      horizon: ['belongings', 'inhabitants', 'exploring', 'needs', 'care', 'services'] });
    t.follow('aim');
    for (const place of to) { await this.go(t, place); }
    return t;
  }
  static async go(t: Tiny, place: string): Promise<void> {
    const way = t.screen.exits.find(e => e.destination.id === `t__${place}`);
    await t.perform(way!.acts.find(a => a.does === 'go')!.command!);
  }
  static page(t: Tiny) {
    return { gold: t.gold.map(a => a.label), led: t.glance.acts.map(a => a.label), need: t.glance.need ?? [] };
  }
  // Where the page alone takes whoever follows it, by place, until it leads nowhere new or the aim is met.
  static async led(t: Tiny, most = 9): Promise<string[]> {
    const h = new HonestPlayer(t.session), been = [t.where()!.slice(3)];
    for (let i = 0; i < most && t.campaign.world.one('at', 'party') && await h.step(); i++) {
      if (t.where()!.slice(3) !== been.at(-1)) { been.push(t.where()!.slice(3)); }
    }
    return been;
  }
  // Two rooms gone between and between again, nothing changed: which none of these may be led to do.
  static fro(been: readonly string[]): boolean {
    return been.some((p, i) => i > 2 && p === been[i - 2] && been[i - 1] === been[i - 3]);
  }
}

describe('in the dark', () => {
  // At the meadow stile on the Seventh Dark, a torch and then a candle were led to and lit, and showed nothing
  // (OR-13215).
  it('leads to no light where light dies, but on', async () => {
    const t = await Dark.at(`${land}
      Place road "the fen road" is room within vale outdoors. Place stile "the meadow stile" is room within vale outdoors.
      Place reeds "the reed-bed" is room within vale outdoors. Place rise "the rise" is room within vale outdoors.
      Passage gap "the gap" is path between road and stile. Passage plank "the planks" is path between stile and reeds.
      Passage dry "the dry way" is path between reeds and rise.
      Initially Assert lightless(stile). Initially Assert lightless(reeds). Company party "You" of 1 at road.
      Objective aim when not been(party, rise) toward rise "Come to {rise}.".`, ['stile'], ['torch', 'candle']);
    expect(t.screen.dark).toBeTruthy();
    expect(Dark.page(t)).toEqual({ gold: ['To the reed-bed'], led: ['To the reed-bed'], need: ['No light shows here'] });
    expect(await Dark.led(t, 2)).toEqual(['stile', 'reeds', 'rise']);
    expect(t.campaign.history.map(e => e.action).filter(a => /light/.test(a ?? ''))).toEqual([]);
  });
  // At the foot of the old air shaft, the aim up in the wood and a torch to hand, both had been gold (OR-10868).
  it('leads up to the daylight alone where the aim goes on there, the light plain', async () => {
    const t = await Dark.at(`${land}
      Place wood "the wood" is room within vale outdoors. Place stone "the grey stone" is room within vale outdoors.
      Place workings "the old workings" is site within vale.
      ${under('workings', ['foot', 'the foot of the shaft'], ['level', 'the level'])}
      Passage ride "the ride" is path between wood and stone. Passage air "the air shaft" is stair between wood and foot.
      Passage cut "the cut" is passage between foot and level. Company party "You" of 1 at wood.
      Objective aim when not been(party, stone) toward stone "Come to {stone}.".`, ['foot'], ['torch']);
    expect(Dark.page(t)).toEqual({ gold: ['Out to the wood'], led: ['Out to the wood', 'Light a torch'],
      need: ['Dark, a light to hand'] });
    expect(await Dark.led(t, 2)).toEqual(['foot', 'wood', 'stone']);
  });
  // The one way to a light by a wolf, a ranger was led to it in gold, and back, and to it again (OR-12532).
  it('leads in gold to no light past what is beyond the company, and says where it is', async () => {
    const t = await Dark.at(`${mere}
      ${under('mere', ['under', 'the undercroft'], ['face', 'the old working face'], ['vault', 'the sealed vault'])}
      Passage hole "the hole" is stair between green and face. Passage cut "the cut" is passage between face and under.
      Passage arch "the arch" is passage between under and vault. Company party "You" of 1 at green.
      Person rook "Captain Rook" at face { Role "a sell-sword". Ancestry human. Calling warrior. Level 8.
        Temperament territorial. Lair face. }
      Relation opened(place). Objective aim when not opened(vault) toward vault "See what is in {vault}.".`,
    ['face', 'under']);
    const said = 'The way to a light is by the old working face, where Captain Rook is.';
    expect(Dark.page(t)).toEqual({ gold: [], led: ['To the old working face'], need: ['No light', said] });
    // Come up to the green for a light, and none to be had, it is not led down again to come up for one.
    expect(await Dark.led(t)).toEqual(['under', 'face', 'green']);
    expect(t.look().glance.acts).toEqual([]);
  });
  // In the cut gallery under the old quarry with nothing to light, the way toward the nearest light led to a den whose
  // one way out was the gallery, and there the way back out, to and fro (OR-11036).
  const quarry = (on = '') => `${mere}
      Place quarry "the old quarry" is site. Place pit "the quarry pit" is room within quarry outdoors.
      ${under('quarry', ['gallery', 'the cut gallery'], ...on ? [[on, `the ${on}`] as [string, string]] : [])}
      Place den "the den" is room within quarry underground 1 down.
      Passage road "the road" is road between green and pit taking 20 minutes.
      Passage cut "the cut" is shaft between pit and gallery one way.
      Passage low "the low way" is passage between gallery and den. Company party "You" of 1 at green.
      ${on ? `Passage more "the way on" is passage between gallery and ${on}.` : ''}
      Relation cleared(group). Objective aim when not cleared(party) toward quarry "See what is in {quarry}.".`;
  it('leads to no lit room that goes nowhere but back', async () => {
    const t = await Dark.at(quarry(), ['pit', 'gallery', 'den', 'gallery']);
    expect(Dark.page(t).gold).toEqual([]);
    expect(Dark.page(t).need).toEqual(['No light', 'Your aim\'s way goes into the dark, and you have nothing to see by.']);
    expect(Dark.fro(await Dark.led(t))).toBe(false);
  });
  it('leads on past it where a way does go on, and not between the two', async () => {
    const t = await Dark.at(quarry('drift'), ['pit', 'gallery', 'den']), been = await Dark.led(t);
    expect(Dark.fro(been)).toBe(false);
    expect(been).toContain('drift');
  });
});
