import type { Entry, Section } from './model';
import { Emblems } from '../presentation/emblems';
import { SpellSchools } from '../presentation/spell-schools';
import { EmblemCategories } from '../presentation/emblem-categories';
import { Books } from '../presentation/books';

type Named = Pick<Entry, 'id' | 'title'> & { kind?: string | undefined; category?: string | undefined;
  facts?: [string, string][] | undefined };
// Every entry's emblem, from the one emblem language (OR-8505; the owner, 13 December: "lots of things don't have
// emblems"), chosen by what the thing is, never a blank: the owner's drawn emblem of its category where one stands for
// it (EmblemCategories: orders:beast, items:ring); else its line glyph (a people's, a calling's, a gift's, a kind of
// life's by its group, a spell's by what it is for, a condition's by what comes over the body); else the drawn emblem
// of the thing it is a kind of (a device a construct, a tongue a scroll); and last the emblem of the part of the book
// it stands in (a land the world's, a wonder the wonders'). A drawn emblem is named `set:cell`, a line glyph by its id
// alone; every client draws either. test/small/encyclopedia-emblem-census counts how many stand on the last.
export class EncyclopediaEmblems {
  // What comes over a body, or what a creature's own power does, by a word of its name: the spells' glyphs of what a
  // spell is for (SpellKinds), the first that fits.
  private static readonly comes: [RegExp, string][] = [
    [/poison|venom|toxin|sicken|nause|disease|rot\b/i, 'venom'], [/fear|fright|terror|panic|cower|despair|dread/i, 'fear'],
    [/sleep|asleep|drows|unconscious/i, 'sleep'], [/curse|hex|doom|bane|blight|wither/i, 'curse'],
    [/fire|burn|flame|scorch|heat|smould/i, 'fire'], [/frost|cold|ice|freez|chill/i, 'frost'],
    [/lightning|shock|spark|static/i, 'spark'], [/thunder|deaf|stun|concuss|daz/i, 'thunder'],
    [/heal|regenerat|mend|recover|vigou?r|restor/i, 'heal'],
    [/bless|anoint|ward|proof|resist|shield|protect|aegis/i, 'ward'],
    [/charm|beguil|enthral|confus|madden|insan/i, 'charm'], [/blind|sight|see|vision|invisib|hidden|\bmist|unremark/i, 'sight'],
    [/light|radian|glow|holy/i, 'light'],
    [/slow|haste|speed|agility|grappl|prone|restrain|entangl|paraly|petrif|move/i, 'move'],
    [/drain|weak|exhaust|fatigue|agony|bleed|wound|pain|frail|shred|sunder|harm|death|kill/i, 'drain'],
    [/summon|call|conjur/i, 'summon'], [/bark|stone|iron|armou?r|guard|deflect|barrier|aegis/i, 'ward'],
    [/rage|fury|battle|valou?r|might|strength|enlarg|endurance|war/i, 'harm'],
    [/augur|foresight|insight|wisdom|know|mind|clever|cunning/i, 'sight'],
    [/water|wave|flood|tide|drench|aquatic|ocean|shore/i, 'frost'], [/air|wind|gust|storm/i, 'thunder'],
    [/earth|quake|dust/i, 'craft'], [/bell|bronze|forge|foundry/i, 'craft'],
    [/chaos|madness|discord/i, 'charm'], [/shadow|dark|gloom|night/i, 'curse'],
    [/blaze/i, 'light'], [/grave/i, 'drain'], [/defending/i, 'ward'], [/overreach|leap/i, 'move'],
    [/globe|spellturn|reflect|invulnerable|steelskin|false.life/i, 'ward'],
    [/blur|conceal|mirror.images|figment|thick.fog|fogged/i, 'sight'],
    [/luminous|torchlit|lamplit|candlelit|beacon|sunmarked/i, 'light'],
    [/dominat|fascinat|taunt/i, 'charm'], [/enfeebl|sapped|weary/i, 'drain'],
    [/toxic|fever|infect/i, 'venom'], [/frozen/i, 'frost'], [/scald/i, 'fire'],
    [/maul|swing|blow|stab|coils|crushing/i, 'harm'],
    // Shut away or outside the world: as a body held is; a meal shared, and what is known before it comes.
    [/buried|stasis|sphere|cage|prison|soul.bound/i, 'move'], [/slumber/i, 'sleep'], [/immunity/i, 'ward'],
    [/ethereal|double|prescient/i, 'sight'], [/feast/i, 'heal'], [/\brain\b/i, 'frost'],
    // What a body is, said of its kind (a creature's traits): its covering a ward, its stuff a made thing's.
    [/polymorph|animal.growth|(?:wolf|spider|eagle|sheep).form/i, 'orders:beast'],
    [/agile|stride|levitat|wall.walk|fleeing|slipped|held.fast|timewalk|timestop/i, 'move'],
    [/guided.hand|keen.blade|enchanted.weapon|force.sword|pure.strike|riposte|bloodfrenzy/i, 'harm'],
    [/braced|interposed|overwatch|enduring/i, 'ward'], [/tended|lent.vitality|vital.boost/i, 'heal'],
    [/clair|clarity|meditat|keensense|lettered|all.tongues|focus|forewarn/i, 'sight'],
    [/shell|scale|hide|plated/i, 'ward'], [/metal|wood|brittle|clay|bone/i, 'craft']];
  // The drawn emblem of what a thing of no category of its own is a kind of, by its section.
  private static readonly kinds: [RegExp, string][] = [[/^devices$/, 'orders:construct'],
    [/^tongues-all$/, 'mundane:scroll'], [/^(?:makers|successors|traditions)$/, 'ontology:god'],
    [/^(?:specializations|prestige|techniques)$/, 'ontology:calling'],
    [/^traits-(?:sign|lineage|character|calling)$/, 'ontology:perk'], [/^creature-traits$/, 'ontology:animal']];
  // A line glyph by an entry's id, where the language has one.
  static glyph(id: string): string | undefined {
    const spell = /^ability:(.+)$/.exec(id)?.[1];
    const of = /^(?:ancestry|class|trait):(.+)$/.exec(id)?.[1] ?? /^backgrounds-(.+)$/.exec(id)?.[1]?.replace(/^/, 'life_')
      ?? /^background-kind:(.+)$/.exec(id)?.[1]?.replace(/^/, 'life_') ?? (spell && SpellSchools.emblem(spell));
    return of && Emblems.has(of) ? of : undefined;
  }
  // An entry's emblem where it stands: its own, else by its section and chapter.
  // A category no nearer than its part's (a spell's ontology:magic) gives way to a sign of what the thing is.
  static of(e: Named, section?: string, chapter?: string): string | undefined {
    const part = chapter ? Books.part(chapter)?.emblem : undefined;
    if (e.category && e.category !== part) { return e.category; }
    return EncyclopediaEmblems.glyph(e.id) ?? EncyclopediaEmblems.specific(e, section, chapter) ?? e.category ?? part;
  }
  private static specific(e: Named, section?: string, chapter?: string): string | undefined {
    const life = /^backgrounds-(.+)$/.exec(section ?? '')?.[1];
    if (life && Emblems.has(`life_${life}`)) { return `life_${life}`; }
    if (chapter === 'gods') {
      const domain = /^domain:(.+)$/.exec(e.id)?.[1] ?? e.facts?.[0]?.[0]?.toLowerCase();
      const sign = domain ? SpellSchools.domain(domain) : undefined;
      if (sign) { return sign; }
    }
    if (chapter === 'lands') {
      const land = EncyclopediaEmblems.comes.find(([re]) => re.test(`${e.title} ${e.id}`))?.[1];
      // A wooded country by what grows there.
      if (land || e.kind === 'forest country') { return land ?? 'ontology:plant'; }
    }
    if (chapter === 'conditions' || chapter === 'magic' || chapter === 'planes' || section === 'natural-abilities'
      || section === 'creature-traits') {
      const said = EncyclopediaEmblems.comes.find(([re]) => re.test(`${e.title} ${e.id}`))?.[1];
      if (said) { return said; }
    }
    const thing = chapter === 'arms' ? EmblemCategories.thing(e.title) : undefined;
    return thing ?? EncyclopediaEmblems.kinds.find(([re]) => re.test(section ?? ''))?.[1];
  }
  // A section with every entry's emblem and every table row's set, all the way down, in its chapter.
  static named(s: Section, chapter: string): Section {
    const t = s.table;
    return { ...s, ...s.entries ? { entries: s.entries.map(e => EncyclopediaEmblems.entry(e, s.id, chapter)) } : {},
      ...t ? { table: { ...t, categories: t.rows.map((r, i) => t.categories?.[i] ?? EncyclopediaEmblems.of({
        id: t.ids?.[i] ?? '', title: r[0] ?? '' }, s.id, chapter)) } } : {},
      ...s.sections ? { sections: s.sections.map(x => EncyclopediaEmblems.named(x, chapter)) } : {} };
  }
  private static entry(e: Entry, section: string, chapter: string): Entry {
    const category = EncyclopediaEmblems.of(e, section, chapter);
    return category ? { ...e, category } : e;
  }
}
