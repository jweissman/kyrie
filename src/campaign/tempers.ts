import { ModuleLine, ModuleWriter, World, type Change, type Module } from 'kyr-lang';
import { BandSounds } from './band-sounds';

// A band as its temper is told: the kind its members are all of (none where they are of several), as the catalog names
// its temperament; and how it is spoken of, as one, as many or as someone (the Temper source);
// and what kind of thing it is heard as (BandSounds).
export interface Tempered { group: string; kind?: string; number: 'one' | 'many' | 'person';
  type?: string | undefined; folk?: boolean; moves?: string | undefined }
// How a band meets the company, and in what words, as its creatures' projection says it (CreatureFacts).
export class Tempers {
  // A group of one species takes its species' temperament, unless the place has given it one; and a group the place
  // has given no words of its own (and whose meeting with the company it has not scripted in states) speaks in the
  // shared words of its temperament. words: those (Tempers.words).
  static of(world: World, { group, kind: bred, number, type, folk = false, moves }: Tempered,
    words: ReadonlyMap<string, string>): Change[] {
    const kind = bred && `temper_${bred}`, given = world.one('temperament', group);
    // One the place has made peaceable keeps the peace, whatever its kind would do; a tame kind is peaceable anyway.
    const peaceable = world.holds(World.key(ModuleWriter.call('peaceable', group))) && kind !== 'temper_tame';
    const own = kind && words.has(kind) && !peaceable, temper = given ?? (own ? kind : undefined);
    if (!temper) { return []; }
    const scripted = world.related('state', group).length > 0;
    const said = scripted ? [] : (['warning', 'onslaught', 'flinch', 'withdraw', 'sign'] as const).flatMap(name => {
      // The shared words live in whichever installation joined the inhabitants rules first.
      const plain = `${temper.replace(/^temper_/, 'temper_words_')}_${name}`;
      const [one, many, person] = ['', '_many', '_person'].map(as => words.get(`${plain}${as}`));
      return this.spoken(world, { name, group }, { is: { one, many, person }[number] ?? one, of: [one, many, person] });
    });
    return [...given ? [] : [{ kind: 'assert' as const, call: ModuleWriter.call('temperament', group, temper) }], ...said,
      ...BandSounds.told(world, { group, temper, type, folk, moves })];
  }
  // The shared words a band has (is) where the place gives it none of its own. of: the same for one, many and someone;
  // a band that had another of them takes what fits it now: one that others had since joined went on in the words of
  // one ("The banshees comes at you without a sound.").
  private static spoken(world: World, { name, group }: { name: string; group: string },
    { is, of }: { is: string | undefined; of: readonly (string | undefined)[] }): Change[] {
    const has = world.related(name, group).map(r => r.args[1]!);
    if (!is || has.some(id => id === is || !of.includes(id))) { return []; }
    return [...has.map(id => ({ kind: 'retract' as const, call: ModuleWriter.call(name, group, id) })),
      { kind: 'assert' as const, call: ModuleWriter.call(name, group, is) }];
  }
  // The temperaments a module declares, and the shared words of each, by their unprefixed ids. afresh: none taken from
  // the module it was joined from (CreatureDeclared.afresh).
  private static readonly worded = new WeakMap<Module, Map<string, string>>();
  static words(module: Module, afresh = false): Map<string, string> {
    let words = this.worded.get(module);
    if (!words) {
      const near = afresh ? undefined : ModuleLine.nearest(module, m => this.worded.get(m));
      const added = near && ModuleLine.added(near.from.entities, module.entities);
      words = added ? new Map(near.was) : new Map();
      for (const e of added ?? module.entities) {
        const plain = e.id.replace(/^.*__/, '');
        if (e.type === 'temperament' && e.id === plain) { words.set(e.id, e.id); }
        if (plain.startsWith('temper_words_') && !words.has(plain)) { words.set(plain, e.id); }
      }
      this.worded.set(module, words);
    }
    return words;
  }
}
