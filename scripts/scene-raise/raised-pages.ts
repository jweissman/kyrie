import type { SceneNames } from 'kyr-lang';
import { KyrDeclarations as K, type Declaration } from './kyr-declarations';
import { RaisedActs } from './raised-acts';
import { RaisedSpeech } from './raised-speech';

// A declaration raised to a scene page's lines (scripts/scene-raise.ts), and the page it belongs to: talk to a SCENE
// with whoever it is with, an act to a SITUATION (with its speaker, if any), what a place shows to a SITUATION at that
// place, a rule to an EVENT, a person to a PERSON, an ending to an ENDING. Undefined where its shape is not one a page
// writes: it stays Kyr, fenced.
export interface RaisedPage { key: string; header: string; id: string; lines: string[]; kyr: number; spoken: number;
  passages: number; marks: Record<string, number> }
export class RaisedPages {
  // Every talk, act and observation keeps its stable id ([id …]): saves, replays, kept traces and the register key on
  // it, and the lowering would otherwise number it by its page (OR-7875).
  static raise(d: Declaration, names: SceneNames): RaisedPage | undefined {
    const flat = K.flat(d.text);
    // Words holding a star (`'I do the *Total Losses*,' he says.`) would close a script's *narration* early: kept Kyr.
    if ([...flat.matchAll(new RegExp(K.string, 'g'))].some(m => m[0].includes('*'))) { return undefined; }
    // A template's slot outside its words (an opening's `when not {held_lying}`) is filled before the Kyr is read: the
    // script would read it as a block. Kept Kyr.
    if (/\{\w+\}/.test(flat.replace(new RegExp(K.string, 'g'), '""'))) { return undefined; }
    switch (d.keyword) {
      case 'Topic': return this.topic(flat, names);
      case 'Action': return this.action(flat, names);
      case 'Rule': return this.rule(flat, names);
      case 'Observe': return this.observe(flat);
      case 'Person': return this.person(flat, names);
      case 'Thing': return this.thing(flat);
      case 'Ending': case 'Chapter': return this.ending(flat, names);
      default: return undefined;
    }
  }
  private static prose(text: string, names: SceneNames, page: RaisedPage): string[] {
    // Whom the page is with (its key's: talk:ysmay, act:ysmay, person:ysmay) is in view from its first line.
    const withWho = /^(?:talk|act|person):(\w+)$/.exec(page.key)?.[1];
    const { lines, spoken } = RaisedSpeech.lines(text, names, withWho);
    page.passages++; if (spoken) { page.spoken++; }
    // The speech convention's marks (OR-5634): each line it could not tag by itself, counted by what it needed.
    for (const l of lines.filter(x => /^[A-Z][A-Z' -]*[ (.]/.test(x))) {
      const mark = /\(CONT'D\)/.test(l) ? 'contd' : /\((?:says [^)]*|\w+ says?)\)/.test(l) ? 'retagged' : 'bare';
      page.marks[mark] = (page.marks[mark] ?? 0) + 1;
      if (/\(beat\)/.test(l)) { page.marks.beat = (page.marks.beat ?? 0) + 1; }
    }
    return lines;
  }
  private static page(key: string, header: string, id: string): RaisedPage {
    return { key, header, id, lines: [], kyr: 0, spoken: 0, passages: 0, marks: {} };
  }
  private static topic(flat: string, names: SceneNames): RaisedPage | undefined {
    const m = K.topic.exec(flat);
    if (!m) { return undefined; }
    const [, id, who, label, when, once, says, discuss] = m;
    const page = this.page(`talk:${who}`, `SCENE ${id!.replace(/_/g, '-')} with ${who}`, id!);
    const acts = RaisedActs.raise(discuss ?? '', 'actor', []);
    page.kyr += acts.kyr;
    const guards = [`[id ${id}]`, ...once ? [`[${once.trim()}]`] : [],
      ...RaisedPages.guards(K.conjuncts(when!.trim()), 'actor')];
    page.lines.push(['>', ...guards, this.label(K.unquote(label!))].join(' '), ...this.prose(K.unquote(says!), names, page),
      ...this.acts(acts.acts));
    return page;
  }
  // A condition's parts said as an author says them where a condition phrase reads each (data/rules/scene.mercy:
  // you know …, you hold …, … is …, … is at …, a flag of whoever acts), the rest kept as Kyr in one [when …].
  static guards(conds: readonly string[], who: string): string[] {
    const said: string[] = [], kyr: string[] = [];
    for (const c of conds.map(x => x.trim()).filter(x => x && x !== 'true')) {
      const not = /^not\s+(?!\()(.+)$/.exec(c), inner = not ? not[1]!.trim() : c;
      const text = RaisedPages.phrase(inner, who);
      if (text) { said.push(`[${not ? 'unless' : 'if'} ${text}]`); } else { kyr.push(c); }
    }
    return [...said, ...kyr.length ? [`[when ${kyr.join(' and ')}]`] : []];
  }
  private static phrase(c: string, who: string): string | undefined {
    const knows = new RegExp(`^knows\\(${who}, (\\w+)\\)$`).exec(c);
    if (knows) { return `you know ${knows[1]}`; }
    const holds = new RegExp(`^holding\\(${who}, (\\w+)\\)$`).exec(c);
    if (holds) { return `you hold ${holds[1]}`; }
    const state = /^state\((\w+), (\w+)\)$/.exec(c);
    if (state) { return `${state[1]} is ${state[2]}`; }
    const time = /^(day|hour)\(clock\) (==|<=|>=) (\d+)$/.exec(c);
    if (time) {
      const said: Record<string, string> = { 'day==': 'on day', 'day<=': 'by day', 'day>=': 'from day' };
      if (time[1] === 'hour') { return time[2] === '>=' ? `from ${time[3]} o'clock` : undefined; }
      return said[`day${time[2]}`] && `${said[`day${time[2]}`]} ${time[3]}`;
    }
    const at = /^at\((\w+), (\w+)\)$/.exec(c);
    if (at && at[1] === who && at[2] !== 'site') { return `you are at ${at[2]}`; }
    if (at && at[2] !== 'site' && at[1] !== who) { return `${at[1]} is at ${at[2]}`; }
    const flag = new RegExp(`^(\\w+)\\(${who}\\)$`).exec(c);
    return flag && !['able', 'company', 'dark'].includes(flag[1]!) ? flag[1] : undefined;
  }
  // A label written bare, or in quotes where it holds what would end a bare one.
  // A time written as an author says it: (an hour), (2 hours), (40 minutes); a bare Time n stays (time n).
  static duration(n: number, unit?: string): string {
    if (!unit) { return `(time ${n})`; }
    const minutes = unit.startsWith('hour') ? n * 60 : n;
    return minutes === 60 ? '(an hour)' : minutes % 60 === 0 ? `(${minutes / 60} hours)` : `(${minutes} minutes)`;
  }
  private static label(text: string): string { return /[:(*]|->/.test(text) ? `"${text}"` : text; }
  private static acts(acts: readonly string[]): string[] { return acts.length ? [acts.join(' ')] : []; }
  private static readonly known = new RegExp(String.raw`^(Speaker \w+\.|Requires .+\.|Resolve check\(actor, \w+, dc_\w+\)\.`
    + String.raw`|Time \d+( minutes?| hours?)?\.|On (success|failure) \{.*\}|Result "|Otherwise ")`);
  private static get(parts: readonly string[], re: RegExp): RegExpExecArray | undefined {
    return parts.map(p => re.exec(p)).find(Boolean) ?? undefined;
  }
  private static action(flat: string, names: SceneNames): RaisedPage | undefined {
    const m = K.action.exec(flat);
    if (!m) { return undefined; }
    const parts = K.sentences(m[3]!);
    if (parts.some(p => !this.known.test(p)) || parts.filter(p => p.startsWith('Result')).length > 1) { return undefined; }
    const get = this.get.bind(this, parts);
    const speaker = get(/^Speaker (\w+)\.$/)?.[1], requires = K.conjuncts(get(/^Requires (.+)\.$/)?.[1] ?? '');
    // An act of one place (actor and site) or of anywhere the company stands (actor alone): a page's act is the
    // first, its site where the actor stands, so the second's own places are guards on it.
    const sited = flat.includes('(actor: group, site: place)');
    const prefix = ['able(actor)', 'company(actor)', ...sited ? ['at(actor, site)'] : [],
      ...sited && speaker ? [`at(${speaker}, site)`] : []];
    if (prefix.some((p, i) => requires[i] !== p)) { return undefined; }
    const rest = requires.slice(prefix.length);
    const success = RaisedActs.raise(get(/^On success \{(.*)\}$/)?.[1] ?? '', 'actor', rest);
    const failure = RaisedActs.raise(get(/^On failure \{(.*)\}$/)?.[1] ?? '', 'actor', []);
    const guard = rest.filter(r => !success.needs.includes(r));
    const check = get(/^Resolve check\(actor, (\w+), dc_(\w+)\)\.$/), time = get(/^Time (\d+)( minutes?| hours?)?\.$/);
    const header = `SITUATION ${m[1]!.replace(/_/g, '-')}${speaker ? ` with ${speaker}` : ''}`;
    const page = this.page(`act:${speaker ?? ''}`, header, m[1]!);
    page.kyr += success.kyr + failure.kyr;
    const result = get(/^Result ("(?:[^"\\]|\\.)*")\.$/)?.[1];
    const otherwise = get(/^Otherwise ("(?:[^"\\]|\\.)*")\.$/)?.[1];
    page.lines.push(`> [id ${m[1]}]${guard.length ? ` ${RaisedPages.guards(guard, 'actor').join(' ')}` : ''}`
      + ` ${this.label(K.unquote(m[2]!))}`,
      ...result ? this.prose(K.unquote(result), names, page) : [],
      ...this.acts([...this.timed(parts, check ? `(check ${check[1]} ${check[2]})` : undefined,
        time ? RaisedPages.duration(Number(time[1]), time[2]?.trim()) : undefined), ...success.acts]),
      ...otherwise || failure.acts.length ? ['OTHERWISE:', ...otherwise ? this.prose(K.unquote(otherwise), names, page) : [],
        ...this.acts(failure.acts)] : []);
    return page;
  }
  // A check and the time an act takes, in the order the act wrote them (Time 20. Resolve check …: the time passes
  // first, and what the hour opens or shuts is read after it).
  private static timed(parts: readonly string[], check?: string, time?: string): string[] {
    const timeFirst = parts.findIndex(p => p.startsWith('Time ')) < parts.findIndex(p => p.startsWith('Resolve '));
    return (timeFirst ? [time, check] : [check, time]).filter((x): x is string => !!x);
  }
  private static rule(flat: string, names: SceneNames): RaisedPage | undefined {
    const m = K.rule.exec(flat);
    if (!m || /\bteaches\b/.test(K.head(flat).replace(new RegExp(K.string, 'g'), '""'))) { return undefined; }
    const [, id, heard, when, once, says, effects] = m;
    const acts = RaisedActs.raise(effects ?? '', 'party', []);
    const page = this.page(`event:${id}`, `EVENT ${id}${heard ?? ''}${once ? ' once' : ''} when ${when!.trim()}`, id!);
    page.kyr += acts.kyr;
    page.lines.push(...says ? this.prose(K.unquote(says), names, page) : [], ...this.acts(acts.acts));
    return page;
  }
  private static observe(flat: string): RaisedPage | undefined {
    const m = K.observe.exec(flat);
    if (!m) { return undefined; }
    const [, id, place, as, by, when, text] = m;
    const page = this.page(`seen:${place}`, `SITUATION ${id!.replace(/_/g, '-')} at ${place}`, id!);
    const guards = [`[id ${id}]`, ...RaisedPages.guards(K.conjuncts(when!.trim()), 'party'), ...as ? [`[as ${as.trim().slice(3)}]`] : [], ...by ? [`[by ${by.trim().slice(3)}]`] : []];
    page.passages++;
    page.lines.push(`${guards.join(' ')} *${K.unquote(text!)}*`);
    return page;
  }
  private static readonly sections: Record<string, string> = { 'Greets again': 'AGAIN:', Greets: 'GREETS:',
    Farewell: 'FAREWELL:', Arrives: 'ARRIVES:', Comes: 'COMES:', Joins: 'JOINS:', Leaves: 'LEAVES:', Warns: 'WARNS:',
    Pleads: 'PLEADS:' };
  private static readonly said = 'Greets again|Greets|Farewell|Arrives|Comes|Joins|Leaves|Warns|Pleads';
  private static person(flat: string, names: SceneNames): RaisedPage | undefined {
    const m = K.person.exec(flat);
    if (!m) { return undefined; }
    const page = this.page(`person:${m[1]}`, `PERSON ${m[1]}: ${this.named(m[2]!)}, ${m[3]}`, m[1]!);
    const parts: string[] = [], said: string[] = [];
    for (const p of K.sentences(m[4]!)) {
      const w = new RegExp(String.raw`^(${RaisedPages.said}) (${K.string})\.$`).exec(p);
      if (w) {
        said.push(...w[1] === 'Greets' && !said.length ? [] : [this.sections[w[1]!]!], ...this.prose(K.unquote(w[2]!), names, page));
      } else { parts.push(p); page.kyr++; }
    }
    page.lines.push(...this.wrapped(parts), ...said);
    return page;
  }
  // A thing to its page (OR-5633): each state a line of prose under its name in capitals, its flags in parentheses;
  // its other parts (a change, a wonder) its Kyr, as written. Kept whole where a state's name or words would not read
  // back as a state's line (a figure in its name; a parenthesis, a star or a link in its words).
  private static thing(flat: string): RaisedPage | undefined {
    const m = K.thing.exec(flat);
    if (!m) { return undefined; }
    const page = this.page(`thing:${m[1]}`, `THING ${m[1]}: ${this.named(m[2]!)}, ${m[3]}`, m[1]!);
    for (const p of K.sentences(m[4]!)) {
      const s = new RegExp(String.raw`^State ([a-z_]+)((?: (?:blocking|dangerous|closed))*) (${K.string})\.$`).exec(p);
      if (s && /[()*]|->/.test(K.unquote(s[3]!))) { return undefined; }
      if (s) {
        page.lines.push(`${s[1]!.toUpperCase().replace(/_/g, '-')}${s[2]!.trim().split(/\s+/).filter(Boolean)
          .map(f => ` (${f})`).join('')}. ${K.unquote(s[3]!)}`);
      } else if (/^State\b/.test(p)) { return undefined; } else { page.lines.push(p); page.kyr++; }
    }
    return page;
  }
  // A person's or thing's name, bare; quoted where it holds a comma, which would end a bare one (OR-7827).
  private static named(quoted: string): string { return K.unquote(quoted).includes(',') ? quoted : K.unquote(quoted); }
  private static wrapped(parts: readonly string[]): string[] {
    const out: string[] = [];
    for (const p of parts) {
      if (out.length && out.at(-1)!.length + p.length < 110) { out[out.length - 1] += ` ${p}`; } else { out.push(p); }
    }
    return out;
  }
  private static ending(flat: string, names: SceneNames): RaisedPage | undefined {
    const m = K.ending.exec(flat);
    if (!m) { return undefined; }
    const page = this.page(`ending:${m[2]}`, `${m[1]!.toUpperCase()} ${m[2]}: ${K.unquote(m[3]!)} when ${m[4]!.trim()}`, m[2]!);
    page.lines.push(...this.prose(K.unquote(m[5]!), names, page));
    return page;
  }
}
