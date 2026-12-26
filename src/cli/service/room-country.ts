import { createHash } from 'node:crypto';
import { CampaignCopies } from '../../campaign/campaign-copies';
import type { CampaignSave } from '../../campaign/campaign-types';
import { KeptApart, type Apart } from '../../kept/kept-apart';

type World = CampaignSave['state']['world'];
// What a country is in its file: its module, its definition and its facts, as it stood before anyone came into it.
interface Prepared { version: 1; module: CampaignSave['module']; definition?: CampaignSave['definition']; world: World }
// A room's campaign as its own file has it: those three as they stand apart from its country's (KeptApart), each in
// its place, and the rest of the life whole.
export type RoomSave = Omit<CampaignSave, 'module' | 'definition' | 'state'> & { module: Apart; definition?: Apart;
  state: Omit<CampaignSave['state'], 'world'> & { world: Apart } };

// The country a play service's room was opened in, by the digest of what it is (OR-7740). Its lists are its own, not
// the campaign's they were read from: a list grows in place, and what a room is given since would be taken for the
// country's.
export class RoomCountry {
  private readonly prepared: Prepared;
  // Read from its file, for one room alone, whose world has yet to be written out against it (met).
  private unmet = false;
  private constructor(readonly digest: string, { version, module, definition, world }: Prepared) {
    this.prepared = { version, module: CampaignCopies.arrays(module), world: CampaignCopies.arrays(world),
      ...definition ? { definition: CampaignCopies.arrays(definition) } : {} };
  }
  // A country as it stands, and the text of its file.
  static of({ module, definition, state }: CampaignSave): { country: RoomCountry; text: string } {
    const prepared: Prepared = { version: 1, module, ...definition ? { definition } : {}, world: state.world };
    const text = JSON.stringify(prepared);
    return { country: new RoomCountry(this.named(text), prepared), text };
  }
  static read(text: string): RoomCountry {
    return Object.assign(new RoomCountry(this.named(text), JSON.parse(text) as Prepared), { unmet: true });
  }
  static named(text: string): string { return createHash('sha256').update(text).digest('hex'); }
  apart(save: CampaignSave): RoomSave {
    if (this.unmet) { this.met(save.state.world); }
    const { module, definition, world } = this.prepared;
    return { ...save, module: KeptApart.of(save.module, module),
      definition: save.definition && KeptApart.of(save.definition, definition),
      state: { ...save.state, world: KeptApart.of(save.state.world, world) } };
  }
  whole(save: RoomSave): CampaignSave {
    const { module, definition, world } = this.prepared;
    return { ...save, module: KeptApart.whole(save.module, module) as CampaignSave['module'],
      definition: save.definition === undefined ? undefined
        : KeptApart.whole(save.definition, definition) as CampaignSave['definition'],
      state: { ...save.state, world: KeptApart.whole(save.state.world, world) as World } };
  }
  // A world built of the facts it is given holds copies of them (World), and none is the country's own any more. So the
  // country takes up the world's, each for the one that says the same, once; and they are told by themselves after.
  private met(world: World): void {
    const { relations, measures } = this.prepared.world;
    this.prepared.world = { relations: RoomCountry.taken(relations, world.relations),
      measures: RoomCountry.taken(measures, world.measures) };
    this.unmet = false;
  }
  private static taken<T>(was: readonly T[], now: readonly T[]): T[] {
    const held = new Map(now.map(fact => [JSON.stringify(fact), fact]));
    return was.map(fact => held.get(JSON.stringify(fact)) ?? fact);
  }
}
