import type { CreatureStore } from '../creature-store';
import type { CampaignActor } from './definition';
import { World, type Change } from 'kyr-lang';
import { CreatureDeclared } from './creature-declared';
import { Environment } from './environment';
import { JoinedLives } from './joined-lives';
import { CreatureFacts as Was } from './creature-facts-was';
import { Body } from './creature-sources/body';
import type { Band, BandSource, BodySource, Scope, Source, Turn } from './creature-sources/source';
import { Belongings } from './creature-sources/belongings';
import { Calling } from './creature-sources/calling';
import { Capabilities } from './creature-sources/capabilities';
import { Casting } from './creature-sources/casting';
import { Coin } from './creature-sources/coin';
import { Companions } from './creature-sources/companions';
import { Company } from './creature-sources/company';
import { Condition } from './creature-sources/condition';
import { Crafts } from './creature-sources/crafts';
import { Feats } from './creature-sources/feats';
import { Lessons } from './creature-sources/lessons';
import { Life } from './creature-sources/life';
import { Load } from './creature-sources/load';
import { PerksTaken } from './creature-sources/perks';
import { PersonaWords } from './creature-sources/persona';
import { Qualities } from './creature-sources/qualities';
import { Relief } from './creature-sources/relief';
import { Skills } from './creature-sources/skills';
import { Standing } from './creature-sources/standing';
import { Surfaces } from './creature-sources/surfaces';
import { Swaps } from './creature-sources/swaps';
import { Temper } from './creature-sources/temper';
import { Training } from './creature-sources/training';

// Those read again for a few of their sources alone, and for which (Projection): the rest of their facts stand.
export type Reread = ReadonlyMap<CampaignActor, ReadonlySet<Turn>>;
// A materialized planning view: what the world may ask of the creatures, written from their records, which remain the
// authority (CreatureStore). What is written is the sources' alone, and this goes down the list of them: of a band,
// then of each of it in turn, then of the band again, in the order of the list, which is the order that the facts
// stand in.
export class CreatureFacts {
  private static readonly before: readonly BandSource[] = [new Capabilities(), new Qualities(), new Company(),
    new Crafts(), new Surfaces(), new Life(), new Coin()];
  private static readonly each: readonly BodySource[] = [new Standing(), new Condition(), new Belongings(),
    new Training(), new Load(), new Calling(), new Relief(), new Casting()];
  private static readonly after: readonly BandSource[] = [new Companions(), new PersonaWords(), new Swaps(),
    new Lessons(), new Feats(), new PerksTaken(), new Skills(), new Temper()];
  static readonly sources: readonly Source[] = [...this.before, ...this.each, ...this.after];
  // Every relation or measure that the projection writes of its own (EngineWrites).
  static readonly written: readonly string[] = this.sources.flatMap(s => s.writes);
  // Every relation or measure a projection writes or reads besides the creatures (see Projection).
  static readonly reads: readonly string[] = [...new Set(this.sources.flatMap(s =>
    [...s.writes, ...s.corrects ?? [], ...s.world ?? []]))];
  private static readonly revised: ReadonlySet<string> = new Set(this.sources.flatMap(s => s.revised ?? []));
  static project(world: World, actors: CampaignActor[], store: CreatureStore, reread?: Reread): World {
    const held = globalThis as unknown as { proof?: number[] };
    if (!held.proof) { process.on('exit', () => console.error('PROOF', JSON.stringify(held.proof))); }
    const proof = held.proof ??= [0, 0, 0, 0, 0];
    const turned = reread ? [...reread] : [], [part] = turned.filter(([, t]) => !t.has('remedy'));
    const asWas = () => Was.changes(world, actors, store, { ...part ? { partly: { actor: part[0],
      moved: part[1].has('place'), environment: part[1].has('ground') } } : {},
    relieved: new Set(turned.filter(([, t]) => t.has('remedy')).map(([who]) => who)) });
    const timed = (at: number, f: () => Change[]) => {
      const t = performance.now(), made = f(); proof[at]! += performance.now() - t; return made;
    };
    const is = () => this.changes(world, actors, store, reread);
    let different: Change[], was: Change[];
    if (proof[0]! % 2) { was = timed(3, asWas); different = timed(2, is); }
    else { different = timed(2, is); was = timed(3, asWas); }
    proof[0]! += 1; proof[1]! += different.length; proof[4]! += actors.length;
    const [now, then] = [different, was].map(l => JSON.stringify(l));
    if (now !== then) {
      const at = different.findIndex((c, i) => JSON.stringify(c) !== JSON.stringify(was[i]));
      console.error(`SOURCES OTHERWISE at ${at}: ${JSON.stringify(different[at])} was ${JSON.stringify(was[at])}; ${
        different.length} of ${was.length}`);
      process.exit(7);
    }
    return different.length ? world.apply(different) : world;
  }
  // A saved world's creature facts as the creatures project them: the same, or stale (only what a source has since
  // corrected is otherwise: Source.revised); anything else is refused.
  static saved(world: World, actors: CampaignActor[], store: CreatureStore): 'same' | 'stale' {
    const different = this.changes(world, actors, store);
    if (!different.length) { return 'same'; }
    if (different.every(c => this.revised.has(c.call.name))) { return 'stale'; }
    throw new Error('Inconsistent saved creature facts');
  }
  private static changes(world: World, actors: CampaignActor[], store: CreatureStore, reread?: Reread): Change[] {
    const scope: Scope = { ...CreatureDeclared.of(world.module), world, catalog: store.catalog };
    return actors.flatMap(actor => {
      const environment = Environment.of(world, actor.id), members = actor.members.map(id => store.peek(id));
      return this.of({ actor, members, joined: JoinedLives.of(world, actor, store), scope,
        ...environment ? { ground: { environment } } : {} }, reread?.get(actor));
    }).filter(c => this.differs(world, c));
  }
  // What the sources write of a band: all of them, or those alone that are asked again for what has changed.
  private static of(band: Band, turns?: ReadonlySet<Turn>): Change[] {
    const out: Change[] = [], { scope } = band;
    for (const s of this.asked(this.before, scope, turns)) { out.push(...s.of(band)); }
    const each = scope.has.has('memberOf') ? this.asked(this.each, scope, turns) : [];
    for (const c of each.length ? band.members : []) {
      const body = new Body(c, band);
      for (const s of each) { out.push(...s.each(body)); }
    }
    for (const s of this.asked(this.after, scope, turns)) { out.push(...s.of(band)); }
    return out;
  }
  private static asked<T extends Source>(sources: readonly T[], { has, measures }: Scope,
    turns?: ReadonlySet<Turn>): T[] {
    return sources.filter(s => (!s.where || has.has(s.where) || measures.has(s.where))
      && (!turns || (!!s.again && turns.has(s.again))));
  }
  private static differs(world: World, c: Change): boolean {
    return c.kind === 'assert' ? !world.holds(World.key(c.call)) : c.kind === 'retract' ? world.holds(World.key(c.call))
      : 'value' in c && (c.value.kind === 'number' || c.value.kind === 'deem')
        && World.literal(c.value) !== world.number(c.call);
  }
}
