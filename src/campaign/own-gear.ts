import { ModuleWriter, type World } from 'kyr-lang';

// A life's own gear, taken from it and lying to be taken back (OpeningHeld: restores): worn again where it is taken
// (FieldResolver), and handed back to the life, never to one just joined (Carriers).
export class OwnGear {
  static is(world: World, item: string): boolean {
    return world.relates('restores') && world.test(ModuleWriter.call('restores', item));
  }
}
