import { describe, expect, it } from 'bun:test';
import { CreaturePortraits } from '../../src/paintings/creature-portraits';
import { ItemCatalog } from '../../src/item-catalog';
import { Battle } from '../../src/battle';
import { Content } from '../../src/content';
import { CombatModel } from '../../src/ui/combat-model';

// A creature is not shown by a painting that contradicts it (CO-04: an ice elemental had the elemental's burning
// rock): a variation that its base's painting would belie says so (portrait: null), and is drawn by its emblem; one
// the painting fits keeps it.
describe('an elemental', () => {
  it('of fire, lava or earth is painted as the burning rock, and one of ice, water or air is not', () => {
    for (const fits of ['fire', 'lava', 'earth']) {
      expect(CreaturePortraits.painting(ItemCatalog.canon, `elemental/${fits}_element`)).toBe('monsters/elemental');
    }
    for (const belies of ['ice', 'water', 'air', 'storm', 'crystal']) {
      expect(CreaturePortraits.painting(ItemCatalog.canon, `elemental/${belies}_element`)).toBeUndefined();
    }
  });
});
// The first fight's foe is the church's cat, some months buried, and had been painted as a live tabby washed and fed: a
// foe is a kind and what varies it, and the picture had been the kind's alone (OR-13468).
describe('the risen dead of a kind', () => {
  const painted = (kind: string, ...varied: string[]) => CreaturePortraits.painting(ItemCatalog.canon, kind, varied);
  it('are neither a live beast nor, of a beast, a dead man walking, in their flesh or their bones', () => {
    expect([painted('cat'), painted('cat', 'old')]).toEqual(['animals/cat', 'animals/cat']);
    for (const risen of ['zombie', 'skeletal', 'skeletal_held']) {
      expect([painted('cat', risen), painted(`wolf/${risen}`)]).toEqual(['death', 'death']);
    }
    expect(painted('wolf', 'vampiric')).toBe('animals/wolf');
    expect(painted('elemental', 'ice_element')).toBeUndefined();
  });
  it('are shown so on their cards in a fight', () => {
    const cat = new Content('m').creature('cat', 'cat', 'goblins');
    const battle = new Battle({ id: 'm', combatants: [new Content('m').creature('rat', 'rat', 'fighters'),
      { ...cat, variations: ['zombie'] }], abilities: Content.abilities }, 'cat');
    expect(CombatModel.build(battle).foes[0]!.face).toMatchObject({ id: 'death', src: 'paintings/death.webp' });
  });
});
