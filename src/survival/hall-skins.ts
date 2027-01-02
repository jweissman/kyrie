import type { CharmName } from '../rules/charms';
import type { Skin, Skins } from './hall-types';

// What the nova is clothed in, and how it goes (DR-750, OR-14414): one sphere, whatever is stacked on it. Its skin is
// of the spells that stand in one's slots, two at the most; how it goes is by the charm that is in the signature's own.
export class HallSkins {
  private static readonly most = 2;
  private static readonly kinds: Readonly<Record<string, Skin>> = { burning_hands: 'fire', flaming_sphere: 'fire',
    fireball: 'fire', scorching_ray: 'fire', ray_of_frost: 'cold', cone_of_cold: 'cold', ice_storm: 'cold',
    lightning_bolt: 'lightning' };
  private static readonly goes: Readonly<Partial<Record<CharmName, Skins['goes']>>> = { echo: 'follows',
    return: 'draws', linger: 'stands' };
  // spells: in the order that their slots are.
  static of(spells: Iterable<string>, charm?: CharmName): Skins {
    const all = new Set([...spells].flatMap(id => this.kinds[id] ?? [])), goes = charm && this.goes[charm];
    return { all: [...all].slice(0, this.most), ...goes && { goes } };
  }
  private static readonly does: Readonly<Record<Skin, string>> = { fire: 'lights whom it passes',
    cold: 'slows them and then freezes them', lightning: 'leaps on from its edge' };
  private static readonly ways: Readonly<Record<NonNullable<Skins['goes']>, string>> = { follows: 'a second follows it',
    draws: 'it draws them in first', stands: 'it stands about you for a while' };
  // The same in a sentence, after one that says what the sphere is; nothing, where there is nothing on it.
  static says({ all, goes }: Skins): string {
    const does = all.length ? `it ${all.map(s => this.does[s]).join(', and ')}` : '', way = goes ? this.ways[goes] : '';
    const said = [does, way].filter(Boolean).join('; ');
    return said && ` ${said[0]!.toUpperCase()}${said.slice(1)}.`;
  }
}
