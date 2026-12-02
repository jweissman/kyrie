import { afterEach, describe, expect, it } from 'bun:test';
import { CheckedActions, ModuleCompiler, ModuleParser, type Module, type Rename, type World } from 'kyr-lang';
import { RuntimeCapabilities } from '../../src/campaign/runtime-capabilities';
import { NodeBundleSource } from '../../src/campaign/node-bundle-source';
import { ModuleBundle } from '../../src/campaign/module-bundle';
import { ModuleInstallations } from '../../src/campaign/module-installations';
import { JoinedCheck } from '../../src/campaign/joined-check';
import { PlaySession } from '../../src/session/play-session';
import { Digest } from '../../src/session/digest';
import { Content } from '../../src/content';
import type { Campaign } from '../../src/campaign/campaign';

// What a module's check found as it was composed, carried to its join (OR-5410): an act, rule or observation checked
// unjoined is named into its installation as a copy of it, and at the join the copy is passed where every lookup the
// original's check made, renamed, answers in the world as it did; checked whole where one does not; and the spatial
// and entity integrity checked for what joined alone. The full computation is the oracle (CheckedActions.oracle:
// every check whole, the joined world checked whole): the world joined, its declarations in their order and its
// digest are the same, and what joined unsound is refused with the very words the full check says.
// The fells with the outlaws' hold and folk joined as a crossing joins them (as test/small/joined-check).
const fixture = 'test/fixtures/fells/campaign.json';
type Captured = { module: Module; world: World };
const check = ModuleInstallations.check;
afterEach(() => { CheckedActions.oracle = false; ModuleInstallations.check = check; });
class Crossed {
  // The fells, the hold joined unchecked and the folk joined after it (checked as one, as a crossing's batch is);
  // capture: the joined whole handed over unchecked, to be checked by the spec.
  static async of(capture?: (c: Captured) => void): Promise<Campaign> {
    const fells = await PlaySession.start(fixture, 'check-evidence', NodeBundleSource.shared);
    const outlaws = await ModuleBundle.campaign('test/fixtures/fells/outlaws.campaign.json', NodeBundleSource.shared,
      Content.vocabulary(), 'check-evidence');
    const c = fells.campaign;
    await c.install(outlaws.modules.find(m => m.id === 'fellHold')!, NodeBundleSource.shared, false, false);
    if (capture) { ModuleInstallations.check = (module, world) => { capture({ module, world }); }; }
    try { await c.install(outlaws.modules.find(m => m.id === 'fellFolk')!, NodeBundleSource.shared); }
    finally { ModuleInstallations.check = check; }
    return c;
  }
  // Everything the joined world declares, in its order, and what it is.
  static declared(c: Campaign) {
    const m = c.module, ids = (xs: readonly { id: string }[] | undefined) => (xs ?? []).map(x => x.id);
    return { digest: Digest.of(c), world: c.world.key(), entities: ids(m.entities), actions: ids(m.actions),
      rules: ids(m.rules), observations: ids(m.observations), objectives: ids(m.objectives),
      initial: m.initial.map(x => JSON.stringify(x)), kinds: m.kinds,
      functions: [...m.relations, ...m.measures, ...m.queries].map(f => f.name) };
  }
  // What the joined check says of a module joined as `joined` was, and what the full check says of it.
  static said(joined: Module, module: Module, world: World): { joined: string; full: string } {
    const base = (JoinedCheck as unknown as { bases: WeakMap<Module, WeakRef<Module>> }).bases.get(joined)!.deref()!;
    const say = (f: () => void) => { try { f(); return 'passed'; } catch (e) { return (e as Error).message; } };
    JoinedCheck.joined(module, base);
    const incremental = say(() => JoinedCheck.check(module, world));
    CheckedActions.oracle = true;
    try { return { joined: incremental, full: say(() => JoinedCheck.whole(module, world)) }; }
    finally { CheckedActions.oracle = false; }
  }
  // (the language alone, below)
  static readonly kyr = `Module m "m" {
  Place yard "the yard" is room at 0, 0 outdoors.
  Company party "You" of 1 at yard.
  Entity bell: fact "A bell.".
  Relation rung(entity).
  Entity rope: fact "A rope.".
  Action ring(actor: group, site: place) "Ring the bell" { Requires at(actor, site). On success { Assert rung(bell). } }
  Rule toll when rung(bell) says "It tolls." { Retract rung(bell). }
  Observe hush at yard when rung(bell) "The {rope} hangs still.".
  Goal false.
}`;
  static readonly names: Rename = { entities: { yard: 'inst__yard', party: 'inst__party', bell: 'inst__bell',
    rope: 'inst__rope' }, functions: { rung: 'inst__rung' }, kinds: {} };
  // The module checked unjoined as it is composed, then its declarations named into the installation, each a copy.
  static copies(): Module {
    const m = ModuleParser.parse(Crossed.kyr), original: Module = { ...m, kinds: [...new Set([...m.kinds, 'place',
      'group', 'fact', 'good', 'clock'])], relations: [...m.relations, { name: 'at', types: ['entity', 'entity'],
      exclusive: false }] };
    new ModuleCompiler(RuntimeCapabilities.signatures, false).validate(original);
    const named = JSON.parse(JSON.stringify(original).replace(/"(yard|party|bell|rope|rung)"/g, '"inst__$1"')
      .replace(/\{rope\}/g, '{inst__rope}')) as Module;
    for (const list of ['actions', 'rules', 'observations'] as const) {
      (original[list] ?? []).forEach((d, i) => CheckedActions.derived(named[list]![i]!, d, Crossed.names));
    }
    return named;
  }
  static held(module: Module): string {
    try { new ModuleCompiler(RuntimeCapabilities.signatures, true).validate(module); return 'held'; }
    catch (e) { return (e as Error).message; }
  }
}
describe('what a module\'s check found, carried to its join', () => {
  it('joins the world the full check joins, its declarations in their order and its digest, checking little', async () => {
    const before = { ...CheckedActions.counts };
    const kept = Crossed.declared(await Crossed.of());
    const held = CheckedActions.counts.held - before.held, again = CheckedActions.counts.checked - before.checked;
    CheckedActions.oracle = true;
    const full = Crossed.declared(await Crossed.of());
    expect(kept).toEqual(full);
    expect(held).toBeGreaterThan(100);
    expect(again).toBe(0);
  }, 9000);
  it('checks whole a copy whose lookup answers otherwise in the world, refusing as the full check refuses', async () => {
    let at: Captured | undefined;
    await Crossed.of(c => { at = c; });
    // The checked module it was joined from, held weakly (OR-7126).
    const { module, world } = at!, base = (JoinedCheck as unknown as { bases: WeakMap<Module, WeakRef<Module>> }).bases
      .get(module)!.deref()!, had = new Set(base.entities.map(e => e.id));
    // An entity the folk brought that a rule of theirs names, made a fact: what names it refused alike.
    const added = new Set(module.entities.filter(e => !had.has(e.id)).map(e => e.id));
    const named = (module.rules ?? []).filter(r => !base.rules?.includes(r))
      .flatMap(r => JSON.stringify(r.when).match(/"[a-zA-Z0-9_]+"/g) ?? []).map(s => s.slice(1, -1))
      .find(id => added.has(id) && module.entities.find(e => e.id === id)!.type !== 'fact')!;
    expect(named).toBeDefined();
    const retyped = { ...module, entities: module.entities.map(e => e.id === named ? { ...e, type: 'fact' } : e) };
    const said = Crossed.said(module, retyped, world);
    expect(said.joined).toContain(named);
    expect(said.joined).toBe(said.full);
    // A thing it brought made a room in a place no one declared: refused as the full check refuses it.
    const lost = { ...module, entities: module.entities.map(e => e.id === named
      ? { ...e, type: 'place', space: { kind: 'room' as const, parent: 'check_evidence_nowhere' } } : e) };
    const unplaced = Crossed.said(module, lost, world);
    expect(unplaced.joined).toContain('check_evidence_nowhere');
    expect(unplaced.joined).toBe(unplaced.full);
    // And sound, it is passed on its lookups, and nothing of the installation is kept for its copies after.
    const counts = { ...CheckedActions.counts };
    JoinedCheck.check(module, world);
    expect(CheckedActions.counts.held).toBeGreaterThan(counts.held);
    expect(CheckedActions.counts.checked).toBe(counts.checked);
    const origins = (CheckedActions as unknown as { origins: WeakMap<object, unknown> }).origins;
    expect([...module.actions, ...module.rules ?? []].some(d => origins.has(d))).toBe(false);
  }, 9000);
  // In the language alone: a module checked unjoined, its act, rule and observation copied into an installation of
  // its names (inst__), are passed at the join on their originals' lookups; where one answers otherwise (a relation
  // they write takes another arity, a thing they name is gone), the copy is checked whole and refused in the very
  // words of a check that never met its original.
  it('passes a copy on its original\'s lookups, renamed, and checks whole one whose answers changed', () => {
    const before = { ...CheckedActions.counts }, copies = Crossed.copies();
    expect(Crossed.held(copies)).toBe('held');
    expect([CheckedActions.counts.held - before.held, CheckedActions.counts.checked - before.checked]).toEqual([3, 0]);
    const arity = (m: Module) => ({ ...m, relations: m.relations.map(r => r.name === 'inst__rung'
      ? { ...r, types: ['entity', 'entity'] } : r) });
    const gone = (m: Module) => ({ ...m, entities: m.entities.filter(e => e.id !== 'inst__rope') });
    for (const changed of [arity, gone]) {
      const at = { ...CheckedActions.counts }, again = Crossed.held(changed(Crossed.copies()));
      CheckedActions.oracle = true;
      const fresh = Crossed.held(changed(Crossed.copies()));
      CheckedActions.oracle = false;
      expect(CheckedActions.counts.checked).toBeGreaterThan(at.checked);
      expect([again === 'held', again]).toEqual([false, fresh]);
    }
  });
});
