import { describe, expect, it } from 'bun:test';
import { PlayTool } from '../../../src/cli/play-tool';
import { Runner, type Said } from '../../../src/cli/runner';
import { RunnerFight } from '../../../src/cli/runner-fight';
import { ModuleWriter } from 'kyr-lang';
import { AsMeant } from '../../support/as-meant';
import { Glanced } from '../../support/glanced';
import { GoldWatch } from '../../support/gold-watch';
import { Kept } from '../../support/kept';

// The stock opening (BRIEF §3.1; the owner, 23 November): a new life begun in the dark of an old adit above Porthalen,
// the roof come down behind it, ahead of the drove road's own beginning (data/openings/adit, chosen at creation:
// --opening adit). Its beats are the owner's successive revelations (the direction of 24 November, §7, OR-441):
// darkness, with Light a torch among the first frame's few rows; light, which changes what can be seen and done (the
// adit's way opens, the bread is seen, the badger is a bout and not a fight to the end); Dai Probert met and asked
// along; the badger fought by the two of you, by the ordinary combat; the old bar its scrapings turned up, kept; the
// seam of starstone, a wonder (OR-440), which held to the light keeps the drift lit; and the prop lifted, the way out.
// Each is met by the rows the frame offers alone (no act is named here that the frame did not offer), and each changes
// the world. A careless life (no light, Dai left where he sits) still gets out, hurt for it; and either way the drove
// story begins on the green, Owain telling what was done while the life was under the hill.
type Row = { id: string; label: string };
const start = async (as = 'human/warrior/Wenna', ...more: string[]) => {
  const journey = await Kept.asked(['--world', 'iscoed', '--as', as, '--opening', 'adit', ...more]);
  return { journey, r: new Runner(journey.session) };
};
const rows = (s: Said): Row[] => [...s.offer?.primary ?? [], ...s.offer?.rest ?? []] as Row[];
// The offered row whose words say this, asked; failing if the frame offers none.
const take = async (r: Runner, s: Said, words: RegExp): Promise<Said> => {
  // The act itself before the aim's way to it, where both are offered in the same words.
  const all = rows(s).filter(x => words.test(x.label)), row = all.find(x => !x.id.startsWith('follow:')) ?? all[0];
  expect([String(words), row?.label]).toEqual([String(words), expect.any(String)]);
  const said = await r.ask(JSON.stringify({ act: row!.id }));
  expect('error' in said ? said.error : '').toBe('');
  return said as Said;
};
const fight = async (r: Runner, s: Said): Promise<Said> => {
  const begun = await take(r, s, /^Attack an old boar badger/);
  return 'error' in begun ? begun : await AsMeant.ask(r, JSON.stringify({ act: RunnerFight.through })) as Said;
};
describe('a new life begun under the fall in the old adit', () => {
  it('learns light, food, help and risk by doing, by the offered rows alone, and comes out to the drove story', async () => {
    const t0 = performance.now(), { journey, r } = await start(), w = () => journey.session.campaign.world;
    const begun = performance.now() - t0;
    const holds = (name: string, ...args: string[]) => w().test(ModuleWriter.call(name, ...args));
    let s = r.said('look');
    expect(w().one('at', 'party')).toBe('region__s1_adit_fall');
    expect(holds('benighted', 'party')).toBe(true);
    // The first frame: a few rows, lighting a torch among the first of them.
    expect(s.offer!.primary.length).toBeLessThanOrEqual(4);
    expect(s.offer!.primary.slice(0, 3).map(x => x.label).join(' | ')).toMatch(/Light a torch/);
    let acts = 0;
    const step = async (words: RegExp) => { acts++; s = await take(r, s, words); return s; };
    // Darkness, then light: the way on opens, the bread is seen, and the badger will be a bout, not a fight to the end.
    expect([rows(s).some(x => /^To the old gallery/.test(x.label)), holds('yields', 'adit__badger')]).toEqual([false, false]);
    await step(/light a torch/i);
    expect(holds('benighted', 'party')).toBe(false);
    expect([rows(s).some(x => /^To the old gallery/.test(x.label)), holds('yields', 'adit__badger')]).toEqual([true, true]);
    await step(/^Collect your bread and cheese/);
    expect(holds('ownedItem', 'adit__bait', 'region__member_party_1')).toBe(true);
    // A person: Dai, met by the light, asked along before the beast he is afraid of.
    await step(/^To the old gallery/);
    await step(/^Talk to Dai Probert/);
    expect(holds('willing', 'adit__dai', 'party')).toBe(true);
    await step(/^Ask Dai Probert to join/);
    expect(holds('travelsWith', 'adit__dai', 'party')).toBe(true);
    const company = journey.session.campaign.state.partyIds.length;
    expect(company).toBe(2);
    // Danger: the badger stands between you and the prop until it is beaten, fought by the two of you.
    await step(/^To the old drift/);
    expect(rows(s).some(x => /fallen prop/.test(x.label))).toBe(false);
    // The wonder waits while a danger stands before it, and is told in its own words once that is past, in the terminal
    // as on the page (OR-463).
    const wonder = /Your light sinks into it as into still water/;
    expect(s.scene.lines.join(' ')).not.toMatch(wonder);
    acts++;
    s = await take(r, s, /^Attack an old boar badger/);
    expect(s.scene.lines.join(' ')).toMatch(wonder);
    expect(holds('yielded', 'adit__badger', 'party')).toBe(true);
    expect(s.scene.lines.join(' ')).toMatch(/Dai Probert/);
    // Why the company is held (OR-8801), heard as the drift clears: the man on the prop's far end, unnamed yet.
    expect(s.scene.lines.join(' ')).toMatch(/.That you, Probert.s boy\?. a man says/);
    // What lasts: the old bar its scrapings turned up, led with among the four (OR-461), and kept.
    expect(w().one('at', 'adit__old_bar')).toBe('region__s1_adit_drift');
    expect(s.offer!.primary.some(x => /^Collect an old miner's pinch-bar/.test(x.label))).toBe(true);
    await step(/^Collect an old miner's pinch-bar/);
    expect(holds('ownedItem', 'adit__old_bar', 'region__member_party_1')).toBe(true);
    await step(/^Eat your bread and cheese/);
    expect(holds('ownedItem', 'adit__bait', 'region__member_party_1')).toBe(false);
    // A wonder, met by the light and known from then on; held to the light, it keeps the drift lit of itself.
    expect(holds('knows', 'party', 'adit__seam__wonder')).toBe(true);
    await step(/^Hold your light to the seam/);
    expect([holds('state', 'adit__seam', 'adit__kindled'), holds('unlit', 'region__s1_adit_drift')]).toEqual([true, false]);
    // Why the company is held (OR-8801): Ivor Lloyd on the prop's far end, for the cart Dai saw; Dai calls him off it.
    expect(rows(s).some(x => /^Lift the fallen prop/.test(x.label))).toBe(false);
    // With Dai along his word is the one thing to do at the prop, offered as itself (the golden walk's
    // adit__prop#look).
    await step(/^Let Dai call Ivor off the prop/);
    expect([holds('state', 'adit__prop', 'adit__raised'), holds('at', 'adit__ivor', 'region__s1_adit_mouth')])
      .toEqual([true, false]);
    await step(/^Up to the old drift's mouth/);
    // Out in the open: Dai goes home grateful; the way down is the drove road into the town.
    expect(holds('grateful', 'adit__dai', 'party')).toBe(true);
    expect(holds('travelsWith', 'adit__dai', 'party')).toBe(false);
    const open = performance.now() - t0;
    await step(/^To the landing at Porthalen/);
    expect(s.scene.lines.join(' ')).toContain('They counted the cattle, and they took Bran');
    expect(holds('knows', 'party', 'drove__held')).toBe(true);
    await step(/^Ask Owain how many head came down/);
    expect(holds('knows', 'party', 'drove__boy_count')).toBe(true);
    console.log(`under the fall: ${acts} acts to the open world, ${Math.round(open)} ms headless from the life's start`
      + ` (the world drawn ${Math.round(begun)} ms, the acts ${Math.round(open - begun)} ms)`);
  }, 120000);
  it('lets a careless life out, without a light and without Dai, at a cost', async () => {
    const { journey, r } = await start(), w = () => journey.session.campaign.world;
    const hurt = (said: Said) => { const [, now, most] = /(\d+) of (\d+)/.exec(said.you ?? '') ?? []; return Number(now) < Number(most); };
    let s = r.said('look');
    s = await take(r, s, /^Feel along the wall in the dark/);
    expect(w().one('at', 'party')).toBe('region__s1_adit_gallery');
    s = await take(r, s, /^To the old drift/);
    s = await fight(r, s);
    // Ivor heard on the prop in the dark, and tricked off it; the prop heaved blind.
    journey.roll('pass');
    try { s = await take(r, s, /^Shout that the reeve's men come/); } finally { journey.roll(); }
    expect(w().test(ModuleWriter.call('knows', 'party', 'adit__ivor_fled'))).toBe(true);
    s = await take(r, s, /^Feel along the fallen prop in the dark/);
    s = await take(r, s, /^Up to the old drift's mouth/);
    expect(w().one('at', 'party')).toBe('region__s1_adit_mouth');
    expect(w().test(ModuleWriter.call('travelsWith', 'adit__dai', 'party'))).toBe(false);
    expect(hurt(s)).toBe(true);
    s = await take(r, s, /^To the landing at Porthalen/);
    expect(s.scene.lines.join(' ')).toContain('They counted the cattle, and they took Bran');
  }, 120000);
  // The badger by a light is a fair bout, beaten or beating, and no one dies of it: a mage of four hit points, knocked
  // down, yields and gets up with one. Met in the dark it is a fight to the end, the company striking at sounds.
  it('is a bout by a light, a fight to the end in the dark', async () => {
    const { journey, r } = await start('elf/mage/Ilse'), w = () => journey.session.campaign.world;
    let s = r.said('look');
    s = await take(r, s, /light a candle/i);
    s = await take(r, s, /^To the old gallery/);
    s = await take(r, s, /^To the old drift/);
    expect(w().test(ModuleWriter.call('yields', 'adit__badger'))).toBe(true);
    s = await fight(r, s);
    expect(s.end).toBeUndefined();
    expect(w().test(ModuleWriter.call('able', 'party'))).toBe(true);
    const dark = await start('elf/mage/Ilse');
    await take(dark.r, dark.r.said('look'), /^Feel along the wall in the dark/);
    expect(dark.journey.session.campaign.world.test(ModuleWriter.call('yields', 'adit__badger'))).toBe(false);
  }, 120000);
  // The salt-pans and the aunt's weir begin as the drove does: what their first watches told is told on first coming
  // to where they begin, and what the life starts out knowing is known only then.
  it('tells the pans and the weir on coming down to them, and teaches what their lives begin knowing', async () => {
    for (const [origin, town, there, facts] of [['pans', 's1', 'region__s1_shop', ['pans__cold', 'origin__wage']],
      ['weir', 's4', 'region__s4_green', ['gate__failing', 'gate__tide']]] as const) {
      const { journey, r } = await start('human/warrior/Wenna', '--origin', origin);
      const w = () => journey.session.campaign.world;
      const knows = (f: string) => w().test(ModuleWriter.call('knows', 'party', f));
      expect([origin, facts.map(knows)]).toEqual([origin, facts.map(() => false)]);
      let s = r.said('look');
      const down = [/light a torch/i, /^To the old gallery/, /^To the old drift/, /^Attack an old boar badger/];
      for (const words of down) {
        s = await take(r, s, words);
      }
      s = await AsMeant.ask(r, JSON.stringify({ act: RunnerFight.through })) as Said;
      journey.roll('pass');
      try { s = await take(r, s, /^Shout that the reeve's men come/); } finally { journey.roll(); }
      for (const words of [/^Heave the fallen prop up alone/, /^Up to the old drift's mouth/]) {
        s = await take(r, s, words);
      }
      s = await r.ask(JSON.stringify({ act: `exit:${there}` })) as Said;
      expect([origin, w().one('at', 'party')]).toEqual([origin, there]);
      expect([origin, town, facts.map(knows)]).toEqual([origin, town, facts.map(() => true)]);
    }
  }, 180000);
});

describe('the knot under the fall', () => {
  // The knot (OR-8801, to the oubliette's standard): the badger got past two ways (fought, or fed the bread into its
  // sett), the first fight met looking for the way out; Ivor Lloyd on the prop's far end, why the company is held, a
  // fact said there; and Ivor resolved by words besides Dai's: talked round (he lifts the prop and goes home), or, the
  // talk and the trick failed and met, paid with the old pinch-bar the badger's sett turned up.
  it('feeds the badger past, and talks Ivor off the prop, or pays him with the old bar where the words fail', async () => {
    for (const talked of [true, false]) {
      const { journey, r } = await start(), w = () => journey.session.campaign.world;
      const holds = (name: string, ...args: string[]) => w().test(ModuleWriter.call(name, ...args));
      // What is done to the prop is offered under it, or as itself where it is the one thing to do there.
      const prop = async (s: Said, words: RegExp) => rows(s).some(x => words.test(x.label)) ? await take(r, s, words)
        : await take(r, await take(r, s, /^Look at the fallen prop/), words);
      const rolled = async (s: Said, words: RegExp, roll: 'pass' | 'fail') => {
        journey.roll(roll);
        try { return await prop(s, words); } finally { journey.roll(); }
      };
      let s = r.said('look');
      const down = [/light a torch/i, /^Collect your bread and cheese/, /^To the old gallery/, /^To the old drift/];
      for (const words of down) {
        s = await take(r, s, words);
      }
      s = await take(r, s, /^Throw your bread and cheese into the badger's sett/);
      expect([holds('at', 'adit__badger', 'region__s1_adit_drift'), w().one('at', 'adit__old_bar')])
        .toEqual([false, 'region__s1_adit_drift']);
      if (talked) {
        s = await rolled(s, /^Tell Ivor over the fallen prop/, 'pass');
        expect(holds('knows', 'party', 'adit__ivor_home')).toBe(true);
      } else {
        s = await rolled(s, /^Tell Ivor over the fallen prop/, 'fail');
        s = await rolled(s, /^Shout that the reeve's men come/, 'fail');
        expect(rows(s).some(x => /^Shout that the reeve|^Tell Ivor over/.test(x.label))).toBe(false);
        s = await take(r, s, /^Collect an old miner's pinch-bar/);
        s = await prop(s, /^Push the old pinch-bar out under the fallen prop/);
        expect([holds('knows', 'party', 'adit__ivor_paid'), holds('ownedItem', 'adit__old_bar', 'region__member_party_1')])
          .toEqual([true, false]);
      }
      expect(holds('state', 'adit__prop', 'adit__raised')).toBe(true);
      s = await take(r, s, /^Up to the old drift's mouth/);
      expect(w().one('at', 'party')).toBe('region__s1_adit_mouth');
    }
  }, 180000);
  // A life on a census seed (hetujedo), begun in the adit by name (OR-8801), in the reference game, not Iscoed: its
  // prose the road's and the hill's, not the fen's; the badger fought by a light, why the company is held said at the
  // prop, Ivor talked off it, and out at the drift's mouth; the gold's contract read at every move.
  it('begins a life in it, asked by name in the reference game, and is talked out of it', async () => {
    const { journey: j } = await PlayTool.start(PlayTool.parse(['--world', 'hetujedo', '--as', 'human/warrior/Aud',
      '--opening', 'adit']));
    const broken: string[] = [];
    const played = async (words: string, roll?: 'pass' | 'fail') => {
      j.roll(roll);
      try { await j.play(words); } finally { j.roll(); }
      const g = Glanced.of(j.session), b = GoldWatch.breach(j.campaign, g.glance, g.screen);
      if (b) { broken.push(`${words}: ${b}`); }
    };
    for (const step of ['Light a torch', 'To the old gallery', 'To the old drift']) { await played(step); }
    for (let n = 0; n < 16 && j.offers('Attack'); n++) { await played('Attack'); }
    expect(j.campaign.world.one('at', 'adit__old_bar')).toMatch(/_adit_drift$/);
    await played('Tell Ivor over the fallen prop', 'pass');
    await played('Up to the');
    expect(j.campaign.world.one('at', 'party')).toMatch(/_adit_mouth$/);
    expect(j.latest).not.toMatch(/fen|salt-houses/);
    expect(broken).toEqual([]);
  }, 120000);
});
