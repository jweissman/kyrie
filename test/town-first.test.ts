import { describe, expect, it } from 'bun:test';
import type { Frame } from '../src/creation/protocol';
import { MenuTree } from '../src/frame/menu-tree';
import { ScreenViews } from '../src/presentation/screen-views';
import { GoldBreach } from './support/gold-breach';
import { HomeTown } from './support/home-town';
import { LevelEarned } from './support/level-earned';
import { Tiny } from './support/tiny';

// What the company needs of a town is had before its aim takes it out of there again (TownFirst, OR-13283): what it is
// owed, the sale of what it found, then a bed, and the road after them; only what this town can meet now, by whoever
// here pays, buys or lets a bed. Of the lives led home by the page three in six had gone out again with a bounty
// unclaimed, a friend at five of eight and a bed kept for them for nothing.
const four = (t: Tiny) => t.glance.acts.map(a => `${a.continues ? '*' : ''}${a.label}`);
// The first row taken until the company is on the road: each, in its words.
const walked = async (t: Tiny, to = 't__mill'): Promise<string[]> => {
  const out: string[] = [];
  while (t.where() !== to && out.length < 12) {
    const [first] = t.glance.acts;
    // The aim's step among them as it was, though the town's need is that step (GoldBreach): a company home with all it
    // could carry had the way to the sale led in the gold's place, and no gold on the page (28 December).
    expect(GoldBreach.of(t.campaign, t.glance, t.screen)).toBeUndefined();
    out.push(first!.label);
    await t.perform(first!.command!);
  }
  return out;
};
describe('a town come home to', () => {
  it('is left whole, paid and rested in seven presses, hurt, laden and owed as the company came', async () => {
    const t = await HomeTown.come(0.7, HomeTown.owed);
    expect(await walked(t)).toEqual(['To the gate, to sell the aquamarine', 'Claim from Osk the bounty on the rats',
      'Sell Osk the 2 things you found · 155 coin', 'To the long house, for a bed', 'Take a bed by the fire · 1 coin',
      'To the green', 'To the old mill']);
    expect(t.screen.party.every(m => m.hp === m.maxHp)).toBe(true);
    expect(t.screen.purse.coin).toBe(169);
  });
  // Talirawe's mage, a friend hurt beside her and the church's bed before her, was led out to the gate with one string
  // of beads and back over the green to the bed, at each of two homecomings (OR-13805).
  it('has the bed made where the company stands before the walk to a sale, and the sale on its way out', async () => {
    const t = await HomeTown.come(0.7);
    await t.play('^To the long house');
    expect(four(t).slice(0, 2)).toEqual(['*Take a bed by the fire · 1 coin', expect.stringMatching(/, to sell the aquamarine$/)]);
    expect(await walked(t)).toEqual(['Take a bed by the fire · 1 coin', 'To the gate, to sell the aquamarine',
      'Sell Osk the 2 things you found · 155 coin', 'To the green', 'To the old mill']);
  });
  it('has the aim\'s gold after what is needed, among four rows at most', async () => {
    // Under three quarters, the bed is what the gold leads to (Outing); over, the aim's own step.
    expect(four(await HomeTown.come(0.7, HomeTown.owed)))
      .toEqual(['To the gate, to sell the aquamarine', '*To the long house, for a bed']);
    const t = await HomeTown.come(0.8, HomeTown.owed);
    expect(four(t)).toEqual(['To the gate, to sell the aquamarine', '*To the old mill']);
    await t.play('^To the gate');
    expect(four(t).length).toBeLessThanOrEqual(4);
    expect(four(t).at(-1)).toBe('*To the green');
  });
  it('is gone through by the aim at once where nothing is needed, or nothing this town could meet', async () => {
    const whole = ['Initially Assert wontBuy(osk, gem).', 'Initially Assert wontBuy(osk, ring).'];
    expect(four(await HomeTown.come(1, ...whole))[0]).toBe('*To the old mill');
    // Hurt, with no coin for the bed and nobody to sell to.
    const poor = await HomeTown.come(0.7, ...whole, 'Initially Set quantity(party, gold) to 0.');
    expect(four(poor)[0]).toBe('*To the old mill');
  });
  // Kite's cleric was signed on as a digger for four coin, before her own road (28 December).
  it('has what it is owed for a thing done before the aim, and never a job on offer', async () => {
    const t = await HomeTown.come(1, 'Initially Assert wontBuy(osk, gem).', 'Initially Assert wontBuy(osk, ring).',
      'Relation signed(group).', `Topic sign with osk "Sign on with Osk as a digger" when day(clock) >= 1 and not signed(actor) once {
        Says "'Four in hand,' says Osk.". On discuss { Assert signed(actor). Increase quantity(actor, gold) by 4. } }`);
    await t.play('^To the gate');
    expect([t.screen.paying, four(t)[0]]).toEqual([['t__sign'], '*To the green']);
    const owed = await HomeTown.come(1, 'Initially Assert wontBuy(osk, gem).', 'Initially Assert wontBuy(osk, ring).', HomeTown.owed);
    await owed.play('^To the gate');
    expect(four(owed)[0]).toBe('Claim from Osk the bounty on the rats');
  });
  // S0's cleric, home with three hurt and a level to take: three tended, a press for each, and then to the bed. And
  // talirawe's warrior, who bought a draught as her aim asked, was led to sell it back at the next press (28 December).
  it('has the hurt mended by the night that is due, and a draught kept for when it is wanted', async () => {
    const tonic = ['Initially Assert wontBuy(osk, gem).', 'Initially Assert wontBuy(osk, ring).',
      `Kind day_tonic "a day tonic" is consumable worth 20 using "Heal (2d4) health to ally." described "Something warm.".
      Item tonic "a day tonic" is day_tonic at green. Initially Set pays(osk, day_tonic) to 12.`];
    const home = async (earned: boolean) => {
      const t = await HomeTown.come(0.4, ...tonic);
      if (earned) { LevelEarned.by(t.campaign); }
      return t.play('day tonic: Take', '^To the gate', '^To the green');
    };
    const spared = await home(false), t = await home(true), hurt = t.screen.party[1]!.id;
    expect(spared.glance.turn).toMatchObject({ who: hurt, choice: `mend:${hurt}` });
    expect([t.glance.turn?.who, four(t)[0]]).toEqual([hurt, '*To the long house, for a bed']);
    expect([...four(spared), ...four(t)].filter(l => l.includes('to sell'))).toEqual([]);
  });
  // Pufopude's warrior, sixteen finds on him: to the bed, back to sell them and to the bed again, twice (28 December).
  it('has the sale before the bed, though whoever buys has a question for the company', async () => {
    const t = await HomeTown.come(0.4, `Place mound "the barrow's mouth" is room outdoors.
      Passage pike "the barrow road" is path between gate and mound. Relation delved(group).
      Objective delve when not delved(party) toward mound "Go down into the barrow.".
      Topic news with osk "Ask Osk for the news" when true once {
      Says "'None. And how was the road?' says Osk.". }
    Topic fair with osk "Say it was fair" answering news when true once { Says "'Good,' says Osk.". }`);
    await t.play('^To the long house', '^To the green', '^To the gate', '^Ask Osk for the news', '^To the green',
      '^To the gate');
    expect(four(HomeTown.hurt(t, 0.4, 0).follow('delve')).slice(0, 2)).toEqual(['Talk to Osk', '*To the long house, for a bed']);
  });
  // Fowigono's mage, in the church her life began in, went down again with four finds unsold (28 December).
  it('has the shop by its way out of doors, from a house that the company has never gone there from', async () => {
    const t = await Tiny.start(`Place ley "Ley" is settlement. Place church "the church" is room within ley.
      Place green "the green" is room within ley outdoors. Place gate "the gate" is room within ley outdoors.
      Place crypt "the crypt" is room within ley underground.
      Passage door "the church door" is door between church and green.
      Passage lane "the lane" is path between green and gate taking 2 minutes.
      Passage stair "the stair" is path between church and crypt taking 1 minutes.
      Person osk "Osk" at gate { Role "a trader". Ancestry human. Peaceable. Pronouns he. }
      Initially Assert buysValuables(osk). Initially Set quantity(osk, gold) to 500. Item gem is aquamarine at church.
      Company party "You" of 1 at church. Objective deep when not been(party, crypt) toward crypt "Go down to {crypt}.".
      Goal false.`, { horizon: ['care', 'needs', 'services', 'belongings', 'inhabitants', 'people'] });
    await t.follow('deep').play('aquamarine: Take');
    expect(four(t)).toEqual(['To the green, to sell the aquamarine', '*Down to the crypt']);
  });
  // Of the led lives' fifty-seven goings out of a town, two were from a page that offered a bed for the night as well,
  // one of them to the woods at midnight with 204 coin (29 December, OR-13428).
  it('is not left by the road at night, while it has a bed the company can pay for', async () => {
    expect(four(await HomeTown.at('17:00'))[0]).toBe('*To the old mill');
    const late = await HomeTown.at('22:00');
    expect(await walked(late)).toEqual(['To the long house, for a bed', 'Take a bed by the fire · 1 coin', 'To the green',
      'To the old mill']);
    expect(late.screen.expedition.daylight).toBe('day');
    expect(late.screen.expedition.daylight).toBe('day');
    expect(four(await HomeTown.at('22:00', { gold: 0 }))[0]).toBe('*To the old mill');
    // Nor for the woods on its own ground; and what lies under it is no darker by night.
    expect(four(await HomeTown.at('22:00', { to: 'glade' }))[0]).toBe('To the long house, for a bed');
    expect(four(await HomeTown.at('22:00', { to: 'vault' }))[0]).toBe('*Down to the vault');
  });
  // S0's warrior came up from seven of fifteen goings down with no new room seen, hungry within the hour each time
  // (28 December).
  describe('has food for the way below', () => {
    const below = (gold: number, more = '') => Tiny.start(`${more} Place ley "Ley" is settlement.
      Place church "the church" is room within ley indoors. Place green "the green" is room within ley outdoors.
      Place gate "the gate" is room within ley outdoors. Place crypt "the crypt" is room within ley underground.
      Place barrow "the barrow" is room within ley underground.
      Passage door "the church door" is door between church and green.
      Passage lane "the lane" is path between green and gate taking 2 minutes.
      Passage stair "the stair" is path between church and crypt taking 1 minutes.
      Passage hole "the hole" is path between crypt and barrow taking 1 minutes.
      Person osk "Osk" at gate { Role "a trader". Ancestry human. Peaceable. Pronouns he. Sells rations for 2 coin from 6. }
      Company party "You" of 1 at gate. Initially Set quantity(party, gold) to ${gold}.
      Objective deep when not been(party, barrow) toward barrow "Go down to {barrow}.".
      Goal false.`, { horizon: ['care', 'needs', 'services', 'belongings', 'inhabitants', 'people'] });
    // Back at the gate the way is all known ground, and is walked whole (OR-13449).
    const down = ['^To the green', '^To the church', '^Down to the crypt', '^Up to the church'];
    it('for two goings down, and none before the first', async () => {
      const t = (await below(20)).follow('deep');
      expect(four(t)).toEqual(['*To the green']);
      await t.play(...down);
      expect(four(t)).toEqual(['To the gate, for food', '*Down to the crypt']);
      expect(await walked(t, 't__crypt')).toEqual(['To the gate, for food', 'Buy 2 rations from Osk · 4 coin',
        'To the crypt']);
      expect(t.screen.purse).toMatchObject({ coin: 16, rations: 2 });
    });
    it('as far as the coin goes', async () => {
      const t = (await below(3)).follow('deep');
      await t.play(...down);
      expect(await walked(t, 't__crypt')).toEqual(['To the gate, for food', 'Buy one ration from Osk · 2 coin',
        'To the crypt']);
      const poor = (await below(1)).follow('deep');
      await poor.play(...down);
      expect(four(poor)).toEqual(['*Down to the crypt']);
    });
    // Three presses of a homecoming's nine had been one ration, then another, then another (29 December).
    it('with the meal it goes without, at one press, one gone hungry', async () => {
      const t = (await below(20, 'Rule due when nextMeal(party) == 72 once { Set nextMeal(party) to 0. }')).follow('deep');
      await t.play('^Wait a while');
      expect(four(t)[0]).toBe('*Buy one ration from Osk · 2 coin');
      await t.play(...down, '^To the green', '^To the gate');
      expect(four(t)[0]).toBe('*Buy 3 rations from Osk · 6 coin');
      await t.perform(t.glance.acts[0]!.command!);
      expect(t.screen.purse).toMatchObject({ coin: 14, rations: 2 });
      expect(t.screen.expedition.hungry).toBe(false);
      expect(four(t)[0]).toBe('*To the crypt');
    });
    it('sold on the counter as many at once as it lacks and can pay for, before one', async () => {
      const wares = async (gold: number) => {
        const t = await below(gold), screen = ScreenViews.drawn(t.campaign, t.screen, ['trade']);
        const frame = MenuTree.framed({ screen, leaf: t.leaf } as Frame) as Frame;
        const { talk } = MenuTree.question(frame, { kind: 'talk', with: 't__osk', page: 0, trading: true });
        return talk!.rows.filter(r => /ration/.test(r.label)).map(r => [r.label, r.priced?.coin]);
      };
      expect(await wares(4)).toEqual([['2 rations', 4], ['A ration', 2]]);
      expect(await wares(3)).toEqual([['Buy a ration', 2]]);
    });
  });
  it('waits on an aim that the day would take', async () => {
    const now = (await HomeTown.come(0.7)).journey.measure('watch', 'clock');
    const t = await HomeTown.come(0.7, `Relation drowned(entity). Relation raised(group). Entity boy: entity "the boy".
      Rule tide when watch(clock) >= ${now + 12} and not drowned(boy) { Assert drowned(boy). }
      Topic sent with ruth "Send Ruth for the boy" when not raised(party) once { Says "'I'll go,' says Ruth.".
        On discuss { Assert raised(party). } }
      Objective save when not drowned(boy) and not raised(party) toward mill "The boy is at {mill}, and the tide due.".`);
    expect(four(t.follow('save'))[0]).toBe('*To the old mill');
  });
  it('leads no longer to a need left standing there, once its row has stood as long as any may', async () => {
    const t = await HomeTown.come(0.7);
    for (let i = 0; i < 24 && !t.glance.acts[0]!.continues; i++) { await t.play('^Wait a while'); }
    expect(t.glance.acts[0]!.continues).toBe(true);
  });
});
describe('a buyer in the town turned cold on the company', () => {
  // Sent to the gate to sell what she had found, talirawe's mage was told "Not you", and led straight back down past
  // three ways to mend it: goods worth 144 coin went unsold through four homecomings (OR-13800).
  it('has first what brings round the only buyer, turned cold on it, and then the sale', async () => {
    const cold = ['Initially Assert refusesService(osk, party).', 'Initially Assert soured(osk, party).'];
    const t = await HomeTown.come(1, ...cold);
    await t.play('^To the gate');
    expect(four(t)).toEqual([expect.stringMatching(/^Pay Osk three coin/), '*To the green']);
    await t.perform(t.glance.acts[0]!.command!);
    expect(four(t)[0]).toBe('Sell Osk the 2 things you found · 155 coin');
    // Nor where he would have none of it whatever was done, nor with nothing to sell him.
    for (const more of [cold.slice(0, 1), [...cold, 'Initially Assert wontBuy(osk, gem).', 'Initially Assert wontBuy(osk, ring).']]) {
      const shut = await HomeTown.come(1, ...more);
      await shut.play('^To the gate');
      expect(four(shut)[0]).toBe('*To the green');
    }
  });
});
