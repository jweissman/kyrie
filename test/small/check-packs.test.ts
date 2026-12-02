import { afterEach, describe, expect, it, spyOn } from 'bun:test';
import { CheckedActions, ModuleCompiler, ModuleParser, type Module, type Rename } from 'kyr-lang';
import { RuntimeCapabilities } from '../../src/campaign/runtime-capabilities';
import { NodeBundleSource } from '../../src/campaign/node-bundle-source';
import { ModuleBundle } from '../../src/campaign/module-bundle';
import { PlaySession } from '../../src/session/play-session';
import { Digest } from '../../src/session/digest';
import { Content } from '../../src/content';

// The checks one pass kept, asked again as a whole (OR-5411): where every lookup any of them made answers as it did,
// renamed for the copies named into an installation, each is passed without its own notes asked; where one answers
// otherwise, each is asked on its own notes as before, and only those whose own answers changed are checked whole,
// refused in the words of a check that never met them (the full computation, CheckedActions.oracle).
const kyr = `Module m "m" {
  Place yard "the yard" is room at 0, 0 outdoors.
  Company party "You" of 1 at yard.
  Entity bell: fact "A bell.".
  Relation rung(entity).
  Entity rope: fact "A rope.".
  Action ring(actor: group, site: place) "Ring the bell" { Requires at(actor, site). On success { Assert rung(bell). } }
${Array.from({ length: 20 }, (_, i) => `  Rule toll${i} when rung(bell) says "It tolls." { Retract rung(bell). }`)
    .join('\n')}
  Observe hush at yard when rung(bell) "The {rope} hangs still.".
  Goal false.
}`;
const names: Rename = { entities: { yard: 'inst__yard', party: 'inst__party', bell: 'inst__bell',
  rope: 'inst__rope' }, functions: { rung: 'inst__rung' }, kinds: {} };
