import type { SceneNames } from 'kyr-lang';
import { KyrDeclarations as K, type Declaration } from './kyr-declarations';
import { RaisedActs } from './raised-acts';
import { RaisedSpeech } from './raised-speech';

// A declaration raised to a scene page's lines (scripts/scene-raise.ts), and the page it belongs to: talk to a SCENE
// with whoever it is with, an act to a SITUATION (with its speaker, if any), what a place shows to a SITUATION at that
// place, a rule to an EVENT, a person to a PERSON, an ending to an ENDING. Undefined where its shape is not one a page
// writes: it stays Kyr, fenced.
// joins: the key of a set's page (`set:quay`) whose lines these are where the file has it (a way out, a sight);
// alone: whether, with no such page, they stay Kyr (a way) rather than a page of their own (a sight's SITUATION).
export interface RaisedPage { key: string; header: string; id: string; lines: string[]; kyr: number; spoken: number;
  passages: number; marks: Record<string, number>; joins?: string; alone?: boolean }
export class RaisedPages {
  // kept: the ids of acts something outside the module names (another module, a spec), kept as they were.
  static raise(d: Declaration, names: SceneNames, kept: ReadonlySet<string>): RaisedPage | undefined {
    const flat = K.flat(d.text);
    switch (d.keyword) {
      case 'Topic': return this.topic(flat, names, kept);
      case 'Action': return this.action(flat, names, kept);
      case 'Rule': return this.rule(flat, names);
      case 'Observe': return this.observe(flat);
      case 'Place': return this.place(flat);
      case 'Passage': return this.passage(flat);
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
  private static topic(flat: string, names: SceneNames, kept: ReadonlySet<string>): RaisedPage | undefined {
    const m = K.topic.exec(flat);
    if (!m) { return undefined; }
    const [, id, who, label, when, once, says, discuss] = m;
    const page = this.page(`talk:${who}`, `SCENE ${id!.replace(/_/g, '-')} with ${who}`, id!);
    const acts = RaisedActs.raise(discuss ?? '', 'actor', []);
    page.kyr += acts.kyr;
    const guards = [...kept.has(id!) ? [`[id ${id}]`] : [], ...once ? ['[once]'] : [],
      ...when!.trim() !== 'true' ? [`[when ${when!.trim()}]`] : []];
    page.lines.push(['>', ...guards, this.label(K.unquote(label!))].join(' '), ...this.prose(K.unquote(says!), names, page),
      ...this.acts(acts.acts));
    return page;
  }
  // A label written bare, or in quotes where it holds what would end a bare one.
  private static label(text: string): string { return /[:(*]|->/.test(text) ? `"${text}"` : text; }
  private static acts(acts: readonly string[]): string[] { return acts.length ? [acts.join(' ')] : []; }
  private static readonly known = new RegExp(String.raw`^(Speaker \w+\.|Requires .+\.|Resolve check\(actor, \w+, dc_\w+\)\.`
    + String.raw`|Time \d+( minutes?| hours?)?\.|On (success|failure) \{.*\}|Result "|Otherwise ")`);
  private static get(parts: readonly string[], re: RegExp): RegExpExecArray | undefined {
    return parts.map(p => re.exec(p)).find(Boolean) ?? undefined;
  }
  private static action(flat: string, names: SceneNames, kept: ReadonlySet<string>): RaisedPage | undefined {
    const m = K.action.exec(flat);
    if (!m) { return undefined; }
    const [, id, params, label, written, body] = m, parts = K.sentences(body!);
    // An act not sited (`(actor: group)`, 177 of the corpus's) whose first conditions are able(actor) and at(actor,
    // <place>) is raised as the act at that place, sited (ActPlace): it gains site and company(actor), which hold
    // wherever the company acts there.
    const unsited = params === '(actor: group)' && !written
      ? /^Requires able\(actor\) and at\(actor, (\w+)\)(?: and (.+))?\.$/.exec(parts.find(p => p.startsWith('Requires')) ?? '')
      : undefined;
    if (params === '(actor: group)' && !unsited) { return undefined; }
    if (unsited) { parts.splice(parts.findIndex(p => p.startsWith('Requires')), 1, ...unsited[2] ? [`Requires ${unsited[2]}.`] : []); }
    const place = written ?? unsited?.[1];
    if ((!params && !place) || parts.some(p => !this.known.test(p))
      || parts.filter(p => p.startsWith('Result')).length > 1) { return undefined; }
    const get = this.get.bind(this, parts);
    const speaker = get(/^Speaker (\w+)\.$/)?.[1], requires = K.conjuncts(get(/^Requires (.+)\.$/)?.[1] ?? '');
    // An act at a place (`at weir`) has its guard said by its place (ActPlace); written out, its first conjuncts.
    if (place && speaker) { return undefined; }
    const prefix = place ? [] : ['able(actor)', 'company(actor)', 'at(actor, site)', ...speaker ? [`at(${speaker}, site)`] : []];
    if (prefix.some((p, i) => requires[i] !== p)) { return undefined; }
    const rest = requires.slice(prefix.length).filter(Boolean);
    const success = RaisedActs.raise(get(/^On success \{(.*)\}$/)?.[1] ?? '', 'actor', rest);
    const failure = RaisedActs.raise(get(/^On failure \{(.*)\}$/)?.[1] ?? '', 'actor', []);
    const guard = rest.filter(r => !success.needs.includes(r));
    const check = get(/^Resolve check\(actor, (\w+), dc_(\w+)\)\.$/);
    const time = get(/^Time (\d+(?: minutes?| hours?)?)\.$/);
    const header = `SITUATION ${id!.replace(/_/g, '-')}${speaker ? ` with ${speaker}` : place ? ` at ${place}` : ''}`;
    const page = this.page(`act:${speaker ?? ''}${place ? `@${place}` : ''}`, header, id!);
    page.kyr += success.kyr + failure.kyr;
    const result = get(/^Result ("(?:[^"\\]|\\.)*")\.$/)?.[1];
    const otherwise = get(/^Otherwise ("(?:[^"\\]|\\.)*")\.$/)?.[1];
    page.lines.push(`>${kept.has(id!) ? ` [id ${id}]` : ''}${guard.length ? ` [when ${guard.join(' and ')}]` : ''}`
      + ` ${this.label(K.unquote(label!))}`,
      ...result ? this.prose(K.unquote(result), names, page) : [],
      ...this.acts([...check ? [`(check ${check[1]} ${check[2]})`] : [], ...time ? [`(time ${time[1]})`] : [], ...success.acts]),
      ...otherwise || failure.acts.length ? ['OTHERWISE:', ...otherwise ? this.prose(K.unquote(otherwise), names, page) : [],
        ...this.acts(failure.acts)] : []);
    return page;
  }
  private static rule(flat: string, names: SceneNames): RaisedPage | undefined {
    const m = K.rule.exec(flat);
    if (!m || /\bteaches\b/.test(flat.slice(0, flat.indexOf('{')))) { return undefined; }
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
    page.joins = `set:${place}`;
    const guards = [`[when ${when!.trim()}]`, ...as ? [`[as ${as.trim().slice(3)}]`] : [], ...by ? [`[by ${by.trim().slice(3)}]`] : []];
    page.passages++;
    page.lines.push(`${guards.join(' ')} *${K.unquote(text!)}*`);
    return page;
  }
  // A place (OR-5840): a SET page, what it is after its name as Kyr writes it.
  private static place(flat: string): RaisedPage | undefined {
    const m = new RegExp(String.raw`^Place (\w+) (${K.string}) is ([^{"]+?)\.$`).exec(flat);
    if (!m) { return undefined; }
    const name = K.unquote(m[2]!);
    return this.page(`set:${m[1]}`, `SET ${m[1]}: ${name.includes(',') ? m[2] : name}, ${m[3]}`, m[1]!);
  }
  // A way between two places: an EXIT line on the first's SET page, where the file has one.
  private static passage(flat: string): RaisedPage | undefined {
    const m = new RegExp(String.raw`^Passage (\w+) (${K.string}) is (\w+) between (\w+) and (\w+)([^{"]*)\.$`).exec(flat);
    if (!m) { return undefined; }
    const name = K.unquote(m[2]!), page = this.page(`exit:${m[1]}`, '', m[1]!);
    page.lines.push(`EXIT ${m[1]}: ${name.includes(',') ? m[2] : name}, ${m[3]} to ${m[5]}${m[6]!.trimEnd()}`);
    page.joins = `set:${m[4]}`; page.alone = false;
    return page;
  }
  private static readonly sections: Record<string, string> = { 'Greets again': 'AGAIN:', Greets: 'GREETS:',
    Farewell: 'FAREWELL:', Arrives: 'ARRIVES:', Comes: 'COMES:', Joins: 'JOINS:', Leaves: 'LEAVES:' };
  private static person(flat: string, names: SceneNames): RaisedPage | undefined {
    const m = K.person.exec(flat);
    if (!m) { return undefined; }
    const page = this.page(`person:${m[1]}`, `PERSON ${m[1]}: ${K.unquote(m[2]!)}, ${m[3]}`, m[1]!);
    const parts: string[] = [], said: string[] = [];
    for (const p of K.sentences(m[4]!)) {
      const w = /^(Greets again|Greets|Farewell|Arrives|Comes|Joins|Leaves) ("(?:[^"\\]|\\.)*")\.$/.exec(p);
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
    const page = this.page(`thing:${m[1]}`, `THING ${m[1]}: ${K.unquote(m[2]!)}, ${m[3]}`, m[1]!);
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
