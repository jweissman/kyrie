// Which installation declared an aim or an observation (its adventure's, its country's, the life's own): written on it
// as it is installed (ModuleNamespace), as an act's identity is (OR-7968), and read here, never out of the front of its
// id (OR-9547). None for what no installation declared (the shared rules' own).
export interface Declared { installation?: string }
export class InstalledBy {
  // The installation a chosen life's origin is, and the one its standing's living is (data/standing).
  static readonly origin = 'origin';
  static readonly standing = 'standing';
  static of(declared: object | undefined): string | undefined {
    return (declared as Declared | undefined)?.installation;
  }
}