// The module checked unjoined as it is composed (one pass, one pack), its declarations named into an installation.
function copies(): Module {
  const m = ModuleParser.parse(kyr), original: Module = { ...m, kinds: [...new Set([...m.kinds, 'place', 'group',
    'fact', 'good', 'clock'])], relations: [...m.relations, { name: 'at', types: ['entity', 'entity'],
    exclusive: false }] };
  new ModuleCompiler(RuntimeCapabilities.signatures, false).validate(original);
  const named = JSON.parse(JSON.stringify(original).replace(/"(yard|party|bell|rope|rung)"/g, '"inst__$1"')
    .replace(/\{rope\}/g, '{inst__rope}')) as Module;
  for (const list of ['actions', 'rules', 'observations'] as const) {
    (original[list] ?? []).forEach((d, i) => CheckedActions.derived(named[list]![i]!, d, names));
  }
  return named;
}
function held(module: Module): string {
  try { new ModuleCompiler(RuntimeCapabilities.signatures, true).validate(module); return 'held'; }
  catch (e) { return (e as Error).message; }
}
const gone = (m: Module) => ({ ...m, entities: m.entities.filter(e => e.id !== 'inst__rope') });
afterEach(() => { CheckedActions.oracle = false; });
describe('the checks a pass kept, asked again as a whole', () => {
  // The measure: a crossing-sized pass asks each lookup of the whole once, not each declaration's own again. Here, the
  // copies' notes asked once for the pack against each copy's own: fewer asked, the same held.
  it('ask fewer lookups than each on its own notes, holding the same', () => {
    const asked = (packing: boolean) => {
      CheckedActions.packing = packing;
      try {
        const module = copies(), before = { ...CheckedActions.counts };
        return { said: held(module), held: CheckedActions.counts.held - before.held,
          answered: CheckedActions.counts.answered - before.answered };
      } finally { CheckedActions.packing = true; }
    };
    const whole = asked(true), alone = asked(false);
    expect([whole.said, whole.held]).toEqual([alone.said, alone.held]);
    expect(whole.answered).toBeLessThan(alone.answered);
  });
  it('pass every copy at once where every lookup of the pass answers as it did', () => {
    const packed = spyOn(CheckedActions as unknown as { packed: () => boolean }, 'packed');
    try {
      const before = { ...CheckedActions.counts };
      expect(held(copies())).toBe('held');
      const counted = CheckedActions.counts;
      expect([counted.held - before.held, counted.checked - before.checked]).toEqual([22, 0]);
      // Asked as a whole once its copies' own notes came to as many, and held for each copy after from that answer.
      expect(packed.mock.results.filter(r => r.value === true).length).toBeGreaterThan(15);
    } finally { packed.mockRestore(); }
  });
  it('ask each on its own notes where one lookup answers otherwise, checking whole only the copy it changed', () => {
    const before = { ...CheckedActions.counts }, said = held(gone(copies()));
    // The rope gone: the whole answers otherwise, so the rules are held on their own notes, and the observation that
    // names it checked whole and refused (the check ends there, before the act).
    expect([CheckedActions.counts.held - before.held, CheckedActions.counts.checked - before.checked]).toEqual([20, 1]);
    CheckedActions.oracle = true;
    expect(said).toBe(held(gone(copies())));
    expect(said).toContain('inst__rope');
  });
  it('pass a declaration kept unjoined at once again where nothing it looked up changed, as a whole', () => {
    const m = ModuleParser.parse(kyr), module: Module = { ...m, kinds: [...new Set([...m.kinds, 'place', 'group',
      'fact', 'good', 'clock'])], relations: [...m.relations, { name: 'at', types: ['entity', 'entity'],
      exclusive: false }] };
    const compiler = new ModuleCompiler(RuntimeCapabilities.signatures, false);
    compiler.validate(module);
    const packed = spyOn(CheckedActions as unknown as { packed: () => boolean }, 'packed');
    try {
      compiler.validate(module);
      expect(packed.mock.results.filter(r => r.value === true).length).toBeGreaterThan(15);
      // A thing it names gone: refused as a check that never met it refuses.
      const lost = { ...module, entities: module.entities.filter(e => e.id !== 'rope') };
      const again = (() => { try { compiler.validate(lost); return 'held'; } catch (e) { return (e as Error).message; } })();
      CheckedActions.oracle = true;
      const fresh = (() => { try { new ModuleCompiler(RuntimeCapabilities.signatures, false).validate(lost); return 'held'; }
        catch (e) { return (e as Error).message; } })();
      expect(again).toBe(fresh);
      expect(again).toContain('rope');
    } finally { packed.mockRestore(); }
  });
  // A crossing (the fells with the outlaws' hold and folk joined, as test/small/check-evidence joins them): the same
  // world and digest with kept checks asked as a whole and each on its own, and never more than twice the lookups each
  // on its own asks (the bound of asking a pack whole only once its members' own would come to as many). Both counted
  // in this case, one after the other from what the process already holds; how many fewer depends on what earlier
  // passes kept (alone in a process, 5,190 -> 3,918; in a shard after other specs' passes, 5,546: CI's 46877534887), so
  // only the bound is held here, and the gain where a pass is asked again whole (above; kite's join 114,835 ->
  // 20,157, crossing-profile).
  it('join a crossing to the same world, asking at most twice the lookups each on its own would', async () => {
    const crossed = async (packing: boolean) => {
      CheckedActions.packing = packing;
      try {
        const before = CheckedActions.counts.answered;
        const fells = await PlaySession.start('test/fixtures/fells/campaign.json', 'check-packs', NodeBundleSource.shared);
        const outlaws = await ModuleBundle.campaign('test/fixtures/fells/outlaws.campaign.json',
          NodeBundleSource.shared, Content.vocabulary(), 'check-packs');
        const c = fells.campaign;
        for (const id of ['fellHold', 'fellFolk']) {
          await c.install(outlaws.modules.find(m => m.id === id)!, NodeBundleSource.shared, false, id === 'fellFolk');
        }
        return { digest: Digest.of(c), world: c.world.key(), answered: CheckedActions.counts.answered - before };
      } finally { CheckedActions.packing = true; }
    };
    // Each made after one before it, so that both find what is compiled kept alike.
    await crossed(true);
    const alone = await crossed(false), whole = await crossed(true);
    expect([whole.digest, whole.world]).toEqual([alone.digest, alone.world]);
    console.log(`answered: each on its own ${alone.answered}, as a whole ${whole.answered}`);
    expect(alone.answered).toBeGreaterThan(0);
    expect(whole.answered).toBeLessThanOrEqual(2 * alone.answered);
  }, 20000);
});
