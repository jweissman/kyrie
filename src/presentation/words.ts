import { FictionalTime } from '../time';
import { Typography } from './typography';
import { Counted } from '../counted';

// How the page says small things: the time of day, a choice echoed as what the company did, how hurt someone looks.
export class Words {
  // A leg of a journey: by its way, to where it comes; a way named for where it goes is not followed by the name again
  // ("By the track to a great long mound … to a great long mound …": the cold evaluation), nor a way that is the place
  // it comes to, or that the place's name says ("By the bridge … to the bridge …", "By the road to the road between
  // Weligtún and Fearnglaed": the navigation review).
  static leg(way: string, to: string): string { return this.upper(this.by(way, to)); }
  static by(way: string, to: string): string {
    const w = way.toLowerCase(), t = to.toLowerCase();
    if (w === t || w.endsWith(` to ${t}`)) { return `by ${way}`; }
    return t.startsWith(`${w} `) ? `by ${to}` : `by ${way} to ${to}`;
  }
  static readonly ordinals = ['first', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh', 'eighth', 'ninth',
    'tenth', 'eleventh', 'twelfth'];
  // A way's name as its going and how: "Into the old stones above Broadholm" and "by the path up the hill to the old
  // stones", "To the Walkers' camp" and "drop the bar across the camp gate", so that a row says the going whole and
  // what is cut short, where the row is narrow, is only how (the owner, 15 November: a brief main action and its
  // details on one row). Anything not a way, or with nothing after its going, is its name alone.
  static going(label: string): [string, string?] {
    const m = /^((?:To|Into|Out to|Up|Down|Back to) .+?) (?:— |(?=by ))(.+)$/.exec(label);
    return m ? [m[1]!, m[2]!] : [label];
  }
  // A noun's plural, as Counted makes it (wolf, wolves).
  static plural(noun: string): string { return Counted.plural(noun); }
  // Someone who sells a thing, before "sells": by name and trade, never the rest their name says of them ("Ziven,
  // keeper of the store at Brookland, who sells what the woods ask for and buys what comes out of them, sells iron
  // spikes").
  static seller(name: string): string {
    const said = name.split(/, who(?:se|m)? /)[0]!;
    return said.includes(',') ? `${said},` : said;
  }
  // Lines said as one passage, each a sentence.
  static passage(lines: readonly string[]): string {
    return lines.map(l => (/[.!?…:]$/.test(l) ? l : `${l}.`)).join(' ');
  }
  static upper(s: string): string { return s.charAt(0).toUpperCase() + s.slice(1); }
  // One's own thing, spoken of again: "the longsword" of "a longsword"; a name of its own as it is ("Aphrodite").
  static definite(name: string): string { return name.replace(/^(a|an|some) /i, 'the '); }
  // One named by a place, called there without it: "the badger of the bone-house", in the bone-house, is "the badger".
  static there(name: string, place: string): string { return name.replace(` of ${this.definite(place)}`, ''); }
  // "Bask", "Bask and Mik", "Bask, Mik and Ulf"; "or" where the sentence denies them all.
  static listed(xs: string[], by = 'and'): string {
    return xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} ${by} ${xs.at(-1)}`;
  }
  // The sky as the hour has it: a sunny sky at night is a clear one ("Night, sunny" over Tatharimlad: play 9).
  static sky(part: string, weather?: string): string { return part === 'night' && weather === 'sunny' ? 'clear' : weather ?? ''; }
  // "Morning, the first day"; the exact hour is there for whoever looks closer.
  static daytime(elapsed: number): string {
    const day = Number(/^Day (\d+)/.exec(FictionalTime.at(elapsed))?.[1] ?? 1);
    return `${this.upper(FictionalTime.part(elapsed))}, the ${this.ordinals[day - 1] ?? `${day}th`} day`;
  }
  static readonly verbs = new Set(['begin', 'ask', 'tell', 'pay', 'buy', 'sell', 'take', 'give', 'read', 'search', 'wait',
    'look', 'open', 'close', 'shut', 'pick', 'wrench', 'attack', 'scatter', 'approach', 'toss', 'show', 'address',
    'light', 'use', 'equip', 'make', 'rest', 'speak', 'follow', 'climb', 'examine', 'puzzle', 'turn', 'pin', 'lash',
    'brace', 'set', 'return', 'enter', 'leave', 'hide', 'bribe', 'offer', 'call', 'go', 'walk', 'lift', 'drop',
    'break', 'burn', 'listen', 'pry', 'push', 'prod', 'sleep', 'camp', 'hand', 'put', 'hire', 'eat', 'drink', 'pray',
    'study', 'sneak', 'slip', 'risk', 'swim', 'wade', 'cross', 'dig', 'unlock', 'lock', 'cut', 'free', 'warn',
    'collect', 'get', 'untie', 'tie', 'stake', 'heave', 'fit', 'lever', 'draw', 'ring', 'bury', 'claim', 'try', 'mend',
    'raise', 'lower', 'unbar', 'fill', 'cover', 'uncover', 'strike', 'cast', 'prepare', 'learn', 'advance', 'say',
    'accuse', 'bind',
    // And of what one calling does and no other, or an old acquaintance asks (OR-11383, OR-11385, OR-11387).
    'drive', 'fetch', 'gentle', 'point', 'pretend', 'see', 'throw', 'trim',
    // And of what is done or said in a talk (OR-8010): "Help him, for a share of the load" had stood there as a label.
    'accept', 'agree', 'answer', 'argue', 'bargain', 'bid', 'bless', 'carry', 'compare', 'face', 'hang', 'haul', 'have',
    'hear', 'help', 'hold', 'join', 'keep', 'kneel', 'knock', 'laugh', 'lay', 'lend', 'let', 'mention', 'move', 'name',
    'order', 'pass', 'play', 'pole', 'present', 'press', 'promise', 'refuse', 'remind', 'report', 'ride', 'send',
    'settle', 'share', 'side', 'sign', 'sing', 'sit', 'stand', 'stay', 'swear', 'talk', 'thank', 'touch', 'trade',
    'watch', 'wind', 'work', 'write']);
  // A choice as the page echoes it: "Ask Wren what is wrong" is "You ask Wren what is wrong."
  static echo(label: string): string {
    const first = label.split(/\s/)[0]!.toLowerCase();
    if (!this.verbs.has(first) || label.includes(':')) { return label; }
    const said = `You ${label.charAt(0).toLowerCase()}${label.slice(1)}`;
    return /[.!?]$/.test(said) ? said : `${said}.`;
  }
  // A word said to someone, as a talk tells it (OR-149): what the company does in it ("You ask Wren what is wrong."),
  // or, where its author wrote the company's very words ("We are. The Marchants' masquers, and we are late"), those,
  // as said.
  static spoken(label: string): string {
    const first = label.split(/[\s.,!?]/)[0]!.toLowerCase(), more = /[.!?;] ["'‘“]?[A-Z]/.test(label);
    if (label.includes(':') || /^["'‘“{]/.test(label) || (this.verbs.has(first) && !more)) { return this.echo(label); }
    return `‘${label}${/[.!?…]$/.test(label) ? '' : '.'}’`;
  }
  // How hurt someone looks, which is what the company can see at a glance.
  static hurt(hp: number, max: number): string {
    if (hp <= 0) { return 'down'; }
    const r = max ? hp / max : 1;
    return r >= 1 ? 'unhurt' : r > 0.6 ? 'hurt' : r > 0.3 ? 'badly hurt' : 'near death';
  }
  // Whether a line of what happened says the act again ("Hild lights a torch." after "You light a torch."): its verb
  // among its first words, and the two after it the same. Then the echo of it is not said as well. An act told in
  // another verb counts as its own ("You collect the rod for Aldith." and "Aldith takes the rod.").
  static readonly told: Record<string, string> = { collect: 'take' };
  static restates(echo: string, line?: string): boolean {
    const [you, verb, ...rest] = this.words(echo), said = this.words(line ?? '');
    if (you !== 'you' || !verb) { return false; }
    const forms = [verb, this.told[verb] ?? verb].flatMap(v => [v, `${v}s`, `${v}es`, v.replace(/y$/, 'ies')]);
    const at = said.slice(0, 4).findIndex(w => forms.includes(w));
    return at >= 0 && rest.slice(0, 2).every((w, i) => said[at + 1 + i] === w);
  }
  private static words(t: string): string[] { return t.toLowerCase().replace(/[.!?,;:’']/g, '').split(/\s+/); }
  // The lines not told already in these paragraphs, whole or within one: what a close look found, once it is part of
  // how a thing is told, is not told again as what came of looking (the Bushweald play read the cart's bed twice).
  static untold<T extends { text: string }>(lines: T[], told: string[]): T[] {
    const all = Typography.curl(told.join(' '));
    return lines.filter(l => !all.includes(Typography.curl(l.text)));
  }
  // What the player chose, as the last of the labels it was chosen by ("Speak with Eamon › Ask about the road").
  // The last of what was said, without what the choice said of it ("· likely", "· an even chance"): the odds had been
  // told back as the act ("You read the ring of letters on the flag · likely.": round 5).
  static lastSaid(said: string): string { return said.split(' › ').at(-1)!.split(' · ')[0]!; }
  // "a hunter", "an eel-catcher".
  static article(noun: string): string { return /^(a|an|the) /i.test(noun) ? noun : `${/^[aeiou]/i.test(noun) ? 'an' : 'a'} ${noun}`; }
  // A span of the world's time, as a traveller reckons it: "40 minutes", "about 2 hours", "about 6½ hours".
  static span(minutes: number): string {
    if (minutes < 60) { return `${minutes} minute${minutes === 1 ? '' : 's'}`; }
    const halves = Math.round(minutes / 30), hours = Math.floor(halves / 2), half = halves % 2 ? '½' : '';
    return `about ${hours}${half} hour${hours === 1 && !half ? '' : 's'}`;
  }
  // What a try says of itself where failing at it means a fight.
  static readonly fought = 'fail, and you fight';
  // How a choice is shown: a heading of tries with one try under it is that try ("Examine — Look closely" is "Look
  // closely"; "look at the iron grate — Look closely" is "Look closely at the iron grate"). Its label stays as it is
  // for those who name it in a journey.
  static shown(label: string): string {
    const lone = /^Examine — (.+)$/.exec(label)?.[1];
    if (lone) { return lone; }
    const at = /^[Ll]ook at (.+) — Look closely$/.exec(label)?.[1];
    return at ? `Look closely at ${at}` : label;
  }
  // A thing without its article, as a list names it: "a torch" is "torch".
  static bare(name: string): string { return name.replace(/^(a|an|the|some) /i, ''); }
  // How many of a thing, in words: "three torches", "two sacks of bell-teeth".
  static many(n: number, noun: string): string { return Counted.many(n, noun); }
  // The subject of a person or thing named with what they are: "Wren, ferry-keeper" is Wren.
  // What someone is, as a line under their name (the owner, 6 November: "the scrivener" was described in lowercase,
  // a clause): a role written to follow a name ("who writes letters for those who cannot") stands as its own line.
  static described(note: string): string {
    return Words.upper(note.replace(/^(who|that|whose)\s+(?=\S)/i, m => (/^whose/i.test(m) ? 'Whose ' : '')));
  }
  static short(name: string): string { return name.split(', ')[0]!; }
  // What someone is, as far as its first clause; but not cut between two words said of the same noun: "a grey, broad
  // old man with a famous sword" had stood under Garrick's name as "A grey" (returner-v3-1, P82; OR-12344).
  static role(note: string): string {
    const [first = '', ...rest] = Words.described(note).split(', ');
    return rest.length && Words.quality.test(first) ? `${first}, ${rest[0]!}` : first;
  }
  private static readonly quality = new RegExp(`^an? (?:${['big', 'small', 'little', 'tall', 'short', 'long', 'lean', 'thin',
    'fat', 'stout', 'broad', 'old', 'young', 'grey', 'white', 'black', 'brown', 'red', 'dark', 'pale', 'quiet', 'loud',
    'slow', 'quick', 'kind', 'hard', 'soft', 'sour', 'plain', 'neat', 'worn', 'bent', 'bald'].join('|')})$`, 'i');
  // The last thing done and the first thing that came of it, said as one, the act a sentence with its stop: where a
  // game is taken up again (EngineHost's recap), as every client tells it.
  static recalled(said: string, told: string): string {
    return `${said}${/[.!?]$/.test(said) ? '' : '.'} ${told}`.trim();
  }
  // Choices that differ in one part only (four words to press on a casket) are said once, the words apart: what they
  // share before and after, and each one's own part; nothing when they have too little in common to be worth it.
  static shared(labels: string[]): { lead: string; tail: string; parts: string[] } | undefined {
    if (labels.length < 3) { return undefined; }
    const words = labels.map(l => l.split(' ')), n = Math.min(...words.map(w => w.length));
    let a = 0, b = 0;
    while (a < n - 1 && words.every(w => w[a] === words[0]![a])) { a++; }
    while (b < n - 1 - a && words.every(w => w[w.length - 1 - b] === words[0]![words[0]!.length - 1 - b])) { b++; }
    const lead = words[0]!.slice(0, a).join(' '), tail = b ? words[0]!.slice(-b).join(' ') : '';
    if (lead.length + tail.length < 8) { return undefined; }
    return { lead, tail, parts: words.map(w => w.slice(a, w.length - b).join(' ')) };
  }
  // The one of somebody's names that says who they are: never what they are called by ("Brother Thurstan": Thurstan).
  static given(name: string): string {
    const names = name.split(' ');
    return names.length > 1 && this.styles.has(names[0]!) ? names[1]! : names[0]!;
  }
  private static readonly styles: ReadonlySet<string> = new Set(['Brother', 'Sister', 'Father', 'Mother', 'Old', 'Young',
    'Captain', 'Master', 'Mistress', 'Dame', 'Sir', 'Lady', 'Lord', 'Doctor', 'Dr.', 'Clerk']);
}
