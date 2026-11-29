import { describe, expect, it } from 'bun:test';
import { StandingTown as S } from '../support/standing-town';
import type { Tiny } from '../support/tiny';

// Trader 2's path to companionship (OR-2521; data/generation/town/bond.kyrt's dealer group on data/rules/bonds.kyr),
// act by act in the fragment of the first town (StandingTown), on its horizon: what fetches a price asked once the
// matter is; what grows wild sold, hung over the fire; the lead given once the company is known, followed and told
// back, chalked by the door; a find out of the ground sold to her rather than elsewhere, on top in the chest; no
// companionship before trust, and at six she comes for nothing, Trader 1 keeping the house. Each raises her standing by
// what it is worth and by one more where her drawn role esteems it, and each is broken and restored: the template's
// own lines edited, the property seen to fail.
const keeper = S.nature('provider'), marshal = S.nature('fieldmarshal', 'rational'), teacher = S.nature('teacher', 'idealist');
const healer = S.nature('healer', 'idealist');
type Edit = (l: string) => string;
const start = (dealer = marshal, edit?: Edit) => S.start(keeper, edit, 30, dealer);
const standing = (t: Tiny) => S.standing(t, 'innkeeper');
const seen = (t: Tiny) => t.screen.observed.map(o => o.text).join(' ');
// Met, told what the matter is, and asked what fetches a price.
const asked = (t: Tiny) => t.play('To the green', 'To Finnan\'s house', '?^Talk to Finnan',
  '^Ask Finnan what the matter is', '^Ask Finnan what fetches a price here');
// A stand of woundwort taken on the green and sold to her.
const sell = (t: Tiny) => t.play('?^Take your leave', 'To the green', 'Take', 'To Finnan\'s house', '?^Talk to Finnan',
  '^Sell a stand of woundwort');
