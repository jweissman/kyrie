import { ModuleParser } from './module-parser';
import type { Call, Entity } from './module';
import { ModuleWriter } from './module-writer';
import { World } from './world';
import { EntityIndex } from './entity-index';
import { Reads } from './reads'; import { WorldReads } from './world-reads';
import { KeptReading, type Kept } from './kept-reading';
import { KyrText } from './kyr-text';
import { AskedEntities, type Asked } from './asked-entities';
import { SecondPerson } from './second-person';
import { AimWords } from './aim-words';
import { ModuleLine } from './module-line';

// How a measure in a text asks to be said: in words ("one", not "1"), as a time of day, and with the one of two forms
// of a phrase that agrees with it.
export interface Said { words: boolean; time: boolean; forms?: [string, string] }

// Authored text may reference numeric measures, `{quantity(party, gold)}`, and entities by id, `{guest}`. An entity
// reference renders the entity's current name, so portable text can name whatever its roles were bound to. A rule's
// text may name what its condition bound, `{?beast}`, so one shared rule can speak of each creature it is about.
// Deliberately not a narration language: no conditionals or code.
export class ObservationText {
  private static readonly pattern = /\{([^{}]+)\}/g;
  // A measure said in words where the author asks it ("{lost(garth) in words}": "one", not "1"); a reading stays a
  // figure ("The dial reads {dial(clock)}."). One kept of the watch is said as the time it was ("{loosedAt(lanterns)
  // as time}": "9:30 p.m."), and a phrase agrees with its count ("{left(hollows) in words|hollow is|hollows are}":
  // "two hollows are"); authored text could do neither (the Grand Tour's 09 and 11, GTR-X22: "Half past ten" for a
  // loosing at half past nine, and a count that read "three of the four" by hand).
  private static readonly worded = /\s+in words\s*$/;
  private static readonly timed = /\s+as time\s*$/;
  // A reference's call, how it is said, and the words after the call that say so, as written.
  static parts(reference: string): { call: string; said: Said; suffix: string } {
    const [head = '', ...forms] = reference.split('|').map(f => f.trim());
    const words = this.worded.test(head), time = this.timed.test(head);
    const call = head.replace(this.worded, '').replace(this.timed, '');
    return { call, said: { words, time, ...forms.length === 2 ? { forms: forms as [string, string] } : {} },
      suffix: `${head.slice(call.length)}${forms.map(f => `|${f}`).join('')}` };
  }
  // A name, as written or as bound: a bound id is any word (a composed kind keeps its variations after a slash,
  // dagger/small), so a name is read as one word, never as Kyr.
  private static bare(reference: string): boolean { return /^\??[A-Za-z][^\s(),{}|]*$/.test(reference.trim()); }
  // A reference's call, its arguments read as the values they are, never as Kyr: a grounded rule's text has its
  // parameters bound (ActionSchemas.text), and an id bound there need not be one Kyr could write ("{dealerPays(form)}"
  // of a sized dagger was "dealerPays(dagger/small)", which threw on every press of its Sell row: OR-7365). Anything
  // else a reference holds is read by the grammar, which says what is wrong with it.
  static call(text: string): Call {
    const read = /^\s*([A-Za-z][A-Za-z0-9_-]*)\s*\(([^(){}]*)\)\s*$/.exec(text);
    const args = read?.[2]?.trim() ? read[2].split(',').map(a => a.trim()) : [];
    if (read && args.every(a => /^\??[A-Za-z0-9][^\s]*$/.test(a))) { return ModuleWriter.call(read[1]!, ...args); }
    return ModuleParser.predicate(text) as Call;
  }
  // Someone's pronoun, by their own (Pronouns she): "{their merchant}" is "her" of a herb-wife, "his" of a smith, and
  // "their" of one with none, so that a line and the row beside it cannot disagree (OR-253: Gek was "her" in one line
  // and "They turn it in the light" in the next). A verb after one does not agree, so it is a possessive or an object
  // ("round {their merchant} neck"), or a subject whose verb does not change ("{They merchant} said").
  // Or what someone is, by their own Role: "{calling kin}" is "a carter" of Ezra Hobb, a carter.
  private static readonly pronounRef =
    /^(they|them|their|They|Them|Their|calling|Calling) (\??[A-Za-z][A-Za-z0-9_-]*)$/;
  private static readonly forms: Record<string, Record<'they' | 'them' | 'their', string>> = {
    pron_he: { they: 'he', them: 'him', their: 'his' }, pron_she: { they: 'she', them: 'her', their: 'her' },
    pron_it: { they: 'it', them: 'it', their: 'its' } };
  static pronoun(world: World, id: string, word: string): string {
    return this.pronounWord(world.relates('pronouns') ? world.one('pronouns', id) : undefined, word);
  }
  // A pronoun word (they, them, their, capitalised or not) for someone's pronouns (pron_she), or as it is for none.
  static pronounWord(pronouns: string | undefined, word: string): string {
    const form = word.toLowerCase() as 'they' | 'them' | 'their', said = this.forms[pronouns ?? '']?.[form] ?? form;
    return this.capital(word, said);
  }
  // Said as its word was written, capitalised or not.
  static capital(word: string, said: string): string {
    return word[0] === word[0]!.toUpperCase() ? said[0]!.toUpperCase() + said.slice(1) : said;
  }
  // What a person's whole name says they are, after their name ("Ezra Hobb, a carter": "a carter"); nothing where it
  // says no more than the name.
  static calling(name: string): string | undefined {
    const at = name.indexOf(', ');
    return at < 0 ? undefined : name.slice(at + 2);
  }
  // What someone is as the world stands: what their Role says now, or else what they are called (by what they are known
  // as, which is one name whole: PersonParser.PersonKnown).
  private static called(world: World, id: string, binding: Record<string, string>): string {
    const entity = this.entity(world, id);
    const said = entity?.type === 'group'
      ? this.calling(entity.roles?.find(r => world.test(r.when))?.name ?? entity.name) : undefined;
    return said ? this.named(world, said, binding) : this.label(world, id, binding);
  }
  // "{their merchant}": the word and whose it is, or nothing.
  static pronounOf(reference: string): { word: string; id: string } | undefined {
    const p = this.pronounRef.exec(reference.trim());
    return p ? { word: p[1]!, id: p[2]! } : undefined;
  }
  private static pronouns(text: string, world: World, binding: Record<string, string>): string {
    return text.replace(this.pattern, (whole, reference: string) => {
      const p = this.pronounRef.exec(reference.trim());
      if (!p) { return whole; }
      const word = p[1]!, id = binding[p[2]!] ?? p[2]!;
      return /^calling$/i.test(word) ? this.capital(word, this.called(world, id, binding))
        : this.pronoun(world, id, word);
    });
  }
  static variables(text: string): string[] {
    return [...text.matchAll(this.pattern)].map(m => m[1]!.trim()).filter(r => /^\?[A-Za-z][A-Za-z0-9_-]*$/.test(r));
  }
  static references(text: string): Call[] {
    return [...text.matchAll(this.pattern)].filter(m => !this.bare(m[1]!) && !this.pronounRef.test(m[1]!.trim()))
      .map(match => {
      const { call, said } = this.parts(match[1]!);
      if (match[1]!.includes('|') && !said.forms) { throw new Error(`{${match[1]!.trim()}}: a count agrees by two forms`); }
      const value = this.call(call);
      if (value.kind !== 'call') { throw new Error('Observation interpolation requires a measure reference'); }
      return value;
    });
  }
  static names(text: string): string[] {
    return [...text.matchAll(this.pattern)].map(m => this.pronounRef.exec(m[1]!.trim())?.[2] ?? m[1]!)
      .filter(r => this.bare(r)).map(r => r.trim()).filter(n => !n.startsWith('?'));
  }
  static map(text: string, transform: (call: Call, said: Said, suffix: string) => string,
    name?: (id: string) => string): string {
    return text.replace(this.pattern, (_, reference: string) => {
      if (this.bare(reference)) { return name ? name(reference.trim()) : `{${reference.trim()}}`; }
      const p = this.pronounRef.exec(reference.trim());
      if (p) {
        const inner = name ? name(p[2]!) : `{${p[2]}}`;
        return /^\{.*\}$/.test(inner) ? `{${p[1]} ${inner.slice(1, -1)}}` : p[1]!;
      }
      const { call, said, suffix } = this.parts(reference);
      return transform(this.call(call), said, suffix);
    });
  }
  static scope(text: string, transform: (call: Call) => Call, id?: (value: string) => string): string {
    return this.map(text, (call, _said, suffix) => `{${World.format(transform(call))}${suffix}}`,
      value => `{${id ? id(value) : value}}`);
  }
  static passage(text: string, world: World, binding: Record<string, string>) {
    const ref = text.startsWith('{') && text.endsWith('}') ? text.slice(1, -1).trim() : '';
    return this.bare(ref) ? this.entity(world, binding[ref] ?? ref)?.lines : undefined;
  }
  static entity(world: World, id: string): Entity | undefined {
    return EntityIndex.of(world.module.entities).byId.get(id);
  }
  // An entity's name, which may itself name others, or what the rule speaking of it bound ("{?g} stands its ground").
  // Someone's is short of who they are, whether that is always so or only for now (Role "a boy of ten with a hare in a
  // snare" when …: "The boy, a boy of ten with a hare in a snare goes off", OR-12951); a name they are known as is one
  // name, its commas joined (PersonParser.PersonKnown).
  static label(world: World, id: string, binding: Record<string, string> = {}): string {
    const entity = this.entity(world, id);
    if (!entity) { return this.aim(world, id, binding) ?? id; }
    const known = this.knownAs(world, entity);
    const name = entity.type === 'group' ? (known ?? entity.name).split(', ')[0]! : known ?? this.known(world, entity);
    return this.named(world, name, binding);
  }
  // An aim, which is no entity, by what it bids, in the words that finish "You mean to…" (OR-13477).
  private static aim(world: World, id: string, binding: Record<string, string>): string | undefined {
    const text = world.module.objectives?.find(o => o.id === id)?.text;
    return text && this.named(world, AimWords.meant(text), binding);
  }
  // A name's own references read: whom it names, their pronouns and what they are.
  private static named(world: World, name: string, binding: Record<string, string> = {}): string {
    return name.includes('{') ? this.map(this.pronouns(name, world, binding), call => World.format(call),
      ref => this.label(world, binding[ref] ?? ref, binding)) : name;
  }
  // What someone is known as while that holds ("an old man by the stove" until he has said he is Tibb), whole, comma
  // and all. Every label and placeholder goes by it, so a masked name does not leak into "Talk to …" or a {who} (the
  // Book of Faces' BOF-01, BOF-02).
  static knownAs(world: World, entity: Entity): string | undefined {
    return entity.roles?.find(r => !r.name.startsWith(entity.name) && world.test(r.when))?.name;
  }
  // A place's name if the company knows the fact that names it, else what it looks like to a stranger. A world with
  // no company (an author's check) knows every name.
  static known(world: World, entity: Entity): string {
    if (!entity.alias) { return entity.name; }
    const company = world.related('company')[0]?.args[0];
    return !company || world.test(ModuleWriter.call('knows', company, entity.alias.until)) ? entity.name
      : entity.alias.name;
  }
  // The entities as the company would name them: aliases until known, and names with references rendered. What a
  // world presents turns only on its entities, the company and what it knows (see `known`), so a world presents what
  // an earlier one of its line did while neither of those has been written (not worked out again for every world).
  // Who someone is now turns too on what their roles read (a goose let out is no longer in her crate).
  // And held to what of those names it picked (see KeptReading): a word with someone writes what the company knows,
  // and the names it knows things by turn only on the few facts an alias waits on, so what reads the names of things
  // (the chart, the journeys: KeptParts) need not be read again for every fact learnt (OR-91).
  private static readonly presentations = new WeakMap<readonly Entity[],
    { size: number; naming: string[]; stamped: number[]; presented: Map<string, Entity>; kept?: Kept<unknown> }>();
  private static readonly naming = ['company', 'knows'];
  // While a part of the page is worked out, the names lent it (AskedEntities), held by what it asks of them.
  static presented(world: World): Map<string, Entity> {
    const lent = AskedEntities.of(world);
    if (lent) { return lent; }
    const entities = world.module.entities, kept = this.presentations.get(entities);
    const naming = kept?.size === entities.length ? kept.naming : [...this.naming,
      ...Reads.names(world.module, entities.flatMap(e => e.roles?.map(r => r.when) ?? []))];
    if (kept?.size === entities.length && (world.agrees(naming, kept.stamped)
      || (kept.kept && KeptReading.holds(world, kept.kept)))) {
      // What it read, read again where it is kept (see WorldReads).
      if (kept.kept) { WorldReads.note(kept.kept.reads, kept.kept.picks); } else { WorldReads.note(naming); }
      kept.stamped = world.stamped(naming);
      return kept.presented;
    }
    const was = kept?.size === entities.length ? kept.presented : undefined;
    const read = KeptReading.read(world, () => was ? this.presenting(world, entities, was)
      : this.joined(world) ?? this.presenting(world, entities));
    this.presentations.set(entities, { size: entities.length, naming, stamped: world.stamped(naming),
      presented: read.value, ...read.kept ? { kept: read.kept } : {} });
    return read.value;
  }
  // The entities as the company names them, worked out again only for those whose name can turn on the world (a role,
  // an alias, a reference in it), and the names as they were where none of those has changed: who someone is had
  // been made again for every entity of the world every hour of a wait (OR-1362), and a new list of the same names
  // had made every reading kept by them (PlayerView's labels, a part that went through them all) new too.
  private static presenting(world: World, entities: readonly Entity[], was?: Map<string, Entity>): Map<string, Entity> {
    const changing = this.changing(entities), now = changing.map(e => this.present(world, e));
    if (was && now.every((e, i) => was.get(changing[i]!.id)?.name === e.name)) { return was; }
    const out = new Map(entities.map(e => [e.id, e]));
    for (const e of now) { out.set(e.id, e); }
    return out;
  }
  // The names of a world whose module was joined from another (ModuleLine), where those of that one still hold: they,
  // and the names of what came with the join, alone worked out (OR-13895: some two thousand people's, for one more
  // story in the country).
  private static joined(world: World): Map<string, Entity> | undefined {
    const { entities } = world.module;
    const near = ModuleLine.nearest(world.module, m => this.presentations.get(m.entities));
    if (near?.was.size !== near?.from.entities.length || !near?.was.kept || !KeptReading.holds(world, near.was.kept)) {
      return undefined;
    }
    const { presented } = near.was, had = EntityIndex.of(near.from.entities).byId;
    return new Map(entities.map(e => [e.id, had.get(e.id) === e ? presented.get(e.id)!
      : this.turns(e) ? this.present(world, e) : e]));
  }
  private static turns(e: Entity): boolean { return !!e.roles?.length || !!e.alias || e.name.includes('{'); }
  private static readonly changes = new WeakMap<readonly Entity[], { length: number; changing: Entity[] }>();
  private static changing(entities: readonly Entity[]): Entity[] {
    const had = this.changes.get(entities);
    if (had?.length === entities.length) { return had.changing; }
    const changing = entities.filter(e => this.turns(e));
    this.changes.set(entities, { length: entities.length, changing });
    return changing;
  }
  // A part of the page worked out with the names lent it (AskedEntities), and what it asked of them; none asked, none.
  static lent<T>(world: World, read: () => T): { value: T; asked?: Asked } {
    const { value, asked } = AskedEntities.lending(world, this.apart.bind(this, world), read);
    return { value, ...asked.used ? { asked: asked.said() } : {} };
  }
  // The names as the world presents them, worked out apart from any reading under way and any part's names.
  private static apart(world: World): Map<string, Entity> {
    return WorldReads.apart(() => AskedEntities.suspended(() => this.presented(world))).value;
  }
  // Whether each name a part asked is what it was, asked again of the names now: those lent the part it is within,
  // which so asks them too; or the world's, whose reading under way then notes what naming read.
  static held(world: World, asked: Asked | undefined): boolean {
    return !asked || AskedEntities.same(asked, this.presented(world));
  }
  private static present(world: World, e: Entity): Entity {
    const role = e.roles?.find(r => world.test(r.when)), now = role ? { ...e, name: role.name, role: role.role } : e;
    if (now.alias || (now.type !== 'group' && now.name.includes('{'))) { return { ...now, name: this.label(world, e.id) }; }
    // Someone's whole name, their role and all, with what the role names filled in: "Ianto, the fuel boatman of
    // Tolleth", not "of {region__s5}" (the cold pans, 19 November: a label keeps only the name before the comma).
    return now.type === 'group' && now.name.includes('{')
      ? { ...now, name: this.named(world, now.name) } : now;
  }
  // A measure in it is read with what its rule bound ("{gold(?g)}" was read of nobody, and said 0: the architecture
  // review's A17), and in words where it says so: "I've lost one to them so far", not 1 (play 9).
  static render(text: string, world: World, capitalize = true, binding: Record<string, string> = {}): string {
    return this.read(text, world, binding, { capitalize });
  }
  // Collect place references during the same substitution that gives the player their names.
  // you: the one who plays, said "you" wherever a place of the words holds them (SecondPerson).
  static read(text: string, world: World, binding: Record<string, string>,
    { places, capitalize = true, you }: { places?: string[]; capitalize?: boolean; you?: string }): string {
    const rendered = this.map(this.pronouns(you ? this.addressed(text, binding, you) : text, world, binding),
      (call, said) => this.say(world.number(call, binding), said), id => {
        const bound = binding[id] ?? id;
        if (places && this.entity(world, bound)?.type === 'place') { places.push(bound); }
        return this.label(world, bound, binding);
      });
    // A time said at the end of a sentence ends it once ("at 9:30 p.m.", not "p.m..").
    const told = rendered.replaceAll(KyrText.brace[0], '{').replaceAll(KyrText.brace[1], '}')
      .replace(/([ap]\.m\.)\./g, '$1');
    return capitalize ? this.sentences(told) : told;
  }
  // Words with the one who plays in some of their places: those said to them, before any other place is filled, so that
  // every verb there is an author's own ("{recipient} takes {find}": "You take {find}"); not what is said in quotation
  // marks, where whoever speaks calls them by name.
  private static addressed(text: string, binding: Record<string, string>, you: string): string {
    return SecondPerson.worded(text.replace(this.pattern, (whole, reference: string, at: number) => {
      const p = this.pronounRef.exec(reference.trim()), id = p?.[2] ?? reference.trim();
      if ((binding[id] ?? id) !== you || SecondPerson.spoken(text, at) || /^calling$/i.test(p?.[1] ?? '')) {
        return whole;
      }
      return p?.[1]!.toLowerCase() === 'their' ? SecondPerson.their : SecondPerson.mark;
    }), true);
  }
  static readonly counts = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten',
    'eleven', 'twelve'];
  private static count(n: number, words: boolean): string {
    return words && Number.isInteger(n) && n > 0 && n < this.counts.length ? this.counts[n]! : String(n);
  }
  private static say(n: number, said: Said): string {
    if (said.time) { return ObservationText.clock(n); }
    const count = this.count(n, said.words);
    return said.forms ? `${count} ${said.forms[n === 1 ? 0 : 1]}` : count;
  }
  // Names are lower-case nouns ("the rising river"); a sentence that starts with one is capitalized. A quotation
  // that ends in a question or a cry goes on into who said it ("'Murkstede?' says Hob"); one that ends in a full stop
  // ends its sentence.
  static sentences(text: string): string {
    return text.replace(/(^|[.!?]\s+|\.['"’”]\s+|^['"‘“])([a-z])/g,
      (_, lead: string, letter: string) => lead + letter.toUpperCase());
  }
  // A watch as the hour it is: ten minutes a watch from eight on the first morning (as FictionalTime.at says it; the
  // language says it itself, below the campaign).
  private static clock(watch: number): string {
    const minutes = 8 * 60 + watch * 10, hour = Math.floor(minutes / 60) % 24;
    return `${hour % 12 || 12}:${String(minutes % 60).padStart(2, '0')} ${hour < 12 ? 'a.m.' : 'p.m.'}`;
  }
}
