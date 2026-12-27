import { createHash } from 'node:crypto';
import { CampaignCopies } from '../../campaign/campaign-copies';
import type { CampaignSave } from '../../campaign/campaign-types';
import { KeptApart, type Apart } from '../../kept/kept-apart';

type World = CampaignSave['state']['world'];
// What a country is: its module, its definition and its facts, as they stood at one time.
interface Prepared { module: CampaignSave['module']; definition?: CampaignSave['definition']; world: World }
// The same three as they stand apart from another country's (KeptApart).
interface Told { module: Apart; definition?: Apart; world: Apart }
// A room's campaign as its own file has it: those three told apart, each in its place, and the rest of the life whole.
export type RoomSave = Omit<CampaignSave, 'module' | 'definition' | 'state'> & Omit<Told, 'world'> & {
  state: Omit<CampaignSave['state'], 'world'> & Pick<Told, 'world'> };

// The country a play service's room was opened in, by the digest of what it is (OR-7740); or the same as it has grown
// for one room, by what was installed in it there, told apart from the one it grew from (on; OR-12121). Its lists are
// its own, not the campaign's they were read from: a list grows in place, and what a room is given since would be
// taken for the country's.
export class RoomCountry {
  private readonly prepared: Prepared;
  // Read from its file, for one room alone, whose world has yet to be written out against it (met).
  private unmet = false;
  private constructor(readonly digest: string, { module, definition, world }: Prepared) {
    this.prepared = { module: CampaignCopies.arrays(module), world: CampaignCopies.arrays(world),
      ...definition ? { definition: CampaignCopies.arrays(definition) } : {} };
  }
  // A country as it stands, and the text of its file.
  static of({ module, definition, state: { world } }: CampaignSave, on?: RoomCountry)
    : { country: RoomCountry; text: string } {
    const prepared: Prepared = { module, ...definition ? { definition } : {}, world };
    const text = JSON.stringify({ version: 1, ...on ? { country: on.digest, ...on.told(prepared) } : prepared });
    return { country: new RoomCountry(this.named(text), prepared), text };
  }
  // One read back, by the name it was asked for by, which its reader has held its text to (named).
  static read(text: string, digest: string, on?: RoomCountry): RoomCountry {
    const kept = JSON.parse(text) as Prepared | Told, prepared = on ? on.made(kept as Told) : kept as Prepared;
    return Object.assign(new RoomCountry(digest, prepared), { unmet: true });
  }
  static named(text: string): string { return createHash('sha256').update(text).digest('hex'); }
  // Whether what is installed in a room is what is installed in this country: its module is then this one's still, and
  // only its facts change from one command to the next.
  installs({ definition }: CampaignSave): boolean {
    const now = definition?.installations ?? [], was = this.prepared.definition?.installations ?? [];
    return now.length === was.length && now.every((m, i) => m === was[i]);
  }
  apart(save: CampaignSave): RoomSave {
    const { module, definition, world } = this.told({ ...save, world: save.state.world });
    return { ...save, module, definition, state: { ...save.state, world } };
  }
  whole(save: RoomSave): CampaignSave {
    const { module, definition, world } = this.made({ ...save, world: save.state.world });
    return { ...save, module, definition, state: { ...save.state, world } };
  }
  private told({ module, definition, world }: Prepared): Told {
    if (this.unmet) { this.met(world); }
    const was = this.prepared;
    return { module: KeptApart.of(module, was.module), world: KeptApart.of(world, was.world),
      ...definition ? { definition: KeptApart.of(definition, was.definition) } : {} };
  }
  private made({ module, definition, world }: Told): Prepared {
    const was = this.prepared, whole: Prepared = { module: KeptApart.whole(module, was.module) as Prepared['module'],
      world: KeptApart.whole(world, was.world) as World };
    if (definition !== undefined) {
      whole.definition = KeptApart.whole(definition, was.definition) as Prepared['definition'];
    }
    return whole;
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
