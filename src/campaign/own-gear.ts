import { ModuleWriter, type World } from 'kyr-lang';

// A life's own gear, taken from it and lying to be taken back (OpeningHeld: restores): worn again where it is taken
// (FieldResolver), and handed back to the life, never to one just joined (Carriers).
export class OwnGear {
  // Whether it goes to the one who plays, whoever is there to pick it up: their own gear, or a thing of their own
  // story, as their origin says (keepsake; OR-11566: a hired pedlar had taken a lost sister's cloak-pin).
  static theirs(world: World, item: string): boolean {
    return this.is(world, item) || (world.relates('keepsake') && world.test(ModuleWriter.call('keepsake', item)));
  }
  static is(world: World, item: string): boolean {
    return world.relates('restores') && world.test(ModuleWriter.call('restores', item));
  }
}
