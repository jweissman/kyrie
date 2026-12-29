import type { CreatureStore } from '../creature-store';
import type { CombatEvent } from '../model';
import { FieldUse } from './field-use';
import { Overcome } from './overcome';
import { Spoils } from './spoils';
import { LineIndex, World, ModuleWriter, type Change, Milestones, ObservationText, type Predicate } from 'kyr-lang';
import type { CampaignDefinition, InstalledModule } from './definition';
import type { ModuleStatus } from './campaign-types';

export class Progression {
  // Each installed module's standing: failed by an unmet pressure, succeeded by its goal, or still active.
  static statuses(installations: readonly InstalledModule[], world: World,
    observations: Record<string, number>): ModuleStatus[] {
    return installations.filter(m => !m.head).map(m => ({ id: m.id, name: m.name, installedAt: m.installedAt,
      deadline: m.deadline,
      outcome: m.pressures.some(id => world.number(ModuleWriter.call('deficit', id)) > 0) ? 'failure' as const
        : world.test(m.goal) ? 'success' as const : 'active' as const,
      outcomes: Object.fromEntries(m.outcomes.map(o => [o.id, world.test(o.predicate)])),
      developments: m.outcomes.filter(o => observations[`${m.id}.${o.id}`] !== undefined)
        .map(o => ({ id: o.id, elapsed: observations[`${m.id}.${o.id}`]! })) }));
  }
  static check(world: World, definition: CampaignDefinition, elapsed: number): World {
    const changes: Change[] = [];
    for (const pressure of definition.pressures) {
      if (elapsed >= pressure.at && !world.test(ModuleWriter.call('recorded', pressure.id))) {
        changes.push({ kind: 'assert', call: ModuleWriter.call('recorded', pressure.id) },
          { kind: 'set', call: ModuleWriter.call('deficit', pressure.id),
            value: ModuleWriter.number(Math.max(0, pressure.required - world.number(pressure.measure))) });
      }
    }
    return world.apply(changes);
  }
  // What a module is called when it is seen through: its name, said once where its situation and what it was drawn
  // as are called the same ("the drover who did not come home", not twice over).
  private static called(name: string): string {
    const parts = name.split(': '), one = new Set(parts.map(p => p.toLowerCase())).size === 1 ? parts[0]! : name;
    return `${one.charAt(0).toLowerCase()}${one.slice(1)}`;
  }
  // Experience for each module whose goal now holds for the first time; `seen` records when each was resolved.
  // A module resolved by the company's own action, or while the company is at one of its places, is worth its
  // experience; one resolved by others elsewhere (a shepherd burning out a nest while the company sleeps) is not.
  // The world with the arms of those who yielded lying where they did.
  static resolutions(world: World, definition: CampaignDefinition, seen: Record<string, number>,
    award: { elapsed: number; store: CreatureStore; party: string[]; events: CombatEvent[]; own: boolean }): World {
    const player = definition.actors.find(a => a.player)?.id;
    for (const m of definition.installations ?? []) {
      const key = `${m.id}.resolved`;
      if (!m.head && m.experience && seen[key] === undefined && world.test(m.goal)) {
        seen[key] = award.elapsed;
        if (award.own || (player && this.present(world, m, player))) {
          // Said for what it was, so it is not taken for a fight's ("experience: deserters on the road, seen through").
          const from = award.events.length;
          FieldUse.grant(award.store, award.party, m.experience, award.events);
          for (const e of award.events.slice(from)) {
            if (e.type === 'gain' && e.detail === 'experience') { e.detail = `experience: ${this.called(m.name)}, seen through`; e.seen = this.called(m.name); }
          }
        }
      }
    }
    const disarmed = Overcome.award(world, definition, seen, award);
    // And the milestones achieved since (What Tessary Owes: a company grows by what it resolves, not only by fights).
    Progression.milestones(world, seen, award, { definition, player });
    return disarmed.reduce((w, d) => Spoils.left(w, award.store, d), world);
  }
  // Experience for each milestone achieved since last asked, given to the company that did it, once: by its own act;
  // or one whose condition is the company's own doing wherever it stands, its company named in it (travelsWith(?helper,
  // party), knows(party, cut): found someone, or learnt something, only the company can); or while it is at one of its
  // module's places, as a module seen through is (one met by others far off was the company's too: the architecture
  // review's A22). Its own deed had earned nothing where the company stood outside its module's places: Dai recruited
  // in the adit, not the taproom (OR-8577).
  static milestones(world: World, seen: Record<string, number>,
    award: { elapsed: number; store: CreatureStore; party: string[]; events: CombatEvent[]; own?: boolean },
    by?: { definition: CampaignDefinition; player?: string }) {
    // Asked after every watch and resolution, and mostly with nothing new: the milestones are read whole (each one's
    // title and worth looked up) only where one achieved has not yet been seen.
    if (!world.relates('achieved')) { return; }
    if (world.related('achieved').every(r => seen[`${r.args[0]}.achieved`] !== undefined)) { return; }
    for (const m of Milestones.achieved(world)) {
      const key = `${m.id}.achieved`;
      if (seen[key] !== undefined) { continue; }
      seen[key] = award.elapsed;
      if (m.worth <= 0 || !this.earned(world, m.id, award.own, by)) { continue; }
      const from = award.events.length;
      FieldUse.grant(award.store, award.party, m.worth, award.events);
      // Its title said as any authored text is, the names its roles were bound to filled in: "kept Holgar's pans
      // burning", not "kept {region__s1_merchant}'s pans burning" (the cold pans, 19 November).
      const title = ObservationText.render(m.title, world, false);
      for (const e of award.events.slice(from)) {
        if (e.type === 'gain' && e.detail === 'experience') { e.detail = `experience: ${title}`; e.had = title; e.milestone = m.id; }
      }
    }
  }
  private static earned(world: World, id: string, own: boolean | undefined,
    by?: { definition: CampaignDefinition; player?: string }): boolean {
    const m = by?.definition.installations?.find(i => !i.head && id.startsWith(`${i.id}__`));
    return !!own || !m || !by?.player || this.names(world, id, by.player) || this.present(world, m, by.player);
  }
  // Whether the milestone's condition names the company itself, not under a negation.
  private static names(world: World, id: string, player: string): boolean {
    const rule = LineIndex.of(world.module.rules).get(`${id}_achieved`);
    return !!rule && this.named(rule.when, player);
  }
  private static named(p: Predicate, player: string): boolean {
    return p.kind === 'call' ? p.args.includes(player)
      : p.kind === 'and' || p.kind === 'or' ? this.named(p.left, player) || this.named(p.right, player) : false;
  }
  private static present(world: World, m: InstalledModule, player: string): boolean {
    const places = [...world.module.entities.filter(e => e.type === 'place' && e.id.startsWith(`${m.id}__`)).map(e => e.id),
      ...(m.roles ?? []).filter(r => r.type === 'place').map(r => r.entity)];
    return places.some(p => world.test(ModuleWriter.call('at', player, p)));
  }
  static outcomes(world: World, definition: CampaignDefinition): Record<string, boolean> {
    return Object.fromEntries(definition.outcomes.map(o => [o.id, world.test(o.predicate)]));
  }
}
