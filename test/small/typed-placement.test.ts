import { describe, expect, it } from 'bun:test';
import { ModuleParser, ModuleSource } from 'kyr-lang';
import { NodeBundleSource } from '../../src/campaign/node-bundle-source';
import { OverlayBundleSource } from '../../src/campaign/overlay-bundle-source';
import { Content } from '../../src/content';
import { Composition, type DrawnCountry } from '../../src/world/compose/composition';
import { Geography } from '../../src/world/compose/geography';
import type { KitManifest } from '../../src/world/compose/kit';
import { CountryPlaces } from '../../src/world/country-places';

// Kits placed against a country as its writers declare it (OR-11296), its rooms and ways as values and none of it
// read, are placed as against its module read back: the same places, refusals and reasons, commitments in their order
// and hours. A country of two towns and a moor between them, who comes into it filed apart with a room of their own
// said as Kyr (as the oubliette's are), and three kits: one placed, one no place can hold, and one that asks for a
// place already taken. The same of ten drawn countries is test/placed-two-ways'.
const by = { generator: 'typed-placement', construct: 'a country' }, vocabulary = Content.vocabulary();
const place = (id: string, kind: string, parent?: string) =>
  ModuleSource.place(by, { id, name: id, kind, ...parent ? { parent } : {} });
const road = (id: string, sides: [string, string], more: { ticks?: number; oneWay?: boolean } = {}) =>
  ModuleSource.passage({ id, name: id, sides, oneWay: false, kind: 'road', ...more }, `  Passage ${id} "${id}" is road `
    + `between ${sides[0]} and ${sides[1]}${more.oneWay ? ' one way' : ''}${more.ticks
      ? ` taking ${more.ticks / 6} hours` : ''}.`, by);
const lines = () => ModuleSource.written(() => [place('region', 'region'),
  ...['s1', 's2'].flatMap(t => [place(t, 'settlement', 'region'), place(`${t}_green`, 'room', t),
    place(`${t}_inn`, 'building', t), place(`${t}_taproom`, 'room', `${t}_inn`),
    ModuleSource.door(by, { id: `${t}_door`, name: 'the door', kind: 'door', sides: [`${t}_green`, `${t}_taproom`] })]),
  place('moor', 'wilderness', 'region'),
  ModuleSource.field({ field: 'place', value: { id: 'moor_rim', name: 'the rim', type: 'place',
    space: { kind: 'room', parent: 'moor' }, alias: { name: 'a dark rim', until: 'rim_named' } } },
  '  Place moor_rim "the rim" is room within moor seen as "a dark rim" until rim_named.', by),
  place('moor_mire', 'room', 'moor'), ModuleSource.entity(by, 'rim_named', 'fact', 'The rim has a name'),
  road('down', ['s1_green', 'moor_rim'], { ticks: 12 }), road('over', ['moor_rim', 's2_green'], { ticks: 6 }),
  road('sink', ['moor_rim', 'moor_mire'], { oneWay: true }),
  ModuleSource.entity(by, 's1_q_edge', 'quarter', 'the edge'),
  ModuleSource.asserted(by, 'heartOf', 's1_q_edge', 's1_taproom'), '  Goal false.']);
const comers = () => {
  const said = ['  Company party "You" of 1 at s1_green.', '  Goal false.'];
  return ['  Place s1_pit "the pit" is room within s1.',
    ...ModuleSource.written(() => ModuleSource.filled(said, {}, said, by))];
};
const file = (name: string, written: string[]) => {
  const head = `Module ${name} "A moor" {`;
  const { text, source } = ModuleSource.parted(`${name}.kyr`, written, head.length + 1);
  return { text: [head, ...text, '}'].join('\n'), source };
};
const parsed = (name: string, written: string[]) => {
  const { text, source } = file(name, written);
  return Geography.of(ModuleParser.parseWithin(vocabulary.fork(), text, source.declared));
};
const kit = (id: string, slots: KitManifest['slots']): string => JSON.stringify({ version: 1, id, name: id, about: id,
  slots, provides: [`holds(@band, ?${Object.keys(slots)[0]})`], claims: [Object.keys(slots)[0]], modules: [] });
