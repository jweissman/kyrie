import { describe, expect, it } from 'bun:test';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { Met, type Life } from '../scripts/census/met';
import { MetNight } from '../scripts/census/met-night';
import { PageLacks } from '../scripts/census/page-lacks';
import { Shortfall } from '../scripts/census/shortfall';
import { Tiny } from './support/tiny';

// What led lives meet, read every night (OR-11102): the reading of lives already walked; the walk itself is the
// nightly's own job, minutes long.
class Lives {
  static of(life: string, over: Partial<Life>): Life {
    return { life, moves: 100, foes: [], things: [], places: 10, back: 0, sites: ['region__s1'], deeds: {}, known: [],
      field: [], cast: [], fieldCast: [], asked: {}, crossed: {}, trail: [], unled: {}, aimless: 0, ...over };
  }
  static readonly three = [
    this.of('a mage', { foes: ['wolf'], things: ['rope', 'torch'], back: 30, walked: 60, known: ['cure', 'light'],
      cast: ['cure'], fieldCast: ['cure', 'light'], floors: { 1: 20, 2: 44 }, asked: { lore: 2 }, came: { got: 18, empty: 12 }, aimless: 5 }),
    this.of('a warrior', { foes: ['wolf', 'beetle'], things: ['torch'], back: 10, walked: 40,
      crossed: { out: 10 }, came: { empty: 4, rest: 6 }, asked: { lore: 1, stealth: 1 }, fell: true, floors: { 1: 23, 2: 50, 3: 88 }, unled: { 'beyond the company': 20, other: 4 } }),
    this.of('a thief', { foes: ['wolf', 'beetle', 'troll'], things: ['torch', 'rope', 'candle'], back: 20, walked: 50,
      crossed: { 'advance gold': 12, out: 8 }, came: { empty: 7, way: 13 }, unled: { 'beyond the company': 9 }, aimless: 30,
      lacks: ['unshown 3 region__s1_fork', 'unshown 9 region__s1_moor', 'workless 9 region__s1_moor'] })];
}
describe('what led lives meet, read every night', () => {
  it('counts the kinds a middling life meets, the kinds any did, and what of its acts was walking', () => {
    expect(MetNight.read(Lives.three)).toEqual({ foes: 2, 'foes all': 3, things: 2, 'things all': 3, 'towns and sites': 1,
      'deepest floor': 2, 'deepest floor of any': 3, 'spells known': 0, 'spells cast': 0, 'spells cast all': 2,
      situations: 0, stories: 0, 'stories all': 0, walked: 50, 'crossed again': 20, 'ground lost': 7, unled: 9,
      aimless: 5, 'ran out': 0, fell: 1, 'ways unshown': 2, 'no work shown': 1 });
    expect(MetNight.asked(Lives.three)).toEqual([['lore', 3], ['stealth', 1]]);
  });
  // An intention made and its thread lost (OR-11282): what the page said of it, most first.
  it('counts the acts with an aim held and nothing leading toward it, by why, and those with no aim', () => {
    expect(MetNight.unled(Lives.three)).toEqual([['beyond the company', 29], ['other', 4]]);
    expect(['The adit: the goblins are there, and beyond the company as it is; more hands, or more seasoning, first.',
      'You do not know the way to the light-box yet.', 'Your aim waits for Hob, who is not here now.', undefined]
      .map(said => Met.unled(said))).toEqual(['beyond the company', 'no way known', 'other', 'unsaid']);
  });
  it('fails a night on which lives meet fewer kinds or walk more, by more than a tenth, and names which', () => {
    const now = MetNight.read(Lives.three);
    expect(MetNight.short(now, now)).toEqual([]);
    expect(MetNight.short(now, { ...now, 'things all': 9, walked: 40 })).toEqual(['things all: 3, kept 9',
      'walked: 50, kept 40']);
    expect(MetNight.ledger(now)['met.walked']).toEqual({ direction: 'min', value: 50 });
    expect(MetNight.ledger(now)['met.foes']).toEqual({ direction: 'max', value: 2 });
    // Every move back is told and not held: what is held of them is the ground lost.
    expect(Object.keys(MetNight.ledger(now))).not.toContain('met.crossed again');
  });
  // A night went red with its reason on the error stream alone, and neither the run's summary nor the last of its log
  // said which reading it was (29 December).
  it('says under its table which reading fell short, or that none did', () => {
    const now = MetNight.read(Lives.three), table = MetNight.table(Lives.three, now, now);
    const short = MetNight.short(now, { ...now, 'things all': 9 });
    expect(Shortfall.text(table, 'Led lives meet less than they did', short))
      .toEndWith('**Led lives meet less than they did:**\n\n- things all: 3, kept 9\n');
    expect(Shortfall.text(table, 'Led lives meet less than they did', [])).toEndWith('Every reading kept is held.\n');
  });
  // A town had been one with the deep under it, by the first word of a place's id, and every room of a story's own a
  // site by itself.
  it('counts the towns and the sites a life stood in by the map, and open country as neither', async () => {
    const t = await Tiny.start(`
      Place holm "Holm" is settlement. Place green "the green" is room within holm outdoors.
      Place crypt "the crypt" is room within holm underground. Place deep "the deep" is site within holm.
      Place stair "the stair" is room within deep underground. Place hall "the hall" is room within deep underground.
      Place moor "the moor" is wilderness.
      Passage lych "the lych gate" is path between green and moor.
      Company party "You" of 1 at green. Goal false.`, { horizon: [] });
    const sites = ['green', 'crypt', 'stair', 'hall', 'moor'].map(id => Met.site(t.campaign, `t__${id}`));
    expect(sites).toEqual([['t__holm'], ['t__holm'], ['t__deep'], ['t__deep'], []]);
  });
  // Sixteen lives crossed their own ground more by a third in a day, and nothing said what had led them back.
  it('says what the page led them back over their own ground by, most first, and each life by itself', () => {
    expect(MetNight.crossed(Lives.three)).toEqual([['out', 18], ['advance gold', 12]]);
    const now = MetNight.read(Lives.three), said = MetNight.table(Lives.three, now, now);
    expect(said).toContain('Led back over their own ground by: out 18, advance gold 12.');
    expect(said).toContain('- a warrior: 100 moves, 10 in a hundred of them back, 4 for nothing, on floor 1 at move 23, 2 at move 50, 3 at move 88, fell');
    // Said beside the towns and sites, which it pulls against, and holding nothing yet (OR-13727).
    expect(Object.keys(MetNight.ledger(now)).filter(k => k.includes('floor'))).toEqual([]);
  });
  // A return with the bell in hand read as wandering (OR-11283).
  it('tells coming back from wandering back, and holds the wandering alone', () => {
    expect(MetNight.came(Lives.three)).toEqual([['empty', 23], ['got', 18], ['way', 13], ['rest', 6]]);
    const now = MetNight.read(Lives.three);
    expect(MetNight.table(Lives.three, now, now)).toContain(
      'Come back to it: ground lost 23, with something got or an aim taken up 18, by a new way 13, for a bed or a cure 6.');
    expect(MetNight.short(now, { ...now, 'ground lost': 5 })).toEqual(['ground lost: 7, kept 5']);
  });
  // Out of doors with a way never taken and none shown, or told that the aim is beyond the company and shown no work
  // (OR-11106): said, each with its life and move, and holding nothing.
  it('names the pages that show no way never taken, or no work for a company its aim is beyond', async () => {
    const now = MetNight.read(Lives.three);
    expect(MetNight.table(Lives.three, now, now)).toContain('Pages that lack something: a thief unshown 3 region__s1_fork, ');
    expect(Object.keys(MetNight.ledger(now))).not.toContain('met.ways unshown');
    const t = await Tiny.start(`Place green "the green" is room outdoors. Place lane "the lane" is room outdoors.
      Passage gate "the gate" is path between green and lane. Company party "You" of 1 at green. Goal false.`, { horizon: [] });
    const { glance, screen } = t;
    expect(PageLacks.of({ glance, screen })).toEqual([]);
    expect(PageLacks.of({ glance: { ...glance, acts: [] }, screen })).toEqual(['unshown']);
    const said = 'The goblins are beyond the company as it is.';
    const beyond = { ...glance, acts: [], continuance: { kind: 'frontier' as const, said } };
    expect(PageLacks.of({ glance: beyond, screen: { ...screen, exits: [] } })).toEqual(['workless']);
  });
  it('tells a wand used in combat from gear carried or seen, excluding enemy acts and old logs', () => {
    const command = { actor: 'hero', ability: 'item-wand_of_blur' };
    const used = Met.used(['hero'], [{ type: 'action', command }, { type: 'action', command: { actor: 'foe',
      ability: 'item-wand_of_pain' } }, { type: 'action', command: { actor: 'hero', ability: 'blur' } }]);
    expect(used).toEqual(['wand_of_blur']);
    const life = Lives.of('a thief', { things: ['wand_of_blur', 'cloak', 'rope'], carried: ['wand_of_blur', 'cloak'],
      equipped: ['cloak'], usedInCombat: used });
    expect(MetNight.gear(Lives.three)).toEqual([]);
    expect(MetNight.gear([...Lives.three, life])[0])
      .toBe('In 1 measured life, companies carried 2 kinds of gear, equipped 1 and used 1 in combat (wand_of_blur).');
  });
  it('names what is placed in the world and met by none of them', () => {
    const { things } = MetNight.unmet(Lives.three);
    expect(things.length).toBeGreaterThan(100);
    expect(things).not.toContain('torch');
  });
  // What a life stood beside and did not fight (OR-11105): an animal seen in the open, a beast that warned it off.
  it('reads the kinds that stand where a life stands, a group by its members, people apart', async () => {
    const t = await Tiny.start(`
      Place stones "the fallen stones" is room outdoors.
      Company party "You" of 1 at stones.
      Person beast "a rhinoceros" at stones { Role "a grey beast". Species rhino. Lair stones. }
      Person hinds "two hinds" at stones { Role "two hinds". Species deer. Numbers 2. Lair stones. }
      Person smith "Hob" at stones { Role "a smith". }
      Goal false.`, { horizon: ['inhabitants'] });
    expect(Met.beside(t.campaign, t.screen.people.map(p => p.id)).sort()).toEqual(['deer', 'deer', 'rhino']);
    expect(Met.beside(t.campaign, [])).toEqual([]);
  });
});
describe('the lives of a night', () => {
  // Four of a country in one process, and four such at once, were more than a runner holds (OR-13695).
  it('are read each in a process of its own, in their order, and none is left out unsaid', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'kyrie-lives-')), script = join(dir, 'life.ts');
    try {
      writeFileSync(script, `const [moves, callings, seed] = process.argv.slice(2);
        console.log(JSON.stringify({ life: seed + ' ' + callings.split('=')[1], moves, pid: process.pid }));`);
      const lives = MetNight.lives(await MetNight.walked(script, '7')) as unknown as { life: string; pid: number }[];
      expect(lives.map(l => l.life)).toEqual(MetNight.seeds.flatMap(seed => Met.callings.map(c => `${seed} ${c}`)));
      expect(new Set(lives.map(l => l.pid)).size).toBe(lives.length);
      writeFileSync(script, 'process.exit(process.argv[4] === \'kite\' ? 1 : (console.log(\'{}\'), 0));');
      expect(await MetNight.walked(script, '7').then(() => 'read', String)).toMatch(/^Error: kite \w+'s life was not read/);
    } finally { rmSync(dir, { recursive: true, force: true }); }
  }, 30_000);
});