describe('the path to companionship with Trader 2', () => {
  it('asks what fetches a price only once she has said what the matter is, as her role esteems a question', async () => {
    const t = await start(teacher);
    await t.play('To the green', 'To Finnan\'s house', '?^Talk to Finnan');
    expect(S.labels(t).some(l => /fetches a price/.test(l))).toBe(false);
    await t.play('^Ask Finnan what the matter is', '^Ask Finnan what fetches a price here');
    expect(S.told(t)).toMatch(/what comes up out of the ground, if it comes here before Levan's/);
    const raised = async (who: typeof marshal, edit?: Edit) => { const x = await start(who, edit); await asked(x);
      return standing(x); };
    expect([standing(t), await raised(marshal)]).toEqual([2, 1]);
    // Broken: the esteem taken out of the question, the teacher is raised as the field marshal is.
    expect(await raised(teacher, l => l.replace(/(Assert oak_custom_asked\(actor\)\. Increase standingWith\(oak_innkeeper, actor\) by 1\.) If esteemed\(oak_innkeeper, deed_question\), Increase standingWith\(oak_innkeeper, actor\) by 1\./, '$1'))).toBe(1);
  });
  it('hangs what grows wild over her fire once it is sold her, a healer raised by two, and a third by one more', async () => {
    const run = async (who: typeof marshal, edit?: Edit) => {
      const t = await start(who, edit);
      await asked(t);
      const before = standing(t);
      await sell(t);
      return { t, by: standing(t) - before };
    };
    const { t, by } = await run(healer);
    expect([by, (await run(marshal)).by]).toEqual([2, 1]);
    expect(seen(t)).toMatch(/Among the old bunches over the fire hang fresh ones, of your gathering\./);
    await sell(t);
    const two = standing(t);
    await sell(t);
    expect([two, standing(t)]).toEqual([3, 4]);
    // Broken: what she pays for by name no longer counted, nothing sold raises her.
    const edit: Edit = l => l.replaceAll('pays(oak_innkeeper, ?f) >= 1', 'valuable(?f)');
    expect((await run(healer, edit)).by).toBe(0);
  });
  it('gives the lead only once she knows the company, and is told it back once the stones are seen', async () => {
    const t = await start(marshal);
    await t.play('To the green', 'To Finnan\'s house', '?^Talk to Finnan', '?^Take your leave');
    // A stranger: no lead.
    expect(S.holds(t, 't__oak_led', 'party')).toBe(false);
    await t.play('?^Talk to Finnan', '^Ask Finnan what the matter is', '^Ask Finnan what fetches a price here',
      '?^Take your leave');
    expect(S.told(t)).toMatch(/'Nobody has been up to the stones since my father,' says Finnan/);
    await t.play('?^Talk to Finnan');
    expect(S.labels(t).some(l => /up at the old stones/.test(l))).toBe(false);
    await t.play('?^Take your leave', 'To the green', 'To the fallen stones under the beeches', 'To the green',
      'To Finnan\'s house', '?^Talk to Finnan');
    const before = standing(t);
    await t.play('^Tell Finnan what is up at the old stones');
    // An errand carried out, which a field marshal esteems: two; chalked up by the door for whoever comes in.
    expect([standing(t) - before, S.holds(t, 't__oak_board_stones')]).toEqual([2, true]);
    expect(seen(t)).toMatch(/Chalked on the post by the door/);
  });
  it('raises her by two for a find out of the ground sold to her, and not for one sold to Trader 1', async () => {
    const run = async (buyer: 'Finnan' | 'Levan', edit?: Edit) => {
      const t = await start(marshal, edit);
      await asked(t);
      const before = standing(t);
      await t.play('?^Take your leave', 'To the green', '>t__oak_ud', 'Search here', 'Take', '>t__oak_green',
        buyer === 'Finnan' ? 'To Finnan\'s house' : 'To Levan\'s store', `?^Talk to ${buyer}`,
        'Sell › A bronze hand-bell');
      return { t, by: standing(t) - before };
    };
    const { t, by } = await run('Finnan');
    expect([by, (await run('Levan')).by]).toEqual([2, 0]);
    expect(seen(t)).toMatch(/What you brought up out of the ground lies on top\./);
    // And the keeper says where her bell went.
    await t.play('?^Take your leave', 'To the green', 'To the shrine of Lugh');
    expect(t.journey.taken.map(x => x.told ?? '').join(' ')).toMatch(/I hear the bell is in Finnan's chest/);
    // Broken: what Trader 1 keeps counted as hers, the find sold elsewhere raises her (the negative fails).
    expect((await run('Levan', l => l.replaceAll('keeps(oak_innkeeper, ?w)', 'keeps(?b, ?w)'))).by).toBe(2);
  });
  it('offers no companionship before trust, and at six she comes for nothing, Trader 1 keeping the house', async () => {
    const run = async (edit?: Edit) => {
      const t = await start(healer, edit);
      const along = () => S.labels(t).some(l => /come with you|join the company/.test(l));
      const offered: boolean[] = [];
      await asked(t); offered.push(along());
      await sell(t); offered.push(along());
      await t.play('?^Take your leave', 'To the green', 'To the fallen stones under the beeches', 'To the green',
        'To Finnan\'s house', '?^Talk to Finnan', '^Tell Finnan what is up at the old stones'); offered.push(along());
      return { t, offered, along };
    };
    const { t, offered, along } = await run();
    // A healer: one for the question, two for what grows wild, one for the errand: warm, and no more.
    expect([offered, standing(t)]).toEqual([[false, false, false], 4]);
    await t.play('?^Take your leave', '>t__oak_ud', 'Search here', 'Take', '>t__oak_green', 'To Finnan\'s house',
      '?^Talk to Finnan', 'Sell › A bronze hand-bell');
    expect(standing(t)).toBe(6);
    expect(along()).toBe(true);
    await t.play('^Ask Finnan whether she would come with you');
    expect(S.told(t)).toMatch(/Levan will mind the fire and the chest\. I'll come\./);
    const coin = S.coin(t, 'party');
    await t.play('^Ask Finnan to join the company');
    expect([S.holds(t, 'travelsWith', 't__oak_innkeeper', 'party'), S.coin(t, 'party')]).toEqual([true, coin]);
    await t.play('Wait a while');
    expect(S.holds(t, 'tendsFor', 't__oak_merchant', 't__oak_taproom')).toBe(true);
    // Broken: asked along at warmth (three), the negative pin fails.
    const broken = await run(l => l.replace('when trustsYou(oak_innkeeper, actor) and not willing', 'when warmTo(oak_innkeeper, actor) and not willing'));
    expect(broken.offered.some(Boolean)).toBe(true);
  });
  it('speaks in her own voice by her own grades: droll where her wit is high', async () => {
    const t = await start(S.nature('fieldmarshal', 'rational', { wit: 5 }));
    await asked(t);
    expect(S.told(t)).toMatch(/'Anything green that isn't a cabbage,' says Finnan/);
  });
});
