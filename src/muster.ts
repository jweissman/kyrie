import type { ArenaAbility } from 'kyr-lang';
import { BattleRoll } from './battle-roll';
import { CombatProjection } from './combat-projection';
import { Content } from './content';
import type { ConditionInstance, Creature } from './creature';
import { Effects } from './effects';
import { GatheredModifiers } from './gathered-modifiers';
import { ItemCatalog } from './item-catalog';
import type { Command, EncounterParticipant, Fighter } from './model';
import { Parley } from './parley';
import { Conditions } from './ports/conditions';
import { Metamagic } from './rules/metamagic';
import { ShakingOff } from './rules/shaking-off';

// Where a fight is fought, and in what state its company comes to it, as far as either is held by those who fight.
export interface Mustered { environment?: string; laws?: string[]; weary?: string[]; ready?: string[]; dark?: string[];
  ground?: string }
// Those who fight, made ready: each creature as a fight has it (CombatProjection), what the place and the company's
// state lay on them, and all it is fought with. Made for one fight, or once for a reckoning's, which plays the same
// fight out up to 192 times (DangerSense): each had made the same fighters again from the same creatures, and gathered
// the same modifiers for them, a seventh of its cost (OR-8587).
export class Muster {
  // What a fight is fought under that is not the fighters' own (the place's laws, a company's weariness, its
  // readiness for what it waited for) is held by the fight, and goes with it: it is never written back onto a
  // creature. Written back, it stayed for good (weary after a night's sleep), and the next fight added it again, so a
  // weary company's second fight failed with "Invalid creature conditions": the owner's, attacking a raiding party
  // and in a cave gallery, and What Tessary Owes's author's, set upon by the ebb-runners (its friction E3).
  static readonly held = 'encounter';
  readonly fighters: readonly Fighter[];
  readonly abilities: ArenaAbility[];
  // Whether nothing any of them carries acts as the fight begins (Orsino's onCombatStart).
  readonly quiet: boolean;
  // What the other side means to do in the first round of every fight of these fought alike (its moment, its terms).
  // Where nothing has happened before, no die has had a part in it: it is worked out in the first (Battle.declare).
  meant?: ReadonlyMap<string, Command>;
  // creatures: each participant's, in their order.
  constructor(catalog: ItemCatalog, creatures: readonly Creature[],
    participants: readonly Pick<EncounterParticipant, 'creatureId' | 'team'>[],
    { abilities = Content.abilities, ...at }: Mustered & { abilities?: ArenaAbility[] }) {
    // The laws of the place hold for everyone in the fight, for as long as it lasts.
    const laws = (at.laws ?? []).filter(id => Conditions.exact(id)).map(id => Muster.holding(id));
    this.fighters = participants.map((p, i) => {
      const f = CombatProjection.fighter(catalog, creatures[i]!, p.team);
      // Those too long without sleep fight weary; those who drew it out and waited for it meet it ready.
      // And those with no light fight in the dark.
      const held = ([['weary', at.weary], ['ready', at.ready], ['in_the_dark', at.dark]] as const)
        .filter(([id, who]) => who?.includes(p.creatureId) && Conditions.exact(id)
          && (id !== 'in_the_dark' || !Effects.modifiers(f).darkvision))
        .map(([id]) => Muster.holding(id));
      // Each once: one carrying it already (a fighter set upon after a fight of its own) does not carry it twice.
      // Where the place has a height, everyone in the fight may take it (the SRD's higher ground: OR-2630).
      const on = ShakingOff.borne(f, p.team), fresh = [...laws, ...held].filter(l => !on.some(s => s.id === l.id));
      return { ...f, statuses: [...on, ...fresh], abilities: CombatProjection.at(f.abilities, at.ground),
        ...at.environment ? { environment: at.environment } : {} };
    });
    this.abilities = Muster.armed(abilities, this.fighters);
    BattleRoll.validate(this.fighters, this.abilities);
    this.quiet = !this.fighters.some(f => Effects.hooks(f, 'onCombatStart').length);
  }
  // Each side of a fight, as an encounter takes them.
  static opposed(ours: readonly Creature[], foes: readonly Creature[]): Pick<EncounterParticipant, 'creatureId' | 'team'>[] {
    return [...ours.map(c => ({ creatureId: c.id, team: 'fighters' as const })),
      ...foes.map(c => ({ creatureId: c.id, team: 'goblins' as const }))];
  }
  private static holding(id: string): ConditionInstance {
    return { id, remaining: 1, clock: 'until-removed', source: Muster.held };
  }
  // The catalog's abilities are never changed, so a fight over them reads them as they are; others are copied. What
  // the company carries to use up is fought with as abilities of this fight's own (see ItemCatalog.stock).
  // And words, which every fight has, as it has waiting (see Parley); and the castings a feat makes of what they know.
  static armed(abilities: ArenaAbility[], fighters: readonly Fighter[]): ArenaAbility[] {
    const worded = Parley.worded(abilities === Content.abilities ? abilities : structuredClone(abilities));
    const base = Metamagic.repertoire(worded, fighters);
    const carried = [...new Map(fighters.flatMap(f => Object.keys(f.stock ?? {}).map(id => [id, f] as const)))]
      .filter(([id]) => !base.some(a => a.id === id)).map(([id, f]) => structuredClone(ItemCatalog.fought(f, id)!));
    return carried.length ? [...base, ...carried] : base;
  }
  // One fight's own of each, to be hurt and spent as it goes, the ones here left as they were made. What a fight never
  // changes in place, only ever puts another in the place of, is the same for them all, so that what is gathered from
  // it is gathered once (GatheredModifiers.alike).
  fresh(): Fighter[] {
    return this.fighters.map(f => {
      const own = { ...f }, parts = own as unknown as Record<string, unknown>;
      for (const key in parts) {
        if (typeof parts[key] === 'object' && !Muster.lasting.has(key)) { parts[key] = Muster.copied(parts[key]); }
      }
      GatheredModifiers.alike(f, own);
      return own;
    });
  }
  private static readonly lasting: ReadonlySet<string> = new Set<keyof Fighter>(['equipment', 'traits', 'variations',
    'innate', 'companion', 'maxSlots', 'prepared']);
  private static copied(value: unknown): unknown {
    if (!value || typeof value !== 'object') { return value; }
    if (Array.isArray(value)) { return value.map(v => Muster.copied(v)); }
    return Object.fromEntries(Object.entries(value).map(([key, v]) => [key, Muster.copied(v)]));
  }
}
