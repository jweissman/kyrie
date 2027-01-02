import type { CharmName } from '../rules/charms';
import type { Skin, Skins } from './hall-types';

// What the sphere of the signature is clothed in, and how it goes (DR-773, OR-14441): its skin is of the spell that
// stands in that place; how it goes is by the charm that is in the place itself, or else by those on the spell.
export class HallSkins {
  private static readonly kinds: Readonly<Record<string, Skin>> = { burning_hands: 'fire', flaming_sphere: 'fire',
    fireball: 'fire', scorching_ray: 'fire', ray_of_frost: 'cold', cone_of_cold: 'cold', ice_storm: 'cold',
    lightning_bolt: 'lightning' };
  private static readonly goes: Readonly<Partial<Record<CharmName, Skins['goes']>>> = { echo: 'follows',
    return: 'draws', linger: 'stands',
    fork: 'follows' };
  // charm: of the place. Fork there by itself makes two of whoever plays (HallDouble), and no second sphere.
  static of(spell: string, charm?: CharmName, grafts: readonly CharmName[] = []): Skins {
    const skin = this.kinds[spell], goes = charm && charm !== 'fork' ? this.goes[charm]
      : grafts.map(g => this.goes[g]).find(Boolean);
    return { all: skin ? [skin] : [], ...goes && { goes } };
  }
}
