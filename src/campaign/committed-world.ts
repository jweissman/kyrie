import { World, type Module, type WorldState, ModuleWriter } from 'kyr-lang';
import type { CampaignInstance } from './definition';
import { InstalledInstance } from './installed-instance';
import { ModuleInstallations } from './module-installations';

// A campaign's world as last committed, kept as itself. It is written into the campaign's state as its facts only when
// the state is read whole (a save, the state, an install), not at every commit: Mission 15's profile found the list
// of every fact built again at every commit. Worlds are immutable; one is built per distinct state object (and
// module) rather than per access, and the state kept is the world's own view of itself, not a copy.
// And what the campaign declares is the committed world's module, held here alone (OR-10483): who and what there
// is had had two owners, the world's module and the campaign's, kept in step by installation.
export class CommittedWorld {
  private viewed?: { state: WorldState; module: Module; world: World };
  private stale = false;
  // restored: the module of a game read back, the game's own and nobody else's; or that of one whose facts were read
  // back each once (KeptFacts), the module's first ones the world's.
  constructor(private declared?: Module, private restored: boolean | 'once' = false) {}
  // A campaign's first facts: the world its modules were joined into, begun in as it is and not in a copy of its every
  // fact (OR-9821); or, of an instance that is only a list of facts, those.
  begin(instance: CampaignInstance): WorldState {
    if (!(instance instanceof InstalledInstance)) { return instance.world; }
    const begun = instance.live.begun(), world = begun.view as WorldState;
    this.share({ world }, begun);
    return world;
  }
  get module(): Module { return this.declared!; }
  // A world with someone or something in it that came as itself (World.introduce) brings the module that declares them,
  // checked before it is the campaign's; an installation's is checked as it is joined (ModuleInstallations), and one
  // gone back to (a command undone) was.
  commit(current: { world: WorldState }, world: World) {
    const was = this.viewed?.world, came = was && world.module !== was.module ? world.introduced(was) : [];
    if (came.length) { ModuleInstallations.introduced(was!.module, world, came); }
    this.declared = world.module;
    this.viewed = { state: current.world, module: world.module, world: CommittedWorld.been(world) }; this.stale = true;
  }
  // Where a company has stood, the engine writes as it comes to stand there, however it came: a rule's pass had
  // recorded it only where one found the company standing, so a door that opens on anywhere the company has stood
  // knew neither the green it set out from nor the rooms a road passes (the Grand Tour's 13, GTR-13).
  private static been(world: World): World {
    if (!world.relates('been')) { return world; }
    const due = world.related('company').map(c => c.args[0]!).flatMap(c => {
      const at = world.one('at', c);
      return at && !world.test(ModuleWriter.call('been', c, at)) ? [ModuleWriter.call('been', c, at)] : [];
    });
    return due.length ? world.apply(due.map(call => ({ kind: 'assert' as const, call }))) : world;
  }
  // Another campaign's world, for a copy of it (Campaign.fork) whose state is a copy of that one's, under the copy's
  // module: held as it is until the copy commits another.
  share(current: { world: WorldState }, world: World): World {
    const module = this.module;
    this.viewed = { state: current.world, module, world: world.withModule(module) }; this.stale = false;
    return this.viewed.world;
  }
  // The world's facts, written into the state if they are not there already.
  keep(current: { world: WorldState }) {
    if (!this.stale || !this.viewed) { return; }
    current.world = this.viewed.world.view as WorldState; this.viewed.state = current.world; this.stale = false;
  }
  of(current: { world: WorldState }): World {
    const v = this.viewed, module = this.module;
    if (v && v.module === module && (this.stale || v.state === current.world)) { return v.world; }
    this.keep(current);
    const once = this.restored === 'once', world = new World(module, current.world, once);
    if (once) { current.world = world.view as WorldState; this.restored = false; }
    if (this.restored) { this.holdOnce(current, world); }
    this.viewed = { state: current.world, module, world };
    return world;
  }
  // A game read back holds each fact once, as the one it was written from does (begin): the state's list is the
  // world's own view, and what the module first asserted that is still so is the world's fact. It had held three of
  // most (OR-10681).
  private holdOnce(current: { world: WorldState }, world: World) {
    current.world = world.view as WorldState; this.restored = false;
    const held = new Map(current.world.relations.map(call => [World.key(call), call]));
    for (const c of this.module.initial) {
      if (c.kind === 'assert') { c.call = held.get(World.key(c.call)) ?? c.call; }
    }
  }
}
