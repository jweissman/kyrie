import type { Change, World } from 'kyr-lang';
import type { Creature } from '../../creature';
import type { ItemCatalog } from '../../item-catalog';
import type { PerkContext } from '../../rules/perks';
import type { Declared } from '../creature-declared';
import type { CampaignActor } from '../definition';
import type { Body } from './body';

// One thing that the world may ask of a creature, or of a band of them, and where it comes from: a file of its own
// beside this, and a line of CreatureFacts.sources (DR-704, OR-14211). To add one, write the file and the line.
// A part of a source is said here where something else goes by it, and held by test/small/creature-sources, which
// watches each source work: what it writes, what of a creature it reads, and what of the world.
export interface Source {
  // The relations and measures it writes; and those it writes too that the lint and the world's audit are not told of
  // (EngineWrites): a rule's own, which it only corrects.
  readonly writes: readonly string[];
  readonly corrects?: readonly string[];
  // What it reads of each creature: a field of its record (state's and base's by their own names), or state, all of it.
  readonly creature: readonly string[];
  // What it reads of the world besides what it writes: a change of one has the band read again (Projection).
  readonly world?: readonly string[];
  // The relation or measure without which it is not asked: a world of the kernel's rules alone has few of them (BX-02).
  readonly where?: string;
  // What it is asked again for alone, where nothing else of the band has changed (Turn).
  readonly again?: Turn;
  // Of these, what an earlier build's save may hold otherwise, the source since corrected: a save that differs only in
  // these is brought up to date, and not refused (CreatureFacts.saved).
  readonly revised?: readonly string[];
}
// What alone may have changed for a band (Projection): it stands somewhere else (place), on other ground (ground), or
// a remedy has come into the world that would help one of them (remedy: OR-8418).
export type Turn = 'place' | 'ground' | 'remedy';
// Of a band: what it writes of them together, or of each.
export interface BandSource extends Source { of(band: Band): Change[] }
// Of one of a band, asked of each in turn: all that is written of one before the next.
export interface BodySource extends Source { each(body: Body): Change[] }

// What the module declares, with the world the projection reads what holds now from (see Written.whole).
export interface Scope extends Declared { world: World; catalog: ItemCatalog }
// A band as its sources read it. joined: where its people have joined a company, their bodies there, which its life is
// read by (JoinedLives). ground: where it stands, for what is done better there.
export interface Band {
  actor: CampaignActor; members: Creature[]; joined: Creature[]; scope: Scope; ground?: PerkContext;
}
