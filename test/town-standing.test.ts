import { CompanyCommand } from '../src/campaign/company-command';
import { describe, expect, it } from 'bun:test';
import { AskedAfter } from '../src/world/asked-after';
import { KyrTemplates } from '../src/world/kyr-template';
import { StandingTown as S } from './support/standing-town';

// The path to companionship with the first town's people (OR-2520; data/generation/town/bond.kyrt on
// data/rules/bonds.kyr), act by act in a fragment on the smallest horizon it reads (StandingTown): each act raises the
// keeper's standing by what it is worth and by one more where her role esteems it, and changes the shrine as anyone
// sees it; the coin of a gift and a repair goes whole to the shrine's purse and fabric; no companionship is asked for
// before trust (six), and at six she comes for nothing; Trader 1 takes a coin off at two. Each is broken and restored:
// the template's own lines edited, and the property seen to fail.
const provider = S.nature('provider'), teacher = S.nature('teacher', 'idealist'), counselor = S.nature('counselor', 'idealist');
const k = 't__oak_priest', shrine = 't__oak_shrine';
describe('the path to companionship with the first town', () => {
  // The gift and the repair paid for in one life of a keeper's: the gift's worth to them, and where the coin goes.
  const paid = async (who = provider, edit?: (l: string) => string) => {
    const t = await S.start(who, edit);
    await S.asked(t);
    const total = () => S.coin(t, 'party') + S.coin(t, k) + S.fabric(t);
    const before = total(), purse = S.coin(t, k), stood = S.standing(t);
    await t.play('^Give Samwise 5 coin for the shrine');
    const raised = S.standing(t) - stood;
    await t.play('^Pay Samwise 10 coin to have the thatch mended');
    return { raised, coin: { kept: total() === before, purse: S.coin(t, k) - purse, fabric: S.fabric(t) } };
  };
  let whole: ReturnType<typeof paid> | undefined;
  const provided = () => whole ??= paid();
  it('raises the keeper by a gift as her role esteems it: a provider by two, a teacher by one', async () => {
    expect([(await provided()).raised, (await paid(teacher)).raised]).toEqual([2, 1]);
    // Broken: the esteem taken out of the gift, the provider is raised as the teacher is.
    expect((await paid(provider, l => l.replace(/(Assert oak_gave\(actor\)\. Increase standingWith\(oak_priest, actor\) by 1\.) If esteemed\(oak_priest, deed_gift\), Increase standingWith\(oak_priest, actor\) by 1\./, '$1'))).raised).toBe(1);
  });
  it('rises for one who esteems an honest answer and not for one who does not', async () => {
    const answer = async (who: typeof provider) => {
      const t = await S.start(who);
      await S.asked(t);
      const before = S.standing(t);
      await t.play(who.nature === 'idealist' ? '^Tell Samwise what troubles you' : '^Tell Samwise how far you have come');
      return S.standing(t) - before;
    };
    expect([await answer(counselor), await answer(provider)]).toEqual([1, 0]);
  });
  it('asks a question of the company unasked, by the keeper\'s nature, once she knows its face', async () => {
    const t = await S.start(teacher);
    await t.play('?^Talk to Samwise', '^Ask Samwise how things are');
    expect(S.labels(t).some(l => /what troubles you/.test(l))).toBe(false);
    await t.play('^Ask Samwise about the shrine.s missing bell');
    expect(S.told(t)).toMatch(/'You have not sat down since you came in,' says Samwise\. 'What is it\?'/);
    expect(S.labels(t)).toEqual(expect.arrayContaining(['Tell Samwise what troubles you', 'Say you would rather not say']));
  });
  it('says what the shrine lacks only once she has been asked what the matter is, it having been seen', async () => {
    const t = await S.start(provider);
    await t.play('?^Talk to Samwise');
    expect(S.labels(t).some(l => /missing bell/.test(l))).toBe(false);
    await t.play('^Ask Samwise how things are');
    // Its wants are in the Book by then, from the dripping thatch: the row's words ask for its news, the bell's going
    // (careful-reader-v3-16, P112, 29 December: a blue row for a list already given).
    const known = () => ['shrine_lacks', 'bell_lost'].map(f => S.holds(t, 'knows', 'party', `t__oak_${f}`));
    expect(S.labels(t)).toContain('Ask Samwise about the shrine\'s missing bell');
    expect(known()).toEqual([true, false]);
    await t.play('^Ask Samwise about the shrine.s missing bell');
    expect(known()).toEqual([true, true]);
    expect(S.standing(t)).toBe(1);
  });
  it('carries the coin of a gift whole to the shrine\'s purse, and of a repair to its fabric', async () => {
    expect((await provided()).coin).toEqual({ kept: true, purse: 5, fabric: 10 });
    // Broken: the gift's coin not put in the shrine's purse, the coin is no longer whole.
    expect((await paid(provider, l => l.replace(' Increase quantity(oak_priest, gold) by 5.', ''))).coin.kept).toBe(false);
  });
  it('mends the thatch a few hours after it is paid for, as anyone at the shrine sees', async () => {
    const t = await S.start(provider);
    await S.asked(t);
    await t.play('^Pay Samwise 10 coin to have the thatch mended');
    expect(S.holds(t, 't__oak_shrine_roofed')).toBe(false);
    for (let i = 0; i < 7; i++) { await t.play('Wait an hour'); }
    expect(S.holds(t, 't__oak_shrine_roofed')).toBe(true);
    await t.play('To the green', 'To the shrine of Lugh');
    expect(t.screen.observed.map(o => o.text).join(' ')).toMatch(/The shrine has new thatch/);
  });
  it('lights the lamp with oil given, which a provider esteems', async () => {
    const t = await S.start(provider);
    await S.asked(t);
    const before = S.standing(t);
    await t.play('^Give Samwise a flask of lamp oil for the lamp');
    expect([S.standing(t) - before, S.holds(t, 't__oak_shrine_lamp_lit')]).toEqual([2, true]);
    expect(S.told(t)).toMatch(/The shrine.s lamp is lit\./);
  });
  it('raises her once for the observance kept at the shrine\'s own altar', async () => {
    const t = await S.start(provider);
    await t.play('^Leave an offering, and ask the god\'s favour');
    await t.play('Wait a while');
    expect(S.standing(t)).toBe(1);
    await t.play('Wait until dark', 'Wait until first light', 'Wait an hour');
    await t.play('^Leave an offering, and ask the god\'s favour');
    await t.play('Wait a while');
    expect(S.standing(t)).toBe(1);
  });
  it('finds the bell under the stones, and hangs it again given back, a cause taken up', async () => {
    const t = await S.start(teacher);
    await t.play('To the green', '>t__oak_ud');
    // Not to be seen until the stair's foot is searched.
    expect(S.labels(t).some(l => /hand-bell/.test(l))).toBe(false);
    await t.play('Search here');
    expect(S.told(t)).toMatch(/The bottom step rocks\. Under it lies a bronze hand-bell/);
    await t.play('Take', '>t__oak_green', 'To the shrine of Lugh', '?^Talk to Samwise');
    // Recognized without being asked after: a find, before it is an errand.
    await t.play('^Give Samwise the bell from under the stones');
    expect([S.standing(t), S.holds(t, 't__oak_shrine_bell_hung')]).toEqual([4, true]);
    expect(S.holds(t, 'knows', 'party', 't__oak_bell_lost')).toBe(true);
  });
  it('offers no companionship before trust, and at six she comes for nothing, who keeps the fire said', async () => {
    const run = async (edit?: (l: string) => string) => {
      const t = await S.start(provider, edit);
      const along = () => S.labels(t).some(l => /come with you|join the company/.test(l));
      const seen: boolean[] = [];
      await S.asked(t); seen.push(along());
      await t.play('^Give Samwise 5 coin for the shrine'); seen.push(along());
      await t.play('^Give Samwise a flask of lamp oil'); seen.push(along());
      return { t, seen, standing: S.standing(t), along };
    };
    const { t, seen, standing, along } = await run();
    expect([seen, standing]).toEqual([[false, false, false], 5]);
    await t.play('^Pay Samwise 10 coin to have the thatch mended');
    expect(S.standing(t)).toBe(6);
    expect(along()).toBe(true);
    await t.play('^Ask Samwise whether she would come with you');
    expect(S.told(t)).toMatch(/Finnan will tend the fire\. I will come\./);
    expect(CompanyCommand.of(t.campaign)).toEqual(new Set([t.campaign.partyIds[0]!]));
    const coin = S.coin(t, 'party');
    await t.play('^Ask Samwise to join the company');
    expect([S.holds(t, 'travelsWith', k, 'party'), S.coin(t, 'party')]).toEqual([true, coin]);
    expect(t.campaign.partyIds).toHaveLength(2);
    expect(CompanyCommand.of(t.campaign)).toEqual(new Set(t.campaign.partyIds));
    await t.play('Wait a while');
    expect(S.holds(t, 'tendsFor', 't__oak_innkeeper', shrine)).toBe(true);
    // Broken: asked along at warmth (three), the negative pin fails.
    const broken = await run(l => l.replace('when trustsYou(oak_priest, actor) and not willing', 'when warmTo(oak_priest, actor) and not willing'));
    expect(broken.seen.some(Boolean)).toBe(true);
  });
  it('falls by two when the bell is sold instead of given back, and she says so', async () => {
    const t = await S.start(provider);
    await S.asked(t);
    await t.play('^Give Samwise 5 coin for the shrine', '?^Take your leave', 'To the green', '>t__oak_ud', 'Search here', 'Take',
      '>t__oak_green', 'To Levan\'s store');
    expect(S.standing(t)).toBe(3);
    await t.play('?^Talk to Levan', 'Sell › A bronze hand-bell', '?^Take your leave', 'Wait a while');
    expect([S.standing(t), S.holds(t, 't__oak_bell_sold')]).toEqual([1, true]);
    await t.play('To the green', 'To the shrine of Lugh');
    expect(t.journey.taken.map(x => x.told ?? '').join(' ')).toMatch(/I hear the bell is for sale at Levan's/);
  });
  it('rings the bell over a member once it hangs and she is warm, the god\'s favour asked for nothing', async () => {
    const t = await S.start(S.nature('champion', 'idealist'));
    await t.play('To the green', '>t__oak_ud', 'Search here', 'Take', '>t__oak_green', 'To the shrine of Lugh',
      '?^Talk to Samwise', '^Give Samwise the bell from under the stones');
    const coin = S.coin(t, 'party');
    await t.play('^Ask Samwise to ring the bell over you');
    expect([S.holds(t, 'honored', 'party', 't__oak_altar'), S.coin(t, 'party')]).toEqual([true, coin]);
  });
  it('holds each bond in the book\'s bonds, the screen\'s rows every client draws on the character\'s page', async () => {
    const t = await S.start(provider);
    expect(t.screen.bonds).toBeUndefined();
    await S.asked(t);
    expect(t.screen.bonds?.map(b => [b.name, b.step, b.line])).toEqual([['Samwise', 'acquainted',
      'Samwise, impoverished, a provider at heart: acquainted']]);
    await t.play('^Give Samwise 5 coin for the shrine');
    expect(t.screen.bonds?.map(b => b.step)).toEqual(['warm']);
  });
  it('lets Trader 1 take a coin off every ware at two', async () => {
    const t = await S.start(provider);
    const price = () => t.world.number({ kind: 'call', name: 'goodsPrice', args: ['t__oak_merchant', 'rations'] });
    await t.play('To the green', 'To Levan\'s store', '?^Talk to Levan', '^Ask Levan how things are',
      '^Ask Levan how the store keeps');
    expect([S.standing(t, 'merchant'), S.holds(t, 'grateful', 't__oak_merchant', 'party')]).toEqual([1, false]);
    await t.play('?^Take your leave', '>t__oak_ud', '>t__oak_green', 'To Levan\'s store', '?^Talk to Levan',
      '^Say you wanted more rope');
    // Asked what the company wanted there; an inspector esteems an honest account: three.
    expect(S.standing(t, 'merchant')).toBe(3);
    await t.play('?^Take your leave', 'Wait a while', 'Wait a while');
    expect([S.holds(t, 'grateful', 't__oak_merchant', 'party'), price()]).toEqual([true, 1]);
  });
});
describe('what the shrine is short of, asked once the bell hangs again', () => {
  // "The bell went the night the last keeper did. Ask Elara who had it", with the bell over the door (OR-12506).
  it('is not said to be the bell, and the rest is there to give', async () => {
    const t = await S.start(teacher);
    await t.play('To the green', '>t__oak_ud', 'Search here', 'Take', '>t__oak_green', 'To the shrine of Lugh');
    await t.play('?^Talk to Samwise', '^Give Samwise the bell from under the stones');
    await t.play('?^Talk to Samwise', '^Ask Samwise how things are');
    expect(S.labels(t).some(l => /missing bell/.test(l))).toBe(false);
    expect(S.labels(t)).toContain('Give Samwise 5 coin for the shrine');
  });
});
describe('what a company has come for, where whoever keeps the church has a word to say of it (OR-13470)', () => {
  // Told what troubled the company, the priestess had said that now two of them knew. Where she has word of it,
  // that is her answer; and one who has said it already does not ask what troubles anybody.
  it('is what they answer, asked or told', async () => {
    const who = 'oak_priest', says = `"'Two came up, and told me she had gone home.'"`;
    const known = KyrTemplates.written(AskedAfter.template, 'asks',
      { who, meant: 'why', place: 'oak_ud', church: who, says });
    const reason = `Entity why: fact "find your sister". Initially Assert undertakes(party, why).
      Entity ${who}_word: fact "Two men came up without her.". Initially Assert established(${who}_word).
      ${known.replace(/^ *Entity .*\n/, '')}`;
    const asked = async (lines: string) => {
      const t = await S.start(S.nature('teacher', 'idealist'), l => `${l}\n${lines}`);
      await S.asked(t);
      return t;
    };
    const t = await asked(reason);
    await t.play('^Tell Samwise what troubles you');
    expect(S.told(t)).toMatch(/You tell Samwise you mean to find your sister\.\s+['‘]Two came up, and told me/);
    const before = await asked(`${reason} Initially Assert knows(party, ${who}_word).`);
    expect(S.labels(before).some(l => /troubles you/.test(l))).toBe(false);
  });
});
describe('what a company tells whoever keeps the church it means to do (OR-13477)', () => {
  // "You tell Dayereth you have settled nothing yet", over the aim it followed, in gold (returner-v3-3, P96).
  it('is the aim it follows, where it has no reason of its own; and nothing is settled only where it follows none', async () => {
    const told = async (follow: string | undefined, more = '') => {
      const t = await S.start(S.nature('teacher', 'idealist'), l => `${l}\n${more}
        Objective wall when true toward oak_green "Go through the broken wall of the vault, into the dark.".
        Objective lamp when true toward oak_green "The lamp on the green is out.".`);
      t.follow(follow);
      await S.asked(t);
      await t.play('^Tell Samwise what troubles you');
      return S.told(t);
    };
    expect(await told('wall')).toContain('You tell Samwise you mean to go through the broken wall of the vault.');
    expect(await told('lamp')).toContain('You tell Samwise you mean to see to this: the lamp on the green is out.');
    expect(await told(undefined)).toContain('you have settled nothing yet');
    expect(await told('wall', 'Entity why: fact "find your sister". Initially Assert undertakes(party, why).'))
      .toContain('You tell Samwise you mean to find your sister.');
  });
});
