import type { Screen } from './screen-types';
import { Typography } from './typography';
import { Words } from './words';

// The aim as a client says it at rest, one rule for the page and the terminal: the aim followed, said as followed;
// with none followed, the company's own errand (or the first aim held), offered to follow by its title, and never
// followed for the player (the owner, 12 November: gold comes only with Follow this); else what the glance says of
// it. Not before anything is done if it is the followed one (the opening has just told it).
export interface Said { text: string; followed: boolean; offered?: string }
export class AimSaid {
  // Where told words link to the aim followed: the page's own aside, opened with it lit (EncyclopediaOverlay.caught).
  static readonly link = '#your-aim';
  static of(screen: Screen, glanced?: string): Said | undefined {
    const followed = screen.elapsed ? screen.aims?.find(a => a.followed)?.text : undefined;
    const held = screen.aims?.some(a => a.followed);
    const offered = held ? undefined : screen.aims?.find(a => a.own) ?? screen.aims?.[0];
    if (followed) { return { text: followed, followed: true }; }
    if (offered) { return { text: this.title(offered.text), followed: false, offered: offered.id }; }
    return glanced ? { text: glanced, followed: false } : undefined;
  }
  // The aim followed, as the resting scene keeps it in view (OR-8140): its title, and how far along it is where its
  // parts are counted ("Free the miller · 1 of 3 done"), from the aim's own parts (ProcessView.parts), never its words.
  static resting(screen: Screen): string | undefined {
    const followed = screen.aims?.find(a => a.followed);
    if (!followed) { return undefined; }
    const parts = followed.parts ?? [], done = parts.filter(p => p.done).length;
    return `${this.short(followed.text)}${parts.length > 1 ? ` · ${done} of ${parts.length} done` : ''}`;
  }
  // The aim followed where there is room for its words (the party's aside, DR-382): its first sentences, as many as
  // room holds, the same with whom and where they name linked (linked: AimNamed), and how far along it is, where its
  // parts are counted.
  static roomy(screen: Screen, room = 130): { text: string; linked?: string; parts?: string } | undefined {
    const followed = screen.aims?.find(a => a.followed);
    if (!followed) { return undefined; }
    const parts = followed.parts ?? [], [first = '', ...rest] = this.sentences(followed.text);
    let text = first, n = 1;
    for (const s of rest) { if (`${text} ${s}`.length > room) { break; } text = `${text} ${s}`; n++; }
    const linked = followed.linked && this.sentences(followed.linked).slice(0, n).join(' ');
    const same = !!linked && linked !== text && Typography.plain(linked) === Typography.plain(text);
    return { text, ...same ? { linked } : {},
      ...parts.length > 1 ? { parts: `${parts.filter(p => p.done).length} of ${parts.length} done` } : {} };
  }
  // What pulls next, once an aim has ended (Succession): an aim held and never taken up is said as one held, for bare
  // under "Your aim is met." it had read as the company's own (OR-13016).
  static pulls(next: { text: string; aim?: string }): string {
    return next.aim ? `An aim you hold: ${next.text}` : Words.upper(next.text);
  }
  static sentences(text: string): string[] { return text.split(/(?<=[.!?])\s+/); }
  // Why the aim waits, in short, for a page after the one that told it whole: its first sentence, and of one that names
  // what stands in the way and then what is wanted ("What is left of the barrow lies past more than you can take as you
  // stand: more hands, or more seasoning, first."), what is wanted alone.
  static waiting(why: string): string {
    const [first = why] = this.sentences(why), at = first.indexOf(': ');
    return at < 0 || first.startsWith(this.waits) ? first : `${this.waits}${first.slice(at + 2)}`;
  }
  private static readonly waits = 'Your aim waits: ';
  // An aim by its first clause, as a title: what the aim is, before what it says of it. A comma or a point within a
  // number ends no clause ("Follow your aim to keep 9", of 9,000 coin: OR-12953).
  static title(aim: string): string {
    return /^(?:[^,;:.!?]|(?<=\d)[,.:](?=\d))+/.exec(aim)?.[0]?.trim() ?? aim;
  }
  // An aim as a row's words: its title, cut where a clause joins before the row would cut it mid-word (M22's second
  // review, OR-45: "Follow: Your father went out by the road between Mistshaw and …").
  // An aim that says what to do and, last, for whom or what ("Look along the road between Mistshaw and Millholm for
  // your father") is said by those two, its way between left to the aim itself ("Look for your father"): cut at the
  // first joint it had read as following a road (the owner, 17 November, OR-72).
  static short(aim: string, room = AimSaid.room): string {
    const title = AimSaid.title(aim);
    if (title.length <= room) { return title; }
    // Nor out of a question it asks: "Ask the Rector of Fendley why she has sent out for a stranger" had read "Ask for
    // a stranger" (The Bumping at Fendley's friction).
    const asked = / (?:how|what|who|where|whether|why) /.exec(title)?.index ?? Infinity;
    const sought = / for ((?:your|his|her|their|the|a|an) [^,;]+)$/.exec(title.slice(0, asked));
    // Only where it begins with what to do: an aim that says how things stand ("The toll-boy is in the lockup for a
    // toll he says he paid") had read "The for a toll he says he paid" (the atlas census, AT-01).
    // How things stand is never cut at its first joint, which begins what it says of whatever it is about: "The old
    // stones lie" says another thing than where they lie (OR-12953). Whoever has no room for it ends it in an ellipsis.
    const verb = title.split(' ')[0]!, does = this.doing(title);
    if (sought && does && `${verb} for ${sought[1]}`.length <= room) { return `${verb} for ${sought[1]}`; }
    // Never inside a question it has begun: "Find out why the survey outpost on Tethys IV went silent" had read "…why
    // the survey outpost" (the owner's Tethys, 15 December). Cut before its word, or not at all.
    const joints = [...title.matchAll(AimSaid.joints)].slice(does ? 0 : 1)
      .map(m => m.index!).filter(i => i >= 12 && i <= room && i <= asked);
    return joints.length ? title.slice(0, joints.at(-1)) : title;
  }
  static readonly room = 40;
  // The aim as an act, for the row that takes it up (HeldActs.follow): an aim's row is said by what to do, never by
  // how things stand. "Your sister went into the fallen stones" had stood as a row beside the way there, a statement
  // where an act belongs (OR-6900). Its first sentence where that leads with what to do; else a later one that does,
  // its "there" said as the place the aim is about (there: that place's name, where the company knows it), and none
  // that leans on the sentence before ("it", "them") in the words the row has room for; else none, and the row is said
  // by taking it up (HeldActs).
  static act(aim: string, there?: string): string | undefined {
    const sentences = aim.split(/(?<=[.!?])\s+/).map(x => x.trim()).filter(Boolean);
    if (sentences[0] && this.doing(sentences[0])) { return this.short(aim); }
    return sentences.slice(1).filter(x => this.doing(x))
      .map(x => this.short(there ? this.placed(x, there) : x))
      .find(x => !/\b(?:there|it|them)\b/i.test(x));
  }
  // A sentence with its "there" said as the place: gone to, or searched, and else what is done at it. The brothers'
  // letter given, the first row on the green had been "Resolve to find what is written the stair under the fallen
  // stones of who made the place" (OR-13405).
  private static placed(sentence: string, there: string): string {
    return sentence.replace(/(\S+) there\b/, (_, before: string) =>
      `${before} ${AimSaid.towards[before.toLowerCase()] ?? 'at '}${there}`);
  }
  private static readonly towards: Readonly<Record<string, string>> =
    { search: '', from: '', in: '', go: 'to ', come: 'to ', get: 'to ', return: 'to ', back: 'to ', out: 'to ', up: 'to ',
      down: 'to ' };
  // The aim as it is told in the line that says what is followed now (AimMet): its first clause, and where that says
  // how things stand, what the aim says to do with it. "Your aim now: The Lull opens one day in seven." had been the
  // whole of it, a thing known (OR-11695). What it bids next may lean on its first sentence where that is told whole
  // before it: "Your aim now: You have the bell." had left out "Take it to Aiden" (careful-reader-v3-13, P113;
  // OR-12764).
  static told(aim: string): string {
    const title = this.title(aim), next = aim.startsWith(`${title}. `) ? aim.slice(title.length + 2) : '';
    const act = this.doing(aim) ? undefined : this.doing(next) ? this.short(next) : this.act(aim);
    return `${title}.${act ? ` ${act}.` : ''}`;
  }
  // Whether a sentence leads with what to do: its first word one of the verbs an aim bids by. A closed list, as the
  // articles are: a name leads as a verb does ("Linnet Pennard is in labour", "Slay Avarrax"), and an aim whose verb
  // is not known is said by taking it up, never by its words as a statement.
  static doing(sentence: string): boolean {
    return AimSaid.verbs.has(sentence.split(/\s+/)[0]!.toLowerCase());
  }
  static readonly verbs = new Set(['answer', 'ask', 'be', 'beg', 'bring', 'burn', 'buy', 'call', 'carry', 'catch',
    'claim', 'clear', 'climb', 'come', 'cross', 'cut', 'deal', 'decide', 'defend', 'deliver', 'dig', 'do', 'draw', 'drive',
    'earn', 'escape', 'feed', 'fetch', 'find', 'follow', 'free', 'get', 'give', 'go', 'guard', 'have', 'hear', 'help',
    'hire', 'hold', 'hunt', 'investigate', 'join', 'keep', 'kill', 'lay', 'lead', 'learn', 'leave', 'lie', 'lift',
    'light', 'listen', 'look', 'make', 'meet', 'mend', 'move', 'open', 'pay', 'pick', 'play', 'plead', 'prise',
    'protect', 'prove', 'put', 'quiet', 'reach', 'read', 'recover', 'rescue', 'rest', 'return', 'ride', 'ring', 'run',
    'save', 'search', 'see', 'seek', 'sell', 'send', 'set', 'settle', 'show', 'shut', 'slay', 'sleep', 'smoke',
    'spare', 'speak', 'spring', 'stand', 'stay', 'steal', 'stop', 'swim', 'take', 'talk', 'taste', 'tell', 'test',
    'throw', 'track', 'turn', 'visit', 'wait', 'wake', 'walk', 'warn', 'watch', 'win', 'work', 'write']);
  // Where a clause joins: a preposition, or a question's word ("Ask at the customs-house how many head …").
  static readonly joints =
    / (?:between|with|by|from|to|and|for|at|in|on|under|over|past|toward|how|what|who|where|whether|why) /g;
}
