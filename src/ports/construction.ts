import type { World } from 'kyr-lang';

// SPIKE. What the campaign asks of whoever constructs worlds, as an act that builds is done (`Resolve build(at, what).`):
// the world with it built, or why it cannot be. Given by a composition root, as the realiser is.
export class Construction {
  static given?: (world: World, args: readonly string[]) => World | string;
  static done(world: World, args: readonly string[]): World {
    const built = this.given?.(world, args) ?? 'nothing here builds';
    if (typeof built === 'string') { throw new Error(`Cannot build ${args.join(', ')}: ${built}`); }
    return built;
  }
}
