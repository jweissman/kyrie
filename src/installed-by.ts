import { EntityIndex, type Module } from 'kyr-lang';

// Which installation declared an aim or an observation (its adventure's, its country's, the life's own): written on it
// as it is installed (ModuleNamespace), as an act's identity is (OR-7968), and read here, never out of the front of its
// id (OR-9547). None for what no installation declared (the shared rules' own).
// So is an entity of its own (a place, a person, a thing), and a relation or a measure; and these two, and a place and
// a passage, with the name each was declared by.
export interface Declared { installation?: string; declaration?: string }
export class InstalledBy {
  // The installation a chosen life's origin is, and the one its standing's living is (data/standing).
  static readonly origin = 'origin';
  static readonly standing = 'standing';
  // The country the life begins in (WorldAssembler's region).
  static readonly country = 'region';
  static of(declared: object | undefined): string | undefined {
    return (declared as Declared | undefined)?.installation;
  }
  static entity(module: Pick<Module, 'entities'>, id: string): string | undefined {
    return this.of(EntityIndex.of(module.entities).byId.get(id));
  }
  // The name a relation, a measure, a place or a passage was declared by in what installed it (a country's surveyed, in
  // every country); none for the shared rules' own, or one imported.
  static as(declared: object | undefined): string | undefined {
    return (declared as Declared | undefined)?.declaration;
  }
}