const near = 'square(?town, ?green) and hours(?green, ?post) <= 2';
const kits: Record<string, string> = {
  hold: kit('hold', { post: { is: 'waypoint(?post)', requires: ['free(?post)', near] } }),
  far: kit('far', { post: { is: 'waypoint(?post)', requires: ['square(?town, ?green) and hours(?green, ?post) >= 40'] } }),
  late: kit('late', { post: { is: 'waypoint(?post)', requires: ['free(?post)', near] } }) };
const exported = ['party', 'region', 's1', 's2', 's1_green', 's2_green', 'moor', 'moor_rim', 'rim_named'];
const exports = Object.fromEntries(exported.map(id => [id, id])), commitments = [['terrain', 'region', 'marsh']];
async function placed(files: Record<string, string>, country?: DrawnCountry) {
  const source = new OverlayBundleSource(NodeBundleSource.shared, { ...files,
    ...Object.fromEntries(Object.entries(kits).map(([id, text]) => [`w/${id}.json`, text])) });
  const { ledger, trace, ...rest } = await Composition.expand([{ id: 'region', bundle: source.resolve('w/module.json') },
    ...Object.keys(kits).map(id => ({ id: `the_${id}`, kit: source.resolve(`w/${id}.json`), optional: true }))],
  { seed: 'moor', source, vocabulary, ...country ? { country } : {} });
  return { ...rest, commitments: ledger.commitments, ways: ledger.ways, trace: trace.entries };
}
describe('kits placed against a country as its writers declare it', () => {
  it('are told the rooms, ways and company its module read back would tell, as values and as Kyr', () => {
    const files = [lines(), comers()], { hearts, ...plan } = CountryPlaces.of(files, vocabulary);
    const [own, who] = [parsed('region', files[0]!), parsed('company', files[1]!)];
    expect(plan).toEqual({ places: [...own.places, ...who.places], ways: own.ways, company: who.company! });
    expect([plan.places.length, plan.ways.length, plan.company]).toEqual([13, 9, 'party']);
    expect(plan.places.find(p => p.id === 'moor_rim')).toEqual({ id: 'moor_rim', kind: 'room', parent: 'moor',
      namedBy: 'rim_named' });
    expect(hearts).toEqual({ s1_edge: 's1_taproom' });
    expect(CountryPlaces.of(files.map(f => ModuleSource.text(f)), vocabulary)).toEqual({ ...plan, hearts });
  });
  it('are placed and refused as against its module read back, for the same reasons, and none of it is read', async () => {
    const parts = { region: lines(), company: comers() }, source = Object.keys(parts).map(p => `${p}.kyr`);
    const read = await placed({ ...Object.fromEntries(Object.entries(parts).flatMap(([name, written]) => {
      const { text, source: values } = file(name, written);
      return [[`w/${name}.kyr`, text], [`w/${name}.kyr.ir.json`, JSON.stringify(values)]];
    })), 'w/module.json': JSON.stringify({ version: 1, source, rules: [], exports,
      ir: Object.fromEntries(source.map(f => [f, `${f}.ir.json`])), assembly: { commitments } }) });
    // (No file of the country is in the source this one is given: one asked for would throw.)
    const typed = await placed({}, { install: 'region', ...CountryPlaces.of(Object.values(parts), vocabulary), exports, commitments,
      comes: [] });
    expect(typed).toEqual(read);
    expect(typed.placements.map(p => [p.id, p.bindings])).toEqual([['the_hold', { post: 'region__moor_rim' }]]);
    expect(typed.refused).toEqual([
      { id: 'the_far', reason: 'far#the_far: nothing can be post: every candidate fails a requirement' },
      { id: 'the_late', reason: 'late#the_late: nothing can be post: every candidate fails a requirement' }]);
  });
});
