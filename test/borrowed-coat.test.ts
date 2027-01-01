import { describe, expect, it } from 'bun:test';
import { TinyCrypt } from './support/tiny-crypt';
import type { Tiny } from './support/tiny';
import { QuestionAsked } from '../src/frame/question-asked';
import { Typography } from '../src/presentation/typography';

// What somebody hired wants against what the company came down for (OR-14041, DR-656; data/situations/borrowed-coat,
// staged by the village's own Kyr in the founder's vault): his best thing left on him, or taken; and what is done is
// kept, by whoever was hired, by whoever keeps the church, and by what was sold.
const thing = 't__v_crypt_prize', leave = 'Leave the founder what he wears', promise = 'Promise Hob it will be worn, and never sold';
class Coat {
  static readonly hob = `${TinyCrypt.hob} Initially Set hire(hob) to 6. Initially Assert byTheWeek(hob).
    Initially Assert dealsIn(v_merchant, trade_rare). Initially Set quantity(party, gold) to 6. Initially Assert settled(v_green).`;
  // In the vault with Hob, hired on the green for the week, the beast away from its bones.
  static async down(): Promise<Tiny> {
    const t = await TinyCrypt.start({ foe: 'rat', prize: 'ring' }, ['warrior'], `${TinyCrypt.errand} ${this.hob}
      Rule beast_gone when at(party, road) once { Retract at(v_crypt_foe, v_crypt_bones). Retract barsFrom(v_crypt_foe, v_crypt_bones).
        Retract fills(v_crypt_foe, v_crypt_slab). Retract unlit(v_crypt). Retract unlit(v_crypt_bones). Retract unlit(v_crypt_vault). }`);
    return t.play('To the green', 'Ask Hob to join', 'To the church', 'Down to the crypt', 'To the bone-house',
      'To the founder');
  }
  static readonly up = ['To the bone-house', 'To the crypt', 'Up to the church'];
  static along(t: Tiny): boolean { return t.journey.holds('travelsWith', 'hob', 'party'); }
  static has(t: Tiny): boolean { return t.journey.holds('carries', 'party', thing); }
  static coin(t: Tiny): number { return t.journey.measure('quantity', 'party', 'gold'); }
  static told(t: Tiny): string { return (t.leaf.exchange?.lines ?? []).map(l => l.text).join(' '); }
  // What the page tells of the place, held for no look, and its rows.
  static page(t: Tiny): { told: string; rows: string[] } {
    const place = QuestionAsked.drawn(t.session, { screen: t.screen, leaf: t.leaf }).question.place!;
    return { told: t.leaf.glanced!.situation.map(l => Typography.curl(l)).join(' '),
      rows: place.rows.map(r => r.label.split(' · ')[0]!) };
  }
  static async gather(t: Tiny): Promise<Tiny> {
    await t.perform(t.campaign.offered().find(o => o.schema === 'take_pile')!.id);
    return t;
  }
}

describe('somebody hired who will not have the dead robbed', () => {
  it('asks it in the vault, on the page itself, with the leaving and the gathering up both there to do', async () => {
    const t = await Coat.down();
    expect(Coat.page(t).told).toContain('‘Take the silver. Leave him the founder’s iron ring.');
    expect(Coat.page(t).rows).toEqual(expect.arrayContaining([leave, 'Gather up what lies here']));
    expect(t.journey.offers(promise)).toBe(false);
    // And no favour of his is asked on top of it (talirawe's had asked an hour at a wall two rooms on).
    expect(t.journey.measure('favourNext', 'clock')).toBeGreaterThanOrEqual(t.campaign.elapsed + 30);
  });
  it('left what he wears, he stays for nothing and for good, and the priest has a bed for whoever left it', async () => {
    const t = await Coat.down();
    await t.play(leave);
    // It was on the page before, and is on none after: what became of it is said by its name (OR-14380).
    expect(t.journey.latest).toContain('leaves him the founder\'s iron ring. \'Keep your wage. I will see this');
    await Coat.gather(t);
    expect([Coat.has(t), t.journey.holds('carries', 'party', 't__v_crypt_a')]).toEqual([false, true]);
    await t.play(...Coat.up);
    expect(t.journey.latest).toContain('he still has the founder\'s iron ring');
    expect([Coat.along(t), t.journey.measure('hire', 'hob'), t.journey.measure('hiredUntil', 'hob')]).toEqual([true, 0, 0]);
    // Offered no more, the ring is nobody's to take on another day.
    await t.play('Down to the crypt', 'To the bone-house', 'To the founder');
    expect(t.journey.offers('founder\'s iron ring')).toBe(false);
  });
  it('robbed with the rest, he gives his wage back at the top of the steps, and is won back by what is given back', async () => {
    const t = await Coat.gather(await Coat.down());
    expect(Coat.told(t)).toContain('Hob holds the light for you, and looks at the wall.');
    expect([Coat.has(t), Coat.along(t)]).toEqual([true, true]);
    await t.play(...Coat.up);
    expect(t.journey.latest).toContain('Buy him another.');
    expect([Coat.along(t), Coat.coin(t)]).toEqual([false, 6]);
    await t.play('To the green');
    expect(t.journey.offers('Ask Hob to join')).toBe(false);
    await t.play('Give Hob the founder');
    expect(t.journey.latest).toContain('He will not thank you');
    expect(Coat.has(t)).toBe(false);
    await t.play('Ask Hob to join');
    expect([Coat.along(t), Coat.coin(t)]).toEqual([true, 6]);
  });
  it('taken, may be put back while the company is still down there', async () => {
    const t = await Coat.gather(await Coat.down());
    await t.play('Put it back, and ask Hob to stay', ...Coat.up);
    expect([Coat.has(t), Coat.along(t), Coat.coin(t)]).toEqual([false, true, 0]);
  });
  it('promised that it will not be sold, he lets it be worn, and goes if it is', async () => {
    const t = await Coat.gather(await Coat.down());
    // The two answers left, side by side on the page.
    expect(Coat.page(t).rows).toEqual(expect.arrayContaining([promise, 'Put it back, and ask Hob to stay']));
    await t.play(promise);
    expect(t.journey.latest).toContain('Do not let me see it on a counter.');
    await t.play(...Coat.up, 'To the green', 'To the gate');
    expect([Coat.has(t), Coat.along(t)]).toEqual([true, true]);
    expect(t.journey.latest).toContain('Hob puts a hand over the founder\'s iron ring on the counter. \'Not that.\'');
    await t.perform(t.campaign.offered().find(o => o.schema?.startsWith('sell') && o.id.includes(thing))!.id);
    expect(Coat.told(t)).toContain('You said you needed it.');
    expect(Coat.along(t)).toBe(false);
  });
});
