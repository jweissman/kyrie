import type { Module } from 'kyr-lang';
import type { ModuleDraft } from './module-namespace';

// Where a part brings its host's company (the player, and their members), the company comes first among the host's own
// of each sort, as the host's own compiling put it (ModuleAssembly: the company before the people; the gear the engine
// declares, by its creatures in their order): its actor, its creatures, their entities and their gear. The rest of the
// part after everything installed before it. (prior: the creatures installed before it.)
export class CompanyFirst {
  private readonly members: Set<string>; private readonly scope: string; private readonly hosts: Set<string>;
  private readonly brought: boolean; private readonly part: boolean;
  constructor(draft: ModuleDraft, prior: readonly { id: string }[]) {
    const player = draft.part ? draft.instance.campaign!.actors.find(a => a.player) : undefined;
    this.brought = !!player; this.part = !!draft.part; this.members = new Set(player?.members); this.scope = `${draft.id}__`;
    this.hosts = new Set(prior.filter(c => c.id.startsWith(this.scope)).map(c => c.id));
  }
  actors<T extends { id: string; player?: boolean }>(list: T[]): T[] {
    return this.ahead(list, a => a.player === true, a => a.id.startsWith(this.scope));
  }
  creatures<T extends { id: string }>(list: T[]): T[] {
    return this.ahead(list, c => this.members.has(c.id), c => c.id.startsWith(this.scope));
  }
  entities(list: Module['entities']): Module['entities'] {
    const people = this.ahead(list, e => this.members.has(e.creatureId ?? ''),
      e => !!e.creatureId?.startsWith(this.scope));
    return this.ahead(people, e => this.members.has(CompanyFirst.carrier(e.id)),
      e => this.hosts.has(CompanyFirst.carrier(e.id)));
  }
  // A part's own placed among its host's: after the last of the host's of each sort, as one of the host's files was
  // compiled before the next installation's, whatever was installed between (a country made ahead, its company's part
  // installed at Play: OR-4544). added: the ids of the part's.
  among<T>(list: T[], added: ReadonlySet<string>, id: (x: T) => string): T[] {
    if (!this.part || !added.size) { return list; }
    const mine = list.filter(x => added.has(id(x))), rest = list.filter(x => !added.has(id(x)));
    const at = rest.findLastIndex(x => id(x).startsWith(this.scope));
    return at < 0 ? list : [...rest.slice(0, at + 1), ...mine, ...rest.slice(at + 1)];
  }
  // The joined module's lists so, the company first among the host's own.
  module(m: Module, part: Module): Module {
    return { ...m, entities: this.entities(this.placed(m.entities, part.entities, e => e.id)!),
      actions: this.placed(m.actions, part.actions, a => a.id)!, rules: this.placed(m.rules, part.rules, r => r.id),
      observations: this.placed(m.observations, part.observations, o => o.id),
      objectives: this.placed(m.objectives, part.objectives, o => o.id),
      pursuits: this.placed(m.pursuits, part.pursuits, p => `${p.actor}`) };
  }
  private placed<T>(list: T[] | undefined, added: T[] | undefined, id: (x: T) => string): T[] | undefined {
    return list && this.among(list, new Set(added?.map(id)), id);
  }
  // Whose gear a thing is, by its id (Overlays.gearId: the creature's, then its kind's).
  private static carrier(id: string): string { const at = id.lastIndexOf('__'); return at < 0 ? '' : id.slice(0, at); }
  // The list with what is ours moved before the first of the host's (where there is one).
  private ahead<T>(list: T[], ours: (x: T) => boolean, host: (x: T) => boolean): T[] {
    const first = this.brought ? list.filter(ours) : [];
    if (!first.length) { return list; }
    const rest = list.filter(x => !ours(x)), at = rest.findIndex(host);
    return at < 0 ? list : [...rest.slice(0, at), ...first, ...rest.slice(at)];
  }
}
