import type { MeaningName, Measure, Parts, ShapeName, SubstanceName } from './parts';
import { descriptorCues, doesCues, elementCues, harmCues, harmsBy, schoolCues, shapeCues, subschoolCues,
  targetCues } from './spell-cues';
import type { SpellFacts } from './spell-facts';

// How surely a part is known: said, by the book or the catalogue; or guessed, where nothing nearer was found.
export interface Known<T> { is: T; said: boolean }
// How well a spell is told by the rule alone. well: its shape, its substance and its meaning are all said. passably:
// one is guessed. not: nothing says how it goes, and why is the reason.
export interface Read { parts?: Parts; how: 'well' | 'passably' | 'not'; why: string }

// The rule from a spell to its four parts (DR-714). It never reads a name.
export class SpellParts {
  // Whoever or whatever one body is, in the book's words.
  private static readonly bodies = new RegExp(`\\b(${['you', 'creatures?', 'persons?', 'humanoids?', 'animals?', 'objects?', 'weapons?', 'corpses?', 'undead', 'allies', 'ally', 'enem\\w+',
    'plants?', 'items?', 'targets?', 'foes?', 'touched', 'beings?', 'constructs?', 'vermin', 'elementals?', 'outsiders?'].join('|')})\\b`);
  static read(facts: SpellFacts): Read {
    const shape = SpellParts.shape(facts), of = SpellParts.substance(facts), means = SpellParts.meaning(facts);
    if (!shape) { return { how: 'not', why: SpellParts.why(facts) }; }
    const guessed = [['its shape', shape.said], ['its substance', of.said], ['its meaning', means.said]]
      .filter(([, said]) => !said).map(([what]) => what);
    return { how: guessed.length ? 'passably' : 'well', why: guessed.length ? `${guessed.join(' and ')} guessed` : '',
      parts: { shape: shape.is, of: of.is, means: means.is, measure: SpellParts.measure(facts, shape.is) } };
  }
  private static why({ targets, school }: SpellFacts): string {
    if (/see text/i.test(targets) || !targets) { return 'the book says only "See text" of what it falls on'; }
    return `nothing says how it goes (${school || 'of no school'})`;
  }
  private static shape(facts: SpellFacts): Known<ShapeName> | undefined {
    const { targets, range, attack, subschool, area, harms, falls, does, telling } = facts;
    const where = targets.toLowerCase();
    const over = /radius|spread|cloud/.test(where);
    if (!over && ['summoning', 'calling', 'teleportation'].includes(subschool) || does.some(d => d === 'summon' || d === 'shift')) {
      return { is: 'calling', said: true };
    }
    if (/\b(creature|object|corpse|person)\b.*\btouched\b/.test(where)) { return { is: 'touch', said: true }; }
    const cue = shapeCues.find(([words]) => words.test(where))?.[1];
    if (cue) { return { is: cue === 'spread' && SpellParts.atOnce(facts) ? 'burst' : cue, said: true }; }
    if (area) { return { is: area as 'burst' | 'cone' | 'line', said: true }; }
    if (attack === 'ranged touch') { return { is: 'ray', said: true }; }
    // On one body, or on each of a few: as a bolt where it harms from afar, and worn by them where it does not.
    const near = /^(touch|personal)/i.test(range), body = near || SpellParts.bodies.test(where);
    if (harms.length && !near && !SpellParts.mends(facts) && (body || falls.includes('enemy'))) {
      return { is: 'bolt', said: true };
    }
    if (body) { return { is: 'touch', said: true }; }
    // Of the catalogue's own, which has no squares: all of them at once is a burst among foes, and a
    // ring about friends.
    const told = shapeCues.slice(0, -1).find(([words]) => words.test(telling))?.[1];
    if (told) { return { is: told === 'spread' && harms.length ? 'burst' : told, said: true }; }
    if (falls.some(f => /enemies|all$/.test(f))) { return { is: 'burst', said: true }; }
    if (falls.some(f => /party|allies/.test(f))) { return { is: 'aura', said: true }; }
    return falls.length ? { is: 'touch', said: true } : undefined;
  }
  // Whether it is over as it is done, and so breaks outward and is gone, and does not lie there.
  private static atOnce({ duration, harms }: SpellFacts): boolean {
    return /^instantaneous/i.test(duration) && harms.length > 0;
  }
  // Whether it is a healing. What harms the living and mends the dead is a harm.
  private static mends({ harms, heals, subschool }: Pick<SpellFacts, 'harms' | 'heals' | 'subschool'>): boolean {
    return subschool === 'healing' || heals && !harms.length;
  }
  private static by<T>(those: readonly string[], cues: Readonly<Record<string, T>>): T | undefined {
    return those.map(d => cues[d]).find(c => c !== undefined);
  }
  private static words(text: string, cues: readonly (readonly [RegExp, SubstanceName])[]): SubstanceName | undefined {
    return cues.find(([cue]) => cue.test(text))?.[1];
  }
  private static substance(facts: SpellFacts): Known<SubstanceName> {
    const { descriptors, harms, subschool, school, targets, does, heals, telling, booked } = facts;
    const { by, words } = SpellParts;
    const mostly = descriptors.filter(d => !['mind-affecting', 'good', 'evil', 'lawful', 'chaotic'].includes(d));
    // What helps a mind lights it; and what wards off a kind of evil is a ward, and not that evil.
    const helps = SpellParts.meaning(facts).is === 'help', last = schoolCues[school], summons = does.includes('summon');
    const kind = school === 'abjuration' ? undefined : helps && descriptors.includes('mind-affecting') ? 'light'
      : by(descriptors, descriptorCues);
    const is = (SpellParts.mends({ harms, heals, subschool }) ? 'light' : undefined) ?? (school === 'enchantment' ? kind : undefined)
      ?? by(mostly, descriptorCues) ?? (booked ? by(harms.slice(0, 1), harmCues) : undefined)
      ?? by([subschool], elementCues)
      ?? words(targets.toLowerCase(), targetCues) ?? by(harms, harmCues) ?? kind
      ?? by([summons ? 'summoning' : subschool], subschoolCues) ?? (last?.strong ? last.of : undefined)
      ?? words(does.join(' '), doesCues) ?? words(telling, targetCues);
    if (is) { return { is, said: true }; }
    if (harms.length && harmsBy[school]) { return { is: harmsBy[school], said: false }; }
    return last ? { is: last.of, said: last.strong } : { is: 'force', said: false };
  }
  private static meaning(facts: SpellFacts): Known<MeaningName> {
    const { harms, heals, falls, save, does, school, subschool, range } = facts;
    if (SpellParts.mends({ harms, heals, subschool })) { return { is: 'help', said: true }; }
    if (['teleportation', 'scrying'].includes(subschool)) { return { is: 'help', said: true }; }
    if (['figment', 'phantasm', 'pattern'].includes(subschool)) { return { is: 'hindrance', said: true }; }
    if (harms.length || does.some(d => /kill|drain|enervate/.test(d))) { return { is: 'harm', said: true }; }
    if (/harmless/i.test(save)) { return { is: 'help', said: true }; }
    if (falls.length) {
      return { is: falls.some(f => /enem|^all$/.test(f)) ? 'hindrance' : 'help', said: true };
    }
    if (/^personal/i.test(range) || ['divination', 'abjuration'].includes(school) || ['summoning', 'calling', 'teleportation',
      'creation', 'scrying'].includes(subschool)) { return { is: 'help', said: true }; }
    if (/negates|partial|disbelief|half/i.test(save)) { return { is: 'hindrance', said: true }; }
    return { is: 'help', said: /^none/i.test(save) };
  }
  private static feet(text: string): number | undefined {
    const at = /(\d[\d,]*)[- ]?ft/.exec(text);
    return at ? Number(at[1]!.replace(',', '')) / 5 : undefined;
  }
  // How many seconds so many rounds, minutes, hours or days are.
  private static seconds(duration: string): number {
    const unit = { round: 6, min: 60, hour: 3600, day: 86400 }[/(round|min|hour|day)/.exec(duration)?.[1] ?? ''] ?? 0;
    return /permanent/i.test(duration) ? Infinity : unit * Number(/\d+/.exec(duration)?.[0] ?? 1);
  }
  // Its own numbers: a square is five feet, and a round six seconds.
  private static measure({ range, targets, duration, level, falls }: SpellFacts, shape: ShapeName): Measure {
    const { feet, seconds } = SpellParts, own = falls.length > 0 && falls.every(f => f === 'self');
    const far = /^personal/i.test(range) || own ? 0 : /^touch/i.test(range) ? 1 : feet(range) ?? 6;
    const usual = { cone: 3, line: 12, wall: 4, burst: 4, spread: 4, aura: 2, calling: 1.2, bolt: 0, ray: 0,
      touch: 0 }[shape];
    // What grows with the level of whoever casts it has no length of its own.
    const grows = /(\/|per |a )(caster )?level/i.test(targets);
    const told = ['burst', 'spread', 'aura', 'wall'].includes(shape) ? grows ? undefined : feet(targets)
      : ['cone', 'line'].includes(shape) ? feet(range) ?? feet(targets) : undefined;
    const many = far && /level|creatures|no two|weapons|objects|people/i.test(targets)
      || falls.some(f => /enemies|allies|party/.test(f));
    return { far, wide: told ?? usual, each: many ? 3 : 1, lasts: seconds(duration),
      strength: Math.min(1, Math.max(0, level) / 9) };
  }
}
