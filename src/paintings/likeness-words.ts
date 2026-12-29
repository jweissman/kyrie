// What a person's own words say of how they look: their name and role ("Nell, a girl of eight", "an old man with a
// stick"), and what is seen of them. seen: the lines a player reads when they are met.
export interface Said { name?: string; role?: string; seen?: readonly string[] }
export type Years = 'child' | 'young' | 'adult' | 'old';
// A look someone's words may give them: how it is said, what a painting's own words must say to show it, and what they
// say where it shows the contrary.
interface Look { said: RegExp; shown: RegExp; contrary?: RegExp }

// A person's words read for what a painting of them may not go against: their years and their looks. A sitter painted
// for the talk page is given to nobody whose words they do not answer (Sitters), and scripts/likeness-census.ts counts
// the people whose painting goes against their words.
export class LikenessWords {
  // Years said as a number, five to nineteen, as a role says them ("a girl of eight", "a drover's boy, fourteen", "the
  // stoker's daughter, aged eight").
  static readonly numbers = ['five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen',
    'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'];
  static readonly grown = 16;
  private static readonly counted = new RegExp(`(?:^|\\b(?:girl|boy|lad|lass|child|youth) of |, )(?:aged )?(${
    this.numbers.join('|')})(?: or so| years old)?(?=,|$| who| (?:in|with)\\b)`, 'i');
  static readonly ages: [RegExp, Years][] = [
    [/\b(?:old|oldest|elderly|aged|white-haired|gr[ea]y-haired|gr[ea]y (?:wo)?man|crone|grandmother|grandfather|gaffer|gammer)\b/i, 'old'],
    [/\b(?:young|youth|lad|lass|boy|girl)\b/i, 'young'], [/\b(?:middle-aged|grown)\b/i, 'adult']];
  // Someone's parent is no younger than a grown child.
  static readonly parents = /\b(?:mother|father|widow|widower)\b/i;
  static readonly looks: Look[] = [
    { said: /\bbeard(?:ed)?\b/i, shown: /\bbeard/i },
    { said: /\b(?:beardless|clean-shaven)\b/i, shown: /\bclean-shaven\b/i, contrary: /\bbeard/i },
    { said: /\bbald(?:ing)?\b/i, shown: /\bbald/i, contrary: /\bhair|curls/i },
    { said: /\bred-?haired|red hair|ginger\b/i, shown: /\bred(?:dish)? (?:hair|beard)/i,
      contrary: /\b(?:dark|brown|white|gr[ea]y|fair|black)(?:-| )?hair/i },
    { said: /\b(?:white|gr[ea]y)(?:-| )(?:hair|beard)/i, shown: /\b(?:white|gr[ea]y)/i,
      contrary: /\b(?:dark|brown|red|fair|black)(?:-| )?hair/i },
    { said: /\b(?:fair|golden)-haired|blonde?\b/i, shown: /\bfair/i,
      contrary: /\b(?:dark|white|gr[ea]y)(?:-| )?hair/i },
    { said: /\bspectacles|eyeglass\b/i, shown: /\bspectacles\b/i },
    { said: /\b(?:one-eyed|one eye|eye-?patch|blind)\b/i, shown: /\b(?:one eye|blind|patch over)\b/i },
    { said: /\b(?:scarred|scar|tattoo\w*|pox-?marked)\b/i, shown: /\b(?:scar|tattoo|pock)/i },
    { said: /\b(?:one-legged|one-armed|crutch|wooden leg)\b/i, shown: /\b(?:crutch|wooden leg)\b/i },
    { said: /\bblack to the\b|\bwhite with\b|\bcovered in\b/i, shown: /\b(?:soot|flour|mud)/i }];
  // Said of someone only in their name and role: what is seen of them says these words of other things.
  static readonly builds: Look[] = [
    { said: /\b(?:thin|lean|gaunt|lanky|skinny|spare|bony)\b/i, shown: /\b(?:thin|lean|gaunt)\b/i,
      contrary: /\b(?:stout|plump|burly|portly|broad man)\b/i },
    { said: /\b(?:fat|stout|plump|portly|burly|huge|enormous)\b/i, shown: /\b(?:stout|plump|burly|sturdy)\b/i,
      contrary: /\b(?:thin|lean|gaunt)\b/i },
    { said: /\b(?:tall|long) (?:man|woman|lad|lass|girl|boy)\b/i, shown: /\btall\b/i },
    { said: /\b(?:small|short|little|tiny) (?:man|woman|lad|lass|girl|boy)\b/i,
      shown: /\b(?:small|short) (?:man|woman)\b/i },
    { said: /\b(?:armou?r|helmet|livery|uniform|colours|veil|mask|hooded|crown|rags|apron)\b/i,
      shown: /\b(?:armou?r|helmet|livery|uniform|veil|mask|hood|crown|rags|apron)\b/i },
    ...['red', 'black', 'white', 'green', 'blue', 'brown', 'gr[ea]y', 'yellow'].map(hue => ({
      said: new RegExp(`\\bin (?:a |an |his |her |their )?(?:\\w+ )?${hue}\\b`, 'i'),
      shown: new RegExp(`\\b${hue}\\b`, 'i') }))];
  // What is said of someone themselves: whose they are, and whoever that is, left out ("the old keeper's apprentice"
  // says nothing of the apprentice's years, "the circus's old clown" does), and the first clause alone, since what
  // comes after says where they are and what they do ("a scholar of the old script").
  private static own(role: string): string {
    return role.replace(/\b(?:old |young )?[\w-]+['’]s\b/gi, ' ')
      .split(/\b(?:of|at|in|on|from|by|for|to|with|who|whose|that|come|and)\b/)[0]!;
  }
  // Their years as a role says them in a number, five to nineteen ("a girl of ten or so"): a sitter who is a child is
  // somebody's only by it (Sitters); and whether it is a small child's, who is painted as one by an old master (a girl
  // of fourteen is not).
  static numbered(at: Said): number | undefined {
    const n = this.numbers.indexOf(this.counted.exec(at.role ?? '')?.[1]?.toLowerCase() ?? '');
    return n < 0 ? undefined : n + 5;
  }
  static small(at: Said): boolean { return this.childhood(at) !== undefined; }
  // A child's years, where they are one: as said in a number under thirteen; eight, where they are only said to be a
  // child ("a child on a heap of iron", "a small girl in a red hood"), never somebody's ("a digger's child", grown).
  static childhood(at: Said): number | undefined {
    const n = this.numbered(at), called = [at.role, at.name].some(t => this.children.test(t ?? ''));
    return n === undefined ? called ? 8 : undefined : n < 13 ? n : undefined;
  }
  // A child's sex by the word they are called ("a Lifted boy of eleven"), where no pronoun says it.
  static called(at: Said): 'man' | 'woman' | undefined {
    const word = /\b(?:(boy|lad)|girl|lass)\b/i.exec(`${at.role ?? ''}, ${at.name ?? ''}`);
    return word ? word[1] ? 'man' : 'woman' : undefined;
  }
  private static readonly children = new RegExp('^(?:an?|the) (?:(?:[\\w-]+ )?child(?![\\w\'’-])'
    + '|(?:small|little|tiny) (?:boy|girl|lad|lass)\\b)', 'i');
  // The years their words give someone, or none. Their name says it too ("Old Ashby"; never "the younger", which tells
  // two of one name apart).
  static years(at: Said): Years | undefined {
    const role = at.role ?? '', name = (at.name ?? '').replace(/\bthe (?:younger|elder)\b/i, '');
    const n = this.numbered(at);
    if (n !== undefined || this.small(at)) { return (n ?? 0) < this.grown ? 'child' : 'young'; }
    // What is seen of someone says what they are only where it begins with them ("A boy sits among the stolen sheep").
    const met = (at.seen ?? []).map(t => /^(?:An?|The) (?:[\w-]+,? ){0,3}(?:boy|girl|man|woman|lad|lass)\b/.exec(t)?.[0] ?? '');
    const words = [this.own(role), ...role.split(', ').slice(1).map(r => /^an? .*/i.test(r) ? this.own(r) : ''),
      this.own(name), ...met];
    return words.map(w => this.ages.find(([said]) => said.test(w))?.[1]).find(Boolean);
  }
  // Whether they are called somebody's child, or one still learning their work: young, for anyone who may come along
  // (CompanySitters). A farmer's son splitting kindling had the face of a white-haired soldier (returner-v3-3).
  static junior(at: Said): boolean {
    return /\b(?:son|daughter|student|pupil|novice|apprentice)\b/i.test(this.own(at.role ?? ''));
  }
  static parent(at: Said): boolean {
    return [at.role, at.name].some(t => this.parents.test(this.own(t ?? '')));
  }
  // Another people, or none, by their words ("the grasshopper, a moonhopper mathematician" is human by his figures).
  static readonly others = new RegExp('\\b(?:elf|elven|dwarf|dwarven|halfling|gnome|orc|goblin|hobgoblin|kobold|troll|'
    + 'ogre|giant|giantess|bird-?folk|cat-?folk|moonhopper|grasshopper|ghost|spirit|wight|skeleton|automaton)\\b', 'i');
  static other(at: Said): boolean { return this.others.test(`${at.name ?? ''}, ${this.own(at.role ?? '')}`); }
  // The looks someone's words give them, of those a painting could show.
  static of(at: Said): Look[] {
    const told = `${at.name ?? ''}, ${at.role ?? ''}`.replace(/\b(?:his|her|their|a|the) [\w-]+['’]s [\w-]+/gi, ' ');
    const seen = (at.seen ?? []).join(' ');
    return [...this.looks.filter(l => l.said.test(told) || l.said.test(seen)),
      ...this.builds.filter(l => l.said.test(told))];
  }
  // Whether a painting shows every look someone's words give them (a sitter's must), and whether it shows the contrary
  // of one.
  static shows(at: Said, shown: string): boolean { return this.of(at).every(l => l.shown.test(shown)); }
  static against(at: Said, shown: string): boolean {
    return this.of(at).some(l => !l.shown.test(shown) && !!l.contrary?.test(shown));
  }
}
