import { describe, expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import { ModuleWriter, World } from 'kyr-lang';
import { KyrTemplates } from '../src/world/kyr-template';
import { RegionWoods } from '../src/world/region-woods';
import { Tiny } from './support/tiny';

// The reference town's traveller, met at the fire, is a companion with a story of their own (OR-7452; the owner,
// 4 December: "always have at least a few stories … a paragon quest that grants a perk, a turn in a personal arc
// quest, a dramatic death or exit from the stage — although if you intervene they can live a quiet life"). Proved on
// data/generation/town/woods.kyrt's own `companion` and `tale` sections, filled for a tiny town: the green, the
// taproom, the boar's wallow (its boar already down), the burners' clearing and the stair under the stones, a step
// apart.
class Woods {
  static readonly template = KyrTemplates.parse(readFileSync('data/generation/town/woods.kyrt', 'utf8'));
  static async start(boar = 'Entity oak_wood_boar: group "the old boar".') {
    const values = { t: 'oak', town: 'Oakhythe', w: 'stair', ...RegionWoods.said(RegionWoods.ride) };
    const lines = this.template.sections.filter(s => ['tale', 'companion'].includes(s.group))
      .flatMap(s => KyrTemplates.fill(s.lines, values));
    const kyr = `Module p "The woods" {
      Place field "Field" is wilderness.
      Place oak_taproom "the taproom" is room within field.
      Place oak_green "the green" is room within field.
      Place oak_wood_wallow "the boar's wallow" is room within field.
      Place oak_wood_burners "the burners' clearing" is room within field.
      Place stair "the stair" is room within field. Place elsewhere "somewhere else" is room.
      Passage door "the door" between oak_taproom and oak_green. Passage path "the path" between oak_green and oak_wood_wallow.
      Passage track "the track" between oak_wood_wallow and oak_wood_burners.
      Passage steps "the steps" between oak_wood_burners and stair.
      ${boar}
      Company party "You" of 1 at oak_taproom.
      Person oak_traveller "Thea" at oak_taproom { Ancestry human. Class warrior. Peaceable. Pronouns she. }
      Initially Assert willing(oak_traveller, party). Initially Set hire(oak_traveller) to 0.
      ${lines.join('\n')}
    }`;
    return Tiny.start(kyr, { seed: 'woods', horizon: ['care'], party: [{ name: 'Hawise', raceId: 'human', classId: 'warrior' }] });
  }
  static traits(t: Tiny, name: string): string[] {
    const store = (t.campaign as unknown as { tickState: { creatures: { peek(id: string): { name?: string;
      traits?: string[] } }; definition: { actors: { id: string; members: string[] }[] } } }).tickState;
    const members = store.definition.actors.find(a => a.id === 'party')!.members.map(id => store.creatures.peek(id));
    return members.find(m => m.name === name)?.traits ?? [];
  }
  static holds(t: Tiny, name: string, ...args: string[]): boolean {
    return t.world.holds(World.key(ModuleWriter.call(name, ...args.length ? args : ['party'])));
  }
}

describe('the reference town\'s traveller', () => {
  it('tells of the boar, and laying its tusk where a friend lies teaches the Tactician perk', async () => {
    const t = await Woods.start();
    await t.play('Ask Thea to join', 'Ask Thea about the old woods', 'Ask Thea where the friend lies',
      'Ask Thea about Oakhythe');
    for (const n of [1, 2, 3]) { expect(Woods.holds(t, 'knows', 'party', `p__oak_tr_story${n}`)).toBe(true); }
    await t.play('>p__oak_green', '>p__oak_wood_wallow');
    expect(Woods.holds(t, 'p__oak_tr_stood')).toBe(true);
    await t.play('>p__oak_wood_burners', 'Lay the boar\'s tusk on the cold hearth with Thea');
    expect(Woods.traits(t, 'Thea')).toContain('tactician');
    expect(Woods.holds(t, 'p__oak_tr_laid')).toBe(true);
    // Having been below the stones, she means to stay, and at the taproom keeps a quiet life.
    await t.play('>p__stair', '>p__oak_wood_burners', 'Ask Thea what comes next');
    expect(Woods.holds(t, 'p__oak_tr_bound_stay')).toBe(true);
    await t.play('>p__oak_taproom');
    expect(Woods.holds(t, 'p__oak_tr_settled')).toBe(true);
    expect(t.where('p__oak_traveller')).toBe('p__oak_taproom');
  }, 60000);

  // The clearing had held no such hearth, and she had said nothing there (the blind returner of 27 December, P57 and
  // P221 to P228; OR-12605).
  it('stops where the friend lies, come there while the boar lives, and says what is owed him, once', async () => {
    const t = await Woods.start('Person oak_wood_boar "the old boar" at elsewhere { Species boar. Peaceable. }');
    const there = async () => {
      const from = t.journey.taken.length;
      await t.play('>p__oak_wood_burners');
      return t.journey.taken.slice(from).map(x => x.told ?? '').join(' ');
    };
    await t.play('Ask Thea to join', 'Ask Thea about the old woods');
    expect(await there()).not.toContain('Thea stops');
    await t.play('>p__oak_wood_wallow', 'Ask Thea where the friend lies');
    expect(await there()).toContain('Thea stops by a hearth ringed with stones. \'I owe him the boar,\' says Thea.');
    await t.play('>p__oak_wood_wallow');
    expect(await there()).not.toContain('Thea stops');
  });

  it('not having been below, takes the road from the green, unless asked to stay', async () => {
    for (const stay of [false, true]) {
      const t = await Woods.start();
      await t.play('Ask Thea to join', 'Ask Thea about the old woods', 'Ask Thea where the friend lies',
        '>p__oak_green', '>p__oak_wood_wallow', '>p__oak_wood_burners',
        'Lay the boar\'s tusk on the cold hearth with Thea', 'Ask Thea what comes next');
      expect(Woods.holds(t, 'p__oak_tr_bound_road')).toBe(true);
      await t.play('>p__oak_green');
      expect(Woods.holds(t, 'p__oak_tr_parting')).toBe(true);
      if (stay) {
        await t.play('Ask Thea to stay in Oakhythe');
        expect(Woods.holds(t, 'p__oak_tr_settled')).toBe(true);
        expect(t.where('p__oak_traveller')).toBe('p__oak_taproom');
      } else {
        await t.play('Wait an hour');
        expect(Woods.holds(t, 'p__oak_tr_gone')).toBe(true);
        expect(t.where('p__oak_traveller')).toBe('p__elsewhere');
      }
    }
  }, 60000);
});
