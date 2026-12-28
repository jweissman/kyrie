import { describe, expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import { KyrTemplates } from '../src/world/kyr-template';
import { Tiny } from './support/tiny';
import { ModuleWriter, World } from 'kyr-lang';
import { Undertakings } from '../src/presentation/undertakings';

// The one who waits on the ledge above the first deep is a companion with a story of their own (OR-7452; the owner,
// 4 December: "always have at least a few stories … a paragon quest that grants a perk, a turn in a personal arc
// quest, a dramatic death or exit from the stage — although if you intervene they can live a quiet life"). Proved on
// data/generation/town/below.kyrt's own sections, filled for a tiny deep: the ledge, the first level's far room, the
// last level's, and the Company's house, a step apart.
class Ledge {
  static readonly template = KyrTemplates.parse(readFileSync('data/generation/town/below.kyrt', 'utf8'));
  static async start(kind: 'delver' | 'mourner', gear = '', fee = '0') {
    const values = { w: 'ledge', site: 'the old workings', name: 'Lambert', he: 'he', his: 'his', him: 'him',
      calling: 'warrior', fee, town: 'Oakhythe', folk: 'human', t: 'oak', first: 'far', last: 'bottom',
      house: 'house' };
    const lines = KyrTemplates.choose(this.template, 'ledge', values, { waiting: kind })
      .filter(s => s.group !== 'left').flatMap(s => KyrTemplates.fill(s.lines, values));
    const kyr = `Module p "The ledge" {
      Place field "Field" is wilderness.
      Place house "the Company's house" is room within field.
      Place ledge "the ledge" is room within field.
      Place far "the far gallery" is room within field.
      Place bottom "the bottom" is room within field.
      Passage stair "the stair" between house and ledge. Passage on "a gallery" between ledge and far.
      Passage down "a shaft" between far and bottom. Place elsewhere "somewhere else" is room.
      Company party "You" of 1 at ledge.
      ${gear}
      ${lines.join('\n')}
    }`;
    return Tiny.start(kyr, { seed: 'ledge', horizon: ['care', 'belongings'], party: [{ name: 'Hawise', raceId: 'human', classId: 'warrior' }] });
  }
  static traits(t: Tiny, name: string): string[] {
    const store = (t.campaign as unknown as { tickState: { creatures: { peek(id: string): { name?: string;
      traits?: string[] } }; definition: { actors: { id: string; members: string[] }[] } } }).tickState;
    const members = store.definition.actors.find(a => a.id === 'party')!.members.map(id => store.creatures.peek(id));
    return members.find(m => m.name === name)?.traits ?? [];
  }
  // Whether the company is after what the one who waits came down for (OR-11099).
  static sought(t: Tiny): boolean { return Undertakings.held(t.campaign).some(o => o.id === 'p__ledge_wt_sought'); }
  // A fact of the module's own ids (p__…), the company's by default.
  static holds(t: Tiny, name: string, ...args: string[]): boolean {
    return t.world.holds(World.key(ModuleWriter.call(`p__${name}`, ...(args.length ? args.map(a => `p__${a}`) : ['party']))));
  }
}

describe('the companion on the ledge above the first deep', () => {
  // A life whose last coin had gone on the road was told a price it had not got, and went down without them (OR-13001).
  it('comes with a company that has not got the fee, for it out of the first coin they find', async () => {
    const t = await Ledge.start('delver', '', '6'), purse = () => t.world.number(ModuleWriter.call('quantity', 'party', 'gold'));
    t.journey.coin(2);
    await t.play('Ask Lambert whether he would come down with you');
    expect(t.journey.latest).toContain("'Owe it me,' says Lambert. 'Out of the first we find.'");
    await t.play('Ask Lambert to join');
    expect([purse(), Ledge.holds(t, 'ledge_waiting_owed')]).toEqual([2, true]);
    t.journey.coin(11);
    await t.play('>p__far');
    expect([purse(), Ledge.holds(t, 'ledge_waiting_owed')]).toEqual([5, false]);
  });
  it('tells three stories, and its mother\'s face, found by the mark it told of, teaches the Searcher perk', async () => {
    const t = await Ledge.start('delver'), j = t.journey;
    await t.play('Ask Lambert whether he would come down with you', 'Ask Lambert to join');
    await t.play('Ask Lambert about the old ore', 'Ask Lambert about his mother', 'Ask Lambert why he came alone');
    for (const n of [1, 2, 3]) { expect(t.world.holds(World.key(ModuleWriter.call('knows', 'party', `p__ledge_wt_story${n}`)))).toBe(true); }
    expect(j.offers('Search the far wall')).toBe(false);
    expect(Ledge.sought(t)).toBe(true);
    await t.play('>p__far', 'Search the far wall for the hammer and star with Lambert');
    expect(Ledge.sought(t)).toBe(false);
    expect(Ledge.traits(t, 'Lambert')).toContain('searcher');
    expect(Ledge.holds(t, 'ledge_wt_found')).toBe(true);
    // Not having seen the bottom, he turns for home, and at the Company's house keeps a quiet life.
    await t.play('Ask Lambert what he means to do now');
    expect(Ledge.holds(t, 'ledge_wt_bound_home')).toBe(true);
    await t.play('>p__ledge', '>p__house');
    expect(Ledge.holds(t, 'ledge_wt_settled')).toBe(true);
    expect(t.world.holds(World.key(ModuleWriter.call('travelsWith', 'p__ledge_waiting', 'party')))).toBe(false);
    expect(t.where('p__ledge_waiting')).toBe('p__house');
  }, 60000);

  it('once the company has seen the bottom, goes on into the dark, or is talked out of it', async () => {
    for (const stay of [false, true]) {
      const t = await Ledge.start('mourner');
      await t.play('Ask Lambert whether he would come down with you', 'Ask Lambert to join',
        'Ask Lambert about his brother', 'Ask Lambert what his brother carried', '>p__far',
        'Look for the blue glass with Lambert');
      expect(Ledge.traits(t, 'Lambert')).toContain('watchful');
      expect(Ledge.holds(t, 'ledge_wt_found')).toBe(true);
      await t.play('>p__bottom', '>p__far', 'Ask Lambert what he means to do now');
      expect(Ledge.holds(t, 'ledge_wt_bound_deep')).toBe(true);
      await t.play('>p__bottom');
      expect(Ledge.holds(t, 'ledge_wt_parting')).toBe(true);
      if (stay) {
        await t.play('Talk Lambert out of going on');
        expect(Ledge.holds(t, 'ledge_wt_settled')).toBe(true);
        expect(t.where('p__ledge_waiting')).toBe('p__house');
      } else {
        await t.play('Wait an hour');
        expect(Ledge.holds(t, 'ledge_wt_gone')).toBe(true);
        expect(t.where('p__ledge_waiting')).toBe('p__elsewhere');
        expect(t.world.holds(World.key(ModuleWriter.call('travelsWith', 'p__ledge_waiting', 'party')))).toBe(false);
      }
    }
  }, 60000);
  // Lambert's brother is below (OR-2132: "If we find him, we bring him up" had been words and nothing else): at the
  // bottom he meant to reach, with a broken leg. Brought up, he keeps the Company's fire, and Lambert has no one left
  // below to go on after.
  it('finds the brother at the bottom, his leg bound so that he walks out with the company', async () => {
    const t = await Ledge.start('mourner', 'Initially Give herbs to party.');
    expect(Ledge.sought(t)).toBe(false);
    await t.play('Ask Lambert whether he would come down with you', 'Ask Lambert to join');
    expect(Ledge.sought(t)).toBe(true);
    await t.play('>p__far', '>p__bottom');
    expect(t.where('p__ledge_wt_brother')).toBe('p__bottom');
    await t.play('Bind Lambert\'s brother\'s leg with herbs');
    expect(t.world.holds(World.key(ModuleWriter.call('travelsWith', 'p__ledge_wt_brother', 'party')))).toBe(true);
    await t.play('>p__far', '>p__ledge', '>p__house');
    expect(Ledge.holds(t, 'ledge_wt_saved')).toBe(true);
    expect(t.where('p__ledge_wt_brother')).toBe('p__house');
    // And the card that kept him, Hope (OR-8179).
    expect(t.world.test(ModuleWriter.call('holding', 'party', 'lesser_hope'))).toBe(true);
    await t.play('Ask Lambert what he means to do now');
    expect(Ledge.holds(t, 'ledge_wt_bound_home')).toBe(true);
    expect(Ledge.holds(t, 'ledge_wt_bound_deep')).toBe(false);
  }, 60000);
  it('or sends Lambert up with him, and goes on without Lambert', async () => {
    const t = await Ledge.start('mourner');
    await t.play('Ask Lambert whether he would come down with you', 'Ask Lambert to join', '>p__far', '>p__bottom');
    expect(t.journey.offers('Carry Lambert\'s brother up on the rope')).toBe(false);
    await t.play('Send Lambert up with his brother');
    expect(t.where('p__ledge_wt_brother')).toBe('p__house');
    expect(t.where('p__ledge_waiting')).toBe('p__house');
    expect(t.world.holds(World.key(ModuleWriter.call('travelsWith', 'p__ledge_waiting', 'party')))).toBe(false);
    expect(Ledge.holds(t, 'ledge_wt_saved')).toBe(true);
  }, 60000);
});
