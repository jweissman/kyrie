import { ModuleWriter } from './module-writer';
import { SceneActs, type Lowered, type SceneWhere } from './scene-acts';
import type { SceneActNames } from './scene-act-names';
import { StatementsInPlace } from './statements-in-place';
import { SceneConditions } from './scene-conditions';
import { PersonFields } from './person-fields';
import { SceneEndings } from './scene-endings';
import { SceneHeads, type Head } from './scene-heads';
import { SceneLinks, type ShutPage } from './scene-links';
import { SceneNames } from './scene-names';
import { SceneTold } from './scene-told';
import type { Beat, ScenePage } from './scene-types';
import { SceneValues } from './scene-values';
import { DeclaredLines } from './declared-lines';
import type { Change } from './module';

// Each kind of page lowered to World Kyr (SceneLowering):
//   SITUATION  a predicament (its prose an Observe where it holds) and its choices, each an Action whose words are
//              its Result, its acts its success; OTHERWISE: what is told and done on a failed check.
//   SCENE      talk. With `>` choices, each a Topic with whoever the page is with; without, the script's own turns:
//              its opening told as a rule, each PROTAGONIST line a Topic offered after the turn before it, in order.
//   EVENT      a Rule: what is told, and done, when its condition holds.
//   PERSON     a Person: its Kyr parts as written, its first lines its greeting, AGAIN:, FAREWELL: and the rest each
//              their own words.
//   ENDING     an Ending (CHAPTER a Chapter): its title after the id, its condition, and what it tells.
// A `-> id` link opens that page (its `_open` flag: SceneLinks); `after <id>` waits on a page played (its `_done`
// flag).
export interface PageWhere extends SceneWhere {
  // What is written, and the script's line each declaration came from (a fence's, line by line): SceneMap.
  front: Record<string, string>; out: string[]; from: { line: number; fence?: boolean }[];
  open: ReadonlySet<string>; done: ReadonlySet<string>;
  // The file's pages in order, by their Kyr names: where `-> next` leads (SceneOptions).
  order?: string[];
  // Each page's condition, as its head says it, where it does; and the pages a choice may leave shut (SceneLinks).
  heads?: Map<string, string>; shut: ShutPage[];
  // What its choices are called where the script gives them no name.
  acts: SceneActNames;
  // The script's counters (front matter `carries: 3 matches`), by the thing counted (match).
  counters?: Map<string, { measure: string; count: number }>;
  counts: { inline: number };
  // Where each act lowered was written (its id in the module, the file and line of its choice or turn).
  origins: Record<string, { file: string; line: number }>;
}
type Choice = Extract<Beat, { kind: 'choice' }>;
type Chosen = { choice: Choice; beats: Beat[] };
export class ScenePages {
  static lower(page: ScenePage, at: PageWhere): void {
    const head = SceneHeads.read(page, at.front, at), id = SceneNames.ident(page.id);
    const where: PageWhere = { ...at, page: id, here: head.at,
      with: page.kind === 'PERSON' ? page.id : head.with };
    switch (page.kind) {
      case 'SITUATION': return this.situation(page, head, where);
      case 'SCENE': return page.beats.some(b => b.kind === 'choice') ? this.talk(page, head, where)
        : this.turns(page, head, where);
      case 'EVENT': return this.event(page, head, where);
      case 'PERSON': return this.person(page, head, where);
      case 'THING': return this.thing(page, where);
      case 'ENDING': case 'CHAPTER': return this.ending(page, head, where);
      default: throw new Error(`${at.file}:${page.line}: ${page.kind} pages are not read yet (SCENE, SITUATION, EVENT, PERSON)`);
    }
  }
  // A declaration written, with the script's line it came from: the line every diagnostic of it is said at.
  static emit(at: PageWhere, line: number, kyr: string): void {
    at.out.push(kyr); at.from.push({ line });
    // Named by its Kyr, where it is a value (SceneValues): its line's twin (DeclaredLines.text).
    const id = /^(?:Relation|Measure|Action|Topic|Observe|Rule|Ending|Chapter|Person|Thing)\s+(\w+)/
      .exec(DeclaredLines.text(kyr))?.[1];
    if (id && !at.origins[id]) { at.origins[id] = { file: at.file, line }; }
  }
  // The page's condition, for the company (party) or whoever acts (actor).
  static conditions(head: Head, at: PageWhere, who: string): string[] {
    const said = (head.said ?? []).map(c => {
      const read = SceneActs.condition(c.text, { ...at, who }) ?? (SceneHeads.reads(c.text) ? c.text : undefined);
      if (!read) {
        throw new Error(`${at.file}:${c.line}: [${c.word} ${c.text}]: no condition phrase reads it, and it is not Kyr `
          + '(data/rules/scene.mercy: a Phrase with a need and no act)');
      }
      return c.word === 'unless' ? `not (${read})` : read;
    });
    return [...head.when.map(w => SceneHeads.glossary ? w.replace(/\byou\b/g, who) : w), ...said, ...head.after.map(a => `${SceneLinks.flag(a, at.front)}_done(${who})`),
      ...at.open.has(at.page) ? [`${at.page}_open(${who})`] : []];
  }
  private static quoted(text: string): string { return JSON.stringify(text); }
  // A choice's beats: the line's own (its told words and directions) and those after it, to the next choice.
  private static choices(page: ScenePage): Chosen[] {
    const out: Chosen[] = [];
    for (const b of page.beats) {
      if (b.kind === 'choice') {
        const told = b.told.charAt(0).toUpperCase() + b.told.slice(1);
        const own: Beat[] = [...told ? [{ kind: 'plain' as const, text: told, guards: [], line: b.line }] : [],
          ...b.directions.map(d => ({ kind: 'narration' as const, text: d, guards: [], acts: [], line: b.line })),
          { kind: 'acts', acts: b.acts, line: b.line }];
        out.push({ choice: b, beats: own });
      } else if (out.length) { out.at(-1)!.beats.push(b); }
    }
    return out;
  }
  // Two choices of one page whose bare labels are cut alike at a colon (`> Proclaim: the masks are off`): one row, the
  // second never to be pressed, what followed the colon told when it was taken (OR-12776). Refused at the second.
  private static distinct(page: ScenePage, file: string): void {
    const seen = new Map<string, Choice>();
    for (const { choice } of this.choices(page)) {
      const first = seen.get(choice.label);
      if (first && first.told && choice.told && first.told !== choice.told) {
        throw new Error(`${file}:${choice.line}: ${choice.label}: a second choice of this label (the first at line `
          + `${first.line}); a bare label ends at its colon, and what follows is told as it is taken (put the whole in `
          + `quotes, > "${choice.label}: ${choice.told}", or what is told on a line under it)`);
      }
      seen.set(choice.label, choice);
    }
  }
  private static before(page: ScenePage): Beat[] {
    const i = page.beats.findIndex(b => b.kind === 'choice');
    return i < 0 ? page.beats : page.beats.slice(0, i);
  }
  // A choice's beats cut at OTHERWISE: (what a failed check tells and does), and what it opens and closes.
  private static outcome(beats: readonly Beat[], at: PageWhere, link?: string) {
    this.unguarded(beats, at);
    const cut = beats.findIndex(b => b.kind === 'transition' && b.word === 'OTHERWISE:');
    const won = cut < 0 ? beats : beats.slice(0, cut), lost = cut < 0 ? [] : beats.slice(cut + 1);
    const told = SceneTold.told(won, at), failed = SceneTold.told(lost, at);
    const acts = SceneActs.lower(told.acts, at, told.text), worse = SceneActs.lower(failed.acts, at, failed.text);
    const lowered = acts.statements.length;
    this.transitions(won, at, acts.statements, acts.parts);
    const opens = [...SceneLinks.writes(link, at, at.who),
      ...at.done.has(at.page) ? [`Assert ${at.page}_done(${at.who}).`] : []];
    at.counts.inline += acts.kyr + worse.kyr;
    const success = [...told.moves, ...acts.statements, ...opens];
    return { told, failed, acts, worse, success, failure: [...failed.moves, ...worse.statements],
      changes: ScenePages.changed(told.moves, acts.statements.length === lowered ? acts.changes : undefined, opens),
      failures: ScenePages.changed(failed.moves, worse.changes, []) };
  }
  // What a choice does as the parser's own changes (OR-8393): its moves and its pages opened, facts, and its acts'
  // changes; none where any of it is not (an author's Kyr in place, a cut to a place).
  private static changed(moves: readonly string[], acts: Change[] | undefined, opens: readonly string[])
    : Change[] | undefined {
    const before = moves.map(l => SceneValues.fact(l)), after = opens.map(l => SceneValues.fact(l));
    return acts && before.every(Boolean) && after.every(Boolean) ? [...before, ...acts, ...after] as Change[]
      : undefined;
  }
  // LATER. and CUT TO: in a choice are time and a move; a camera, a montage or a cut elsewhere is a seam.
  private static transitions(beats: readonly Beat[], at: PageWhere, statements: string[], parts: string[]): void {
    for (const b of beats) {
      if (b.kind === 'transition' && b.word === 'LATER.' && at.who === 'actor') { parts.push('Time 1 hour.'); }
      else if (b.kind === 'transition' && b.word === 'CUT TO:') {
        const place = at.names.place(SceneNames.ident(b.text.replace(/^(INT\.\/EXT\.|INT\.|EXT\.)\s*/, '').split(/\s+[—–-]\s+/)[0]!));
        if (place) { statements.push(`Assert at(${at.who}, ${place}).`); } else { this.seam(b, at, 'cut', 'a place the sets know to cut to'); }
      } else if (b.kind === 'transition' && /^(CLOSE ON|WIDE ON|PAN TO)$/.test(b.word)) {
        this.seam(b, at, 'camera', 'a painting or focus hint to carry the camera');
      } else if (b.kind === 'transition' && /^(MONTAGE|INTERCUT)$/.test(b.word)) {
        this.seam(b, at, 'montage', 'several places and times at once');
      } else if (b.kind === 'transition' && b.word === 'LATER.') { this.seam(b, at, 'time', 'time passing in talk'); }
    }
  }
  private static seam(b: Beat & { line: number }, at: PageWhere, kind: 'cut' | 'camera' | 'montage' | 'time',
    wants: string): void {
    const text = b.kind === 'transition' ? `${b.word} ${b.text}`.trim() : '';
    at.seams.push({ file: at.file, line: b.line, kind, text, wants });
  }
  private static situation(page: ScenePage, head: Head, at: PageWhere): void {
    this.observes(page, head, at); this.distinct(page, at.file);
    const actor: PageWhere = { ...at, who: 'actor', here: 'site' }, taken = `${at.page}_taken`;
    // Played once (SITUATION … once), the predicament ends at its first choice; else each stands while it holds.
    if (head.once) { this.emit(at, page.line, SceneValues.relation(taken, ['group'])); }
    for (const [i, one] of this.choices(page).entries()) { this.act({ ...one, i }, head, actor); }
  }
  // One choice of a SITUATION as an act there; or of a talk, where it takes time or its failure does something (talk).
  private static act({ choice, beats, i }: Chosen & { i: number }, head: Head, actor: PageWhere): void {
    const taken = `${actor.page}_taken`;
    const h = SceneHeads.guards(choice.guards, head, actor.file, choice.line);
    const o = this.outcome(beats, actor, choice.link);
    if (head.once) { o.success.push(`Assert ${taken}(actor).`); }
    const id = h.id ?? `${actor.page}_${i + 1}`;
    actor.origins[id] = { file: actor.file, line: choice.line };
    const requires = ['able(actor)', 'company(actor)', 'at(actor, site)',
      ...h.with ? [`at(${h.with}, site)`] : h.at ? [`at(actor, ${h.at})`] : [],
      ...this.conditions(h, actor, 'actor'), ...o.acts.needs, ...head.once ? [`not ${taken}(actor)`] : []];
    // As values where all of it is (OR-8395): what it does, its predicament taken where it is played once.
    const won = o.changes && head.once ? [...o.changes, SceneValues.fact(`Assert ${taken}(actor).`)!] : o.changes;
    SceneLinks.shut(choice.link, actor, { line: choice.line, who: 'actor', held: requires, made: won });
    // Done once where the choice says so; where the page does, its predicament taken holds it (taken).
    this.emit(actor, choice.line, SceneValues.action({ id, label: choice.label, once: h.once && !head.once, site: true,
      requires, parts: [...new Set([...o.acts.parts, ...o.worse.parts])],
      success: o.success, failure: o.failure, ...h.with ? { speaker: h.with } : {},
      ...h.grave ? { grave: h.grave } : {}, ...o.told.text ? { result: o.told.text } : {},
      ...o.failed.text ? { otherwise: o.failed.text } : {},
      ...won && o.failures ? { values: { success: won, failure: o.failures } } : {} }));
  }
  // The manners of a line only heard: from beyond a wall, a grate, a floor, out of sight.
  static readonly heard = /\b(through|overhead|above|below|beneath|far off|outside|beyond|off|unseen|in the dark)\b/i;
  // A page's prose before its choices: told where it holds, a run at a time (a guarded line is a run of its own).
  static observes(page: ScenePage, head: Head, at: PageWhere): void {
    const runs: Beat[][] = [];
    for (const b of this.before(page)) {
      if (!['narration', 'plain', 'speech'].includes(b.kind)) { continue; }
      const guarded = 'guards' in b && b.guards.length > 0, last = runs.at(-1);
      if (!guarded && last && !(('guards' in last[0]!) && last[0].guards.length)) { last.push(b); } else { runs.push([b]); }
    }
    if (runs.length && !head.at) { throw new Error(`${at.file}:${page.line}: ${page.id} tells what is there, but is at no place`); }
    for (const [i, run] of runs.entries()) {
      const first = run[0]!, said = SceneHeads.guards('guards' in first ? first.guards : [], head, at.file, first.line);
      // A line said where it is only heard (`MORROW (through the grate).`) is a sound (OR-8097: speech as lines).
      const h = !said.aspect && first.kind === 'speech' && first.parentheticals.some(p => ScenePages.heard.test(p))
        ? { ...said, aspect: 'sound' } : said;
      const told = SceneTold.told(run, { ...at, who: 'party' }), when = this.conditions(h, at, 'party');
      // [id <name>] keeps an observation's stable id (a raise, OR-7875); else the page's, numbered among several.
      const id = h.id ?? `${at.page}${runs.length > 1 ? `_${i + 1}` : ''}`;
      at.origins[id] = { file: at.file, line: first.line };
      // What is only heard, and teaches, is the word of whoever says it: `as sound of wenna` (OR-10877).
      const by = h.aspect === 'sound' && h.teaches ? this.firstSpeaker(run, at) : undefined;
      this.emit(at, first.line, SceneValues.observe({ id, place: head.at!, when, ...by ? { about: by } : {},
        text: told.text, ...h.aspect ? { aspect: h.aspect } : {}, ...h.sense ? { sense: h.sense } : {},
        ...h.teaches ? { teaches: h.teaches } : {} }));
    }
  }
  private static talk(page: ScenePage, head: Head, at: PageWhere): void {
    this.unheard(page, at); this.distinct(page, at.file);
    const actor: PageWhere = { ...at, who: 'actor' };
    for (const [i, { choice, beats }] of this.choices(page).entries()) {
      const q = this.question(choice.guards), h = SceneHeads.guards(q.guards, head, at.file, choice.line);
      const withWho = h.with ?? this.firstSpeaker(beats, at);
      if (!withWho) { throw new Error(`${at.file}:${choice.line}: ${choice.label}: talk with no one (SCENE … with <who>)`); }
      const o = this.outcome(beats, actor, choice.link);
      const when = [...q.asks ? [`addressed(${withWho}, actor)`] : [], ...this.conditions(h, actor, 'party'),
        ...o.acts.needs];
      const id = h.id ?? `${at.page}_${i + 1}`;
      at.origins[id] = { file: at.file, line: choice.line };
      // What takes time, or does something where its check fails, is an act with them, offered as they are spoken with
      // (OR-12777; refused before: OR-8402, OR-11750). A question of theirs is put, and answered, as words alone.
      if (o.failure.length || o.acts.parts.some(part => !part.startsWith('Resolve'))) {
        if (q.asks || q.answers) {
          throw new Error(`${at.file}:${choice.line}: ${choice.label}: a question of theirs, and an answer to it, takes no `
            + 'time and does nothing where a check fails (give the act a choice of its own)');
        }
        const guards = head.once ? [...choice.guards, 'once'] : choice.guards;
        this.act({ choice: { ...choice, guards }, beats, i }, { ...head, with: withWho, once: false }, { ...actor, here: 'site' });
        continue;
      }
      SceneLinks.shut(choice.link, at, { line: choice.line, who: 'actor', held: when, made: o.changes });
      const resolve = o.acts.parts.filter(p => p.startsWith('Resolve'));
      // As values, where all it does is (OR-8393); a check it puts (Resolve) is the dialect's part, still its Kyr.
      this.emit(at, choice.line, SceneValues.topic({ id, with: withWho, label: choice.label,
        when, says: o.told.text || choice.label, discuss: o.success, resolve,
        ...o.changes ? { success: o.changes } : {}, ...h.once || q.asks ? { once: true } : {},
        ...h.only ? { only: true } : {}, ...h.grave ? { grave: h.grave } : {},
        ...q.answers ? { answers: q.answers } : {},
        ...o.failed.text ? { otherwise: o.failed.text } : {} }));
    }
  }
  // A question that is theirs to put, not the company's (`> [id his_price] [asks] His price`: put as they are spoken
  // with, once, its label how it is noted), and what the company may say to it (`> [answers his_price] Take it`), one
  // of them and no more (PutQuestions).
  private static question(guards: readonly string[]): { asks: boolean; answers?: string; guards: string[] } {
    const answers = guards.map(g => /^answers\s+(\w+)$/.exec(g.trim())?.[1]).find(Boolean);
    return { asks: guards.some(g => g.trim() === 'asks'), ...answers ? { answers } : {},
      guards: guards.filter(g => !/^(asks|answers\s+\w+)$/.test(g.trim())) };
  }
  // A line of a talk page before its first `>` choice has no turn to be told in: refused at its line, never lowered
  // to nothing (OR-9181: the store-keeper's refusal, `[when …] *…*` above his talk's one choice, was said nowhere).
  // What is to be said as the talk opens goes under a choice; what is seen where they stand, on a page at that place.
  private static unheard(page: ScenePage, at: PageWhere): void {
    const lost = this.before(page).find(b => ['narration', 'plain', 'speech', 'acts'].includes(b.kind));
    if (lost) {
      throw new Error(`${at.file}:${lost.line}: ${this.lineSaid(lost)}a line of the talk ${page.id} `
        + 'before its first choice is told nowhere (put it under a > choice, or on a page at the place it is seen)');
    }
  }
  // Nor a guard on a line told with others as one passage (a choice's answer, an EVENT page, an ending), which is told
  // whatever holds: the line said, its condition dropped (OR-9181 in a talk; OR-11510, OR-11750 on every other page).
  static unguarded(beats: readonly Beat[], at: PageWhere): void {
    const line = beats.find(b => 'guards' in b && b.guards.length > 0);
    if (!line) { return; }
    throw new Error(`${at.file}:${line.line}: ${this.lineSaid(line)}a guarded line of ${at.page} is told whatever holds `
      + '(guard the choice or the page, or give the line one of its own; what is seen in the place goes above the '
      + "page's first > choice, whose answer is every line below it)");
  }
  private static lineSaid(b: Beat): string {
    const said = 'text' in b ? b.text : 'words' in b ? b.words : '';
    return said ? `${said}: ` : '';
  }
  // A part an act gives (`Time 2.`, a phrase's `Resolve …`) where what holds it has no line for it: refused, never
  // dropped, as it had been (OR-8402: `(Time 3.)` said nothing and took no time).
  static unspent(acts: readonly Lowered[], file: string, what: string): void {
    const one = acts.find(a => a.parts.length);
    if (!one) { return; }
    throw new Error(`${file}:${one.partAt ?? 1}: (${one.parts[0]!.replace(/\.$/, '')}) is no act of ${what}, which takes `
      + 'no time and puts no check');
  }
  private static firstSpeaker(beats: readonly Beat[], at: PageWhere): string | undefined {
    for (const b of beats) {
      if (b.kind === 'speech' && !/^(PROTAGONIST|YOU)$/.test(b.speaker)) { return at.names.speaker(b.speaker, true, [at.own, at.with])?.id; }
    }
    return undefined;
  }
  // The script's own turns: its opening (what comes before the player's first line) told when the page holds, then
  // each PROTAGONIST line a Topic offered once the turn before it is done (the page's beat, a measure of its own).
  private static turns(page: ScenePage, head: Head, at: PageWhere): void {
    const turns: Beat[][] = [[]];
    for (const b of page.beats) {
      if (b.kind === 'speech' && /^(PROTAGONIST|YOU)$/.test(b.speaker)) { turns.push([b]); } else { turns.at(-1)!.push(b); }
    }
    const beat = `${at.page}_beat()`, opening = turns[0]!.some(b => b.kind !== 'slug'), base = opening ? 1 : 0;
    const party: PageWhere = { ...at, who: 'party' }, where = head.at ? [`at(party, ${head.at})`] : [];
    this.emit(at, page.line, SceneValues.measure(`${at.page}_beat`, []));
    if (opening) {
      const o = this.outcome(turns[0]!, party);
      this.unspent([o.acts], at.file, 'a talk\'s opening');
      // A talk's opening, as values where all it does is (OR-8396): its beat set on, and what its lines do.
      const first = SceneValues.set(`${at.page}_beat`, [], 1), heard = head.at ? `heard at ${head.at}` : head.heard;
      this.emit(at, page.line, SceneValues.told({ id: at.page, ...heard ? { heard } : {}, once: false,
        when: [...where, ...this.conditions(head, at, 'party'), ...o.acts.needs, `${beat} == 0`],
        ...o.told.text ? { say: o.told.text } : {}, discuss: [SceneValues.said(first), o.success.join(' ')],
        ...o.changes ? { effects: [first, ...o.changes] } : {} }));
    }
    let last = this.firstSpeaker(turns[0]!, at) ?? head.with;
    for (const [i, turn] of turns.slice(1).entries()) {
      const line = turn[0] as Extract<Beat, { kind: 'speech' }>, answer = turn.slice(1);
      const withWho = this.firstSpeaker(answer, at) ?? last;
      if (!withWho) { throw new Error(`${at.file}:${line.line}: the player speaks to no one (SCENE … with <who>)`); }
      last = withWho;
      at.origins[`${at.page}_${i + 1}`] = { file: at.file, line: line.line };
      const o = this.outcome(answer, { ...at, who: 'actor' }), silent = line.words === '...' || line.words === '…';
      const own = line.acts.length ? SceneActs.lower(line.acts, { ...at, who: 'actor' }, '') : undefined;
      this.unspent([o.acts, ...own ? [own] : []], at.file, 'a turn of talk');
      const when = [...where, ...this.conditions(head, at, 'party'), ...o.acts.needs, `${beat} == ${base + i}`];
      // As values, where all it does is (OR-8393): the turn's beat set on, its answer's changes, the player's own acts.
      const next = SceneValues.set(`${at.page}_beat`, [], base + i + 1);
      const success = o.changes && (!own || own.changes) ? [next, ...o.changes, ...own?.changes ?? []] : undefined;
      this.emit(at, line.line, SceneValues.topic({ id: `${at.page}_${i + 1}`, with: withWho,
        label: silent ? 'Wait' : line.words, when, says: o.told.text || `'${line.words}'`,
        discuss: [SceneValues.said(next), ...o.success, ...own ? own.statements : []],
        ...success ? { success } : {} }));
    }
  }
  private static event(page: ScenePage, head: Head, at: PageWhere): void {
    const party: PageWhere = { ...at, who: 'party' }, o = this.outcome(page.beats, party);
    this.unspent([o.acts, o.worse], at.file, 'an EVENT page');
    const anchor = head.heard ?? (head.at ? `heard at ${head.at}` : '');
    const taught = this.taught(page, at, o.success);
    // As values where all it does is (OR-8396): its moves, its acts' changes, its pages opened.
    this.emit(at, page.line, SceneValues.told({ id: at.page, ...anchor ? { heard: anchor } : {},
      when: [...this.conditions(head, at, 'party'), ...o.acts.needs], once: head.once, ...taught,
      ...o.told.text ? { say: o.told.text } : {},
      ...o.changes ? { effects: o.changes.filter(c => !this.known(c)) } : {} }));
  }
  private static known(c: Change): string | undefined {
    return c.kind === 'assert' && c.call.name === 'knows' ? c.call.args[1] : undefined;
  }
  // What an EVENT's words teach (`(learn stone_gone)`): the rule's own `teaches`, never knowledge it asserts, which the
  // engine keeps to itself (OR-12290). One page teaches one fact, by what it says.
  private static taught(page: ScenePage, at: PageWhere, success: readonly string[])
    : { discuss: string[]; teaches?: string } {
    const facts = success.map(line => SceneValues.fact(line)).map(c => c && this.known(c));
    const [teaches, second] = facts.filter(f => !!f);
    if (second) {
      throw new Error(`${at.file}:${page.line}: an EVENT teaches one fact by what it tells, and ${page.id} teaches `
        + `${teaches} and ${second}: tell the second in an EVENT of its own`);
    }
    return { discuss: success.filter((_, i) => !facts[i]), ...teaches ? { teaches } : {} };
  }
  private static ending(page: ScenePage, head: Head, at: PageWhere): void {
    const title = /^:\s*(.*?)\s*(?:\bwhen\b.*)?$/.exec(page.head)?.[1];
    if (!title) { throw new Error(`${at.file}:${page.line}: ${page.kind} ${page.id}: Title when <condition>`); }
    const party: PageWhere = { ...at, who: 'party' }, { rest, besides } = SceneEndings.parted(page, at.file);
    this.unguarded(rest, at);
    const also = besides.map(b => ` also when ${SceneEndings.held(b, at.file, head => this.conditions(head, at, 'party'))} `
      + this.quoted(SceneTold.told([b], party).text));
    this.emit(at, page.line, `${page.kind === 'ENDING' ? 'Ending' : 'Chapter'} ${at.page} ${this.quoted(title)} when `
      + `${SceneConditions.join(this.conditions(head, at, 'party')) || 'true'} `
      + `${this.quoted(SceneTold.told(rest, party).text)}${also.join('')}.`);
  }
  private static readonly words: Record<string, string> = { 'GREETS:': 'Greets', 'AGAIN:': 'Greets again',
    'FAREWELL:': 'Farewell', 'ARRIVES:': 'Arrives', 'COMES:': 'Comes', 'JOINS:': 'Joins', 'LEAVES:': 'Leaves',
    'WARNS:': 'Warns', 'PLEADS:': 'Pleads' };
  // A thing and its states (OR-5633): `THING stove: the deck stove, at deck`, then each state a line of prose under
  // its name in capitals (`COLD. An iron stove …`, its flags in parentheses: `UP (blocking). The gangway is in.`),
  // and any other line the thing's own Kyr (`Change bank "Bank the stove" from cold to lit consuming mi_peat.`).
  // Its name bare, or quoted where it holds a comma (SceneNames.headName, OR-7827).
  private static unquoted(name: string): string { return name.startsWith('"') ? JSON.parse(name) as string : name; }
  private static thing(page: ScenePage, at: PageWhere): void {
    const m = new RegExp(String.raw`^:\s*(${SceneNames.headName})\s*,\s*(.+)$`).exec(page.head);
    if (!m) { throw new Error(`${at.file}:${page.line}: THING ${page.id}: Name, at <place> (or nowhere, on <way>)`); }
    // Each line as the parser's own part where it is one (OR-8410): a state from its name and words, an author's line
    // of Kyr read where it stands as a ThingPart.
    const lines: string[] = [];
    let parts: { field: string; value: unknown }[] | undefined = [];
    for (const b of page.beats) {
      if (b.kind === 'speech') {
        const state = b.speaker.toLowerCase().replace(/[- ]/g, '_');
        // Its words bare, or between stars as every other description is written: starred, they had been taken for a
        // direction and dropped, and the thing was seen as nothing (Lot Forty-One's friction, OR-13248).
        const words = [b.words, ...b.directions].filter(Boolean).join(' ');
        lines.push(`State ${state}${b.parentheticals.map(p => ` ${p}`).join('')} ${this.quoted(words)}.`);
        const flags = b.parentheticals.every(p => /^(blocking|dangerous|closed)$/.test(p));
        parts = parts && flags && /^[a-z_]\w*$/.test(state)
          ? [...parts, { field: 'state', value: { id: state, flags: [...b.parentheticals], text: words } }] : undefined;
      } else if (b.kind === 'plain') {
        this.spaced(b.text, `${at.file}:${b.line}:1`);
        at.counts.inline++; lines.push(b.text);
        const own = StatementsInPlace.as(b.text, 'ThingPart');
        parts = parts && own ? [...parts, own.value as { field: string; value: unknown }] : undefined;
      } else if (b.kind !== 'fence') {
        throw new Error(`${at.file}:${'line' in b ? b.line : page.line}: a THING page holds its states (NAME. words) and its Kyr`);
      }
    }
    const head = SceneValues.head(m[2]!);
    this.emit(at, page.line, SceneValues.thing({ id: page.id, name: this.unquoted(m[1]!), head: m[2]!, lines,
      ...head && parts ? { values: { ...head, parts } } : {} }));
  }
  // A state headed by its id (`HALF_FULL. …`) is no line of a page, and was refused with every word that is (OR-11865).
  private static spaced(text: string, where: string): void {
    const name = /^([A-Z]+(?:_[A-Z]+)+)\b.*\./.exec(text)?.[1];
    if (name) {
      throw new Error(`${where}: a state's name is written in words, ${name.replaceAll('_', ' ')}, and is `
        + `${name.toLowerCase()} in a condition or an act`);
    }
  }
  private static person(page: ScenePage, _head: Head, at: PageWhere): void {
    const m = new RegExp(String.raw`^:\s*(${SceneNames.headName})\s*(?:,\s*(at\s+\w+|nowhere))?$`).exec(page.head);
    if (!m) { throw new Error(`${at.file}:${page.line}: PERSON ${page.id}: Name, at <place> (or nowhere)`); }
    // Each line as the parser's own part (OR-8413): an author's read where it stands as a PersonPart, a persona's
    // key as its reader makes it, what each section tells its words.
    const parts: string[] = [], sections: [string, Beat[]][] = [['Greets', []]];
    type Part = { field: string; value: unknown };
    let fields: Part[] | undefined = [];
    for (const b of page.beats) {
      if (b.kind === 'plain') {
        parts.push(b.text); at.counts.inline++;
        const own: Part[] | undefined = b.made ? [b.made] : StatementsInPlace.each(b.text, 'PersonPart') as Part[];
        fields = fields && own ? [...fields, ...own] : undefined;
      }
      else if (b.kind === 'transition' && this.words[b.word]) { sections.push([this.words[b.word]!, []]); }
      else if (b.kind === 'fence') { continue; }
      else { sections.at(-1)![1].push(b); }
    }
    for (const [word, beats] of sections.filter(([, beats]) => beats.length)) {
      const lines: import('./module').EventLine[] = [];
      this.unguarded(beats, at);
      const told = SceneTold.told(beats, { ...at, who: 'party', own: page.id }, lines).text;
      const cry = ['Warns', 'Comes', 'Pleads'].includes(word) && lines.some(l => l.by) ? lines : undefined;
      parts.push(`${word} ${cry ? ModuleWriter.passage(cry) : this.quoted(told)}.`);
      fields = fields && [...fields, PersonFields.words(word === 'Greets again' ? 'GreetsAgain' : word, told, undefined, cry)];
    }
    const where = m[2] ?? 'nowhere', place = /^at\s+(\w+)$/.exec(where)?.[1];
    this.emit(at, page.line, SceneValues.person({ id: page.id, name: this.unquoted(m[1]!), where, lines: parts,
      ...fields ? { values: { place, parts: fields } } : {} }));
  }
}
