import { AttackRoutine } from '../src/attack-routine';
import { CreatureFidelity } from '../src/cli/srd-creature-fidelity';
import { Effects } from '../src/effects';
import { Targeting } from '../src/rules/targeting';
import { ItemCatalog } from '../src/item-catalog';
import { describe, expect, it } from 'bun:test';
import { Content } from '../src/content';
import { Canon } from '../src/canon/canon';
import { CreatureVariants } from '../src/creature-variants';
import { KindDefenses } from '../src/kind-defenses';
import { RegionStock } from '../src/world/region-stock';
import type { EffectContext } from '../src/effects';

// The SRD skeleton template's defenses on Kyr's skeletal
// (doc/architecture/mission-22/srd-proving-cases.md (archived: docs-prune-2026-12-28), case 53):
// damage reduction 5/bludgeoning and immunity to cold, on every skeletal kind, by an alias (the bone hound) or a
// template (the Bound Howe's mounts); a first den's skeletal pair held without them (skeletal_held), until a blunt
// weapon is on offer in the first town.
const c = new Content('skeletal');
const context = {} as EffectContext;
const struck = (raceId: string, type: string) =>
  KindDefenses.mitigate(c.creature(raceId, 'b', 'goblins', 1), { amount: 9, bonus: 0, type }, context).amount;
describe('the skeleton\'s defenses', () => {
  it('turn five of a blade\'s or a point\'s blow, none of a club\'s, and all of cold, from a bone hound', () => {
    expect([struck('bone_hound', 'slashing'), struck('bone_hound', 'piercing'), struck('bone_hound', 'bludgeoning'),
      struck('bone_hound', 'cold'), struck('bone_hound', 'fire')]).toEqual([4, 4, 9, 0, 9]);
  });
  it('are a template\'s too: a horse made skeletal is the skeletal horse, with them', () => {
    const horse = c.createCreature(ItemCatalog.canon, 'h', { raceId: 'horse', template: 'skeletal', level: 4 });
    expect(horse.raceId).toBe('horse/skeletal');
    expect(Canon.creature(horse.raceId).defenses).toContainEqual({ kind: 'immunity', to: ['cold'] });
  });
});
describe('a first den\'s skeletal pair, held', () => {
  it('is the same kind without them, never drawn as a template', () => {
    expect(RegionStock.held('bone_hound')).toBe('bone_hound_held');
    expect(RegionStock.held('wolf')).toBe('wolf');
    expect([struck('bone_hound_held', 'slashing'), struck('bone_hound_held', 'cold')]).toEqual([9, 9]);
    expect(CreatureVariants.templates).toContain('skeletal');
    expect(CreatureVariants.templates).not.toContain('skeletal_held');
  });
});

describe('the dead keep their shapes', () => {
  const bones = ['wolf/wolf_skeleton', 'owlbear/owlbear_skeleton', 'chimera/chimera_skeleton'];
  const corpses = ['kobold_zombie', 'ogre_zombie', 'wyvern/wyvern_zombie', 'grey_render/gray_render_zombie'];
  it('uses the printed defences and attacks and leaves the living behind', () => {
    for (const kind of [...bones, ...corpses]) {
      const f = c.creature(kind, 'dead', 'goblins', 12);
      expect(CreatureFidelity.row(kind, f).grades).toMatchObject({ structural: 'pass', resolution: 'pass' });
      expect(Targeting.bears(f, 'living|humanoid|animal')).toBeFalse();
      expect(Targeting.bears(f, 'undead')).toBeTrue();
      expect(Effects.immune(f, 'drain')).toBeTrue();
      expect(Effects.immune(f, 'poison')).toBeTrue();
      expect(Effects.modifiers(f).darkvision).toBeTrue();
      expect([struck(kind, 'cold'), struck(kind, 'slashing'), struck(kind, 'bludgeoning')])
        .toEqual(bones.includes(kind) ? [0, 4, 9] : [9, 9, 4]);
      if (corpses.includes(kind)) { expect(AttackRoutine.armed(f, 'melee')).toHaveLength(1); }
    }
    const wolf = c.creature('wolf', 'living', 'goblins', 1);
    expect(Targeting.bears(wolf, 'animal')).toBeTrue();
    expect(Effects.immune(wolf, 'drain')).toBeFalse();
  });
  it('keeps the two jaws of a chimera distinct in the forecast and on the blow', () => {
    const f = c.creature('chimera/chimera_skeleton', 'bones', 'goblins', 1);
    const dice = ['2d6', '1d8', '1d8', '1d6', '1d6'], blows: string[] = [];
    expect(AttackRoutine.armed(f, 'melee').map(a => a.equipment.weapon.damage)).toEqual(dice);
    AttackRoutine.strike(f, 'melee', { events: [] }, () => { blows.push(f.equipment.weapon.damage); return false; });
    expect(blows).toEqual(dice);
    expect(f.abilities).not.toContain('fireball');
  });
});
