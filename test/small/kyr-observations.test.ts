import { describe, expect, it } from 'bun:test';
import { KyrInterpreter, KyrObservations, ModuleWriter, type Change } from 'kyr-lang';
import { Tiny } from '../support/tiny';
import { Nearby } from '../../src/campaign/nearby';

// The court rules on observations (the language lane's brief, lang5-1201 item 2): the reference interpreter reads a
// module's Observations itself (KyrObservations; KyrInterpreter.perceived and learn): a line by its sense, by day and
// in the dark; against a difficulty, missed, told or sure by the company's keenness; noticed by a capability; at,
// within and beside its place (from one end); at a variable place, once for each entity; and what it teaches,
// learned. On a tiny world the host's reading (the same reader, given the setting's near: Nearby) is the
// same, line for line; test/observations-court holds the two alike over every place of the reference country.
const watch = `Module watch "A watch kept" {
  Kind fact. Kind difficulty. Kind capability.
  Relation knows(group, fact). Relation capable(group, capability).
  Measure toBeat(difficulty). Measure keenness(group).
  Entity dc_fair: difficulty "fair". Entity lore: capability "lore". Entity tracks_known: fact "Boars use the ride.".
  Place yard "the yard" is room. Place shed "the shed" is room.
  Company party "You" of 1 at yard.
  Initially Set toBeat(dc_fair) to 12.
  Observe grass at yard when true "Grass between the stones.".
  Observe reek at yard by smell when true "A reek of wet ash.".
  Observe tracks at yard against dc_fair when true "Cloven feet have churned the mud." teaches tracks_known.
  Observe runes at yard noticed by lore when true "Old letters cut in the lintel.".
  Observe shed_dark at shed when true "Dark under the eaves.".
  Goal false.
}`;
const begun = () => {
  const checked = KyrInterpreter.check(watch);
  if ('error' in checked) { throw new Error(checked.error); }
  return KyrInterpreter.start(checked.module);
};
const ids = (i: KyrInterpreter, dark = false) => i.perceived('party', dark).seen.map(o => `${o.id}${o.sure ? '!' : ''}`);
const keen = (i: KyrInterpreter, by: number, ...changes: Change[]) => KyrInterpreter.start(i.module, i.world.apply([
  { kind: 'set', call: ModuleWriter.call('keenness', 'party'), value: { kind: 'number', value: by } }, ...changes]).snapshot);
describe('the reference interpreter reading observations', () => {
  it('reads a line by its sense, its difficulty and its capability, and learns what it teaches', () => {
    const i = begun();
    // A dull watch misses the tracks; in the dark only the reek reaches it.
    expect(ids(i)).toEqual(['grass', 'reek']);
    expect(ids(i, true)).toEqual(['reek']);
    // A keen one notices them, sure of them past five over (the line's own swing by its identity), and learns.
    const swing = KyrObservations.swing('tracks');
    expect(ids(keen(i, 12 + swing))).toEqual(['grass', 'reek', 'tracks']);
    expect(ids(keen(i, 17 + swing))).toEqual(['grass', 'reek', 'tracks!']);
    expect(ids(keen(i, 11 + swing))).toEqual(['grass', 'reek']);
    const sharp = keen(i, 30, { kind: 'assert', call: ModuleWriter.call('capable', 'party', 'lore') });
    expect(ids(sharp)).toEqual(['grass', 'reek', 'tracks!', 'runes']);
    expect(sharp.perceived('party').taught).toEqual(['tracks_known']);
    expect(sharp.learn('party').perceived('party').taught).toEqual([]);
    expect(sharp.learn('party').world.test(ModuleWriter.call('knows', 'party', 'tracks_known'))).toBe(true);
  });
  // And its aims (lang5-1201 item 4: KyrObjectives), each while its condition holds, in the module's order.
  it('holds the aims whose condition holds', () => {
    const checked = KyrInterpreter.check(`Module aims "Aims" {
  Kind fact. Relation knows(group, fact). Entity rumour: fact "a rumour".
  Place yard "the yard" is room. Place shed "the shed" is room. Company party "You" of 1 at yard.
  Objective look when not knows(party, rumour) toward shed "Look in the shed.".
  Objective tell when knows(party, rumour) "Tell someone.".
  Action learn(actor: group) "Learn" { Requires not knows(actor, rumour). On success { Assert knows(actor, rumour). } }
  Goal false.
}`);
    if ('error' in checked) { throw new Error(checked.error); }
    const i = KyrInterpreter.start(checked.module);
    expect(i.aims()).toEqual([{ id: 'look', toward: ['shed'] }]);
    expect(i.take('learn(party)').next.aims()).toEqual([{ id: 'tell', toward: [] }]);
  });
  it('is the host\'s reading, within an area, beside a way from one end, at each of a variable place, and near a thing',
    async () => {
    const t = await Tiny.start(`
      Place keep "the keep" is site at 0, 0 outdoors.
      Place hall "the hall" is room within keep at 0, 0 indoors.
      Place yard "the yard" is room within keep at 1, 0 outdoors.
      Passage arch "the arch" is path between hall and yard.
      Company party "You" of 1 at hall.
      Relation candled(place).
      Initially Assert candled(hall). Initially Assert candled(yard).
      Observe keep_bells within keep as sound when true "Bells somewhere in the keep.".
      Observe arch_draught beside arch from hall as felt when true "A draught through the arch.".
      Observe candles at ?r when candled(?r) "Candles burn in {?r}.".
      Person keeper "Oda" at yard { Role "the keeper". Ancestry human. Peaceable. Pronouns she. }
      Observe humming near keeper as sound when true "Someone hums a lamp-trimming song.".
      Goal false.`, { party: [{ name: 'Ama', raceId: 'human', classId: 'warrior' }], horizon: [] });
    // Near someone by the relation the host declares (Nearby), and by a setting that says only the keeper is near:
    // given none, the reference leaves the near line unread.
    const keeper = { near: (_w: unknown, _a: string, thing: string) => thing === 't__keeper' };
    const read = (dark: boolean, w = t.world) => [KyrObservations.read(w, 'party', dark, Nearby),
      KyrObservations.read(w, 'party', dark)].map(r => r.map(o => `${o.id}: ${o.text}`));
    const [host, court] = read(false);
    expect(host).toEqual(court);
    expect(court).toEqual(['t__keep_bells: Bells somewhere in the keep.', 't__arch_draught: A draught through the arch.',
      't__candles@t__hall: Candles burn in the hall.']);
    const [hostDark, courtDark] = read(true);
    expect(courtDark).toEqual(hostDark);
    const yard = t.world.apply([{ kind: 'retract', call: ModuleWriter.call('at', 'party', 't__hall') },
      { kind: 'assert', call: ModuleWriter.call('at', 'party', 't__yard') }]);
    const [there, unread] = read(false, yard);
    expect(there).toContain('t__humming: Someone hums a lamp-trimming song.');
    expect(unread).not.toContain('t__humming: Someone hums a lamp-trimming song.');
    expect(KyrObservations.read(yard, 'party', false, keeper).map(o => `${o.id}: ${o.text}`)).toEqual(there!);
  }, 30000);
});
