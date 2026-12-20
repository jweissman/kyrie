import type { CampaignSave } from '../campaign/campaign-types';

// A kept thing of another shape or version refused whole, before anything of it is read (BRIEF §5C, "clear
// incompatible-version diagnostics"; doc/features/VI-platform/state-refused.feature): a campaign save here, a session's
// checkpoint and a game's record above it (KeptRecord). There is no save-compatibility promise yet (AGENTS.md), so
// nothing is migrated: what is not this build's shape is said, by what it is and where it differs, and never half
// loaded (a record of version 2 had been played as 1, a save without its state had thrown "undefined is not an
// object" from deep in the restore). Each check reads only the outline (versions, kinds, the lists being lists), never
// the world's thousands of facts, so it costs nothing beside the restore it guards.
type Shaped = Record<string, unknown>;
export class KeptShape {
  static readonly versions = { save: 1 } as const;
  // The refusal: what was kept, why it cannot be read, and that nothing of it was.
  static refused(what: string, why: string): Error {
    return Object.assign(new Error(`This ${what} cannot be opened: ${why}. Nothing of it was read.`),
      { name: 'KeptRefused' });
  }
  static is(error: unknown): error is Error { return error instanceof Error && error.name === 'KeptRefused'; }
  // A campaign save (Campaign.save): this build's version, its module, its state, its creatures and its history.
  static save(value: unknown, what = 'campaign save'): asserts value is CampaignSave {
    const save = this.object(value, what, 'it is not a save at all');
    this.version(save, what, this.versions.save);
    const module = this.object(save.module, what, 'it holds no module');
    for (const part of ['entities', 'relations', 'measures', 'actions']) {
      this.list(module[part], what, `its module's ${part}`);
    }
    if (module.declarations !== undefined) { this.list(module.declarations, what, "its module's declarations"); }
    const state = this.object(save.state, what, 'it holds no state');
    this.kind(state.seed, 'string', what, 'its seed');
    const world = this.object(state.world, what, 'its state holds no world');
    this.list(world.relations, what, 'its world\'s facts');
    this.list(world.measures, what, 'its world\'s measures');
    this.list(state.partyIds, what, 'its company\'s members');
    this.kind(state.elapsed, 'number', what, 'its time');
    this.list(save.creatures, what, 'its creatures');
    this.list(save.events, what, 'its history\'s events');
    this.object(save.observations, what, 'it holds no developments');
  }
  // Its version, this build's: said as found where it is another, or none.
  static version(value: Shaped, what: string, ...reads: number[]): void {
    if (reads.includes(value.version as number)) { return; }
    const read = reads.length > 1 ? `versions ${reads.join(' and ')}` : `version ${reads[0]}`;
    throw this.refused(what, value.version === undefined ? `it names no version, and this build reads ${read}`
      : `it is of version ${JSON.stringify(value.version)}, and this build reads ${read}`);
  }
  static object(value: unknown, what: string, why: string): Shaped {
    if (typeof value !== 'object' || value === null || Array.isArray(value)) { throw this.refused(what, why); }
    return value as Shaped;
  }
  static list(value: unknown, what: string, named: string): unknown[] {
    if (!Array.isArray(value)) { throw this.refused(what, `${named} ${value === undefined ? 'are missing' : 'are not a list'}`); }
    return value;
  }
  static kind(value: unknown, kind: 'string' | 'number' | 'boolean', what: string, named: string): void {
    if (typeof value !== kind) { throw this.refused(what, `${named} ${value === undefined ? 'is missing' : `is not a ${kind}`}`); }
  }
}
