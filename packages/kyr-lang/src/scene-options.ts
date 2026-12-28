import { SceneTold } from './scene-told';
import { SceneVoice } from './scene-voice';
import { SceneActNames } from './scene-act-names';
import { SceneActs } from './scene-acts';
import { SceneLinks } from './scene-links';
import { SceneValues } from './scene-values';
import { SceneHeads, type GuardWord, type Head } from './scene-heads';
import { ScenePages, type PageWhere } from './scene-pages';
import { SceneNames } from './scene-names';
import { SceneCounters } from './scene-counters';
import { SceneRisks, type Risk } from './scene-risks';
import { sections, type Beat, type SceneFile, type ScenePage } from './scene-types';
import type { Change, EventLine } from './module';

// A scene whose choices are written under it (OR-8097;
// doc/design/proposal-2026-12-09-script-dialect.md (archived: docs-prune-2026-12-28), slices 1 and
// 2): its prose told where it holds, as a situation's is; each bullet an Action of the company where the page stands,
// its bracket read in words (a check `woodcraft against draught 25`, its time, `once`, its cost, its condition), what
// it tells and does on the lines below it, and its check's two outcomes each a branch, `success:` and `failure:`, each
// ending where it leads. A bullet `* when <condition>:` is a beat the page plays itself (an Event, said by the first
// who speaks in it). Where a line leads lowers to an ordinary guarded transition (no second runtime): `-> page` opens
// that page (its `_open` flag, which its own choices wait on), `-> next` the page after this one, `-> again` offers the
// choice again and `-> back` returns to the place and its offers, both of which change nothing. A page whose head says
// when it stands (`… when the pit is lit`) has no flag, and a link to it writes nothing: the choice says what it
// changes, `(the pit is lit) -> the pit, lit` (SceneLinks: OR-11258).
type Option = Extract<Beat, { kind: 'option' }>;
type Branch = Extract<Beat, { kind: 'branch' }>;
interface Read { id?: string; once: boolean; when: string[]; said: Head['said']; time?: string; resolve?: string;
  about?: string; press?: string; speaker?: string; teaches?: string;
  // `watchful`: a wait broken off by what comes or happens where the company is, told as what broke it (Interruption).
  watch?: true;
  // `a match spent`: the counter a choice spends either way, offered once a count, its row naming what is left.
  spent?: { measure: string; count: number }; last?: string;
  // `whoever goes first risks a knock in the dark: …`: one of the company, picked by the player, put at risk
  // (SceneRisks).
  risk?: Risk }
export class SceneOptions {
  // A SCENE of prose alone at its place (no one speaks in it, nothing is chosen) is one too, its lines told where they
  // hold, as the prose above a page's choices is (the adit's gallery, OR-9162): never a talk's opening told once.
  static has(page: ScenePage): boolean {
    return page.beats.some(b => b.kind === 'option') || (page.kind === 'SCENE' && /(?:^|\s)at\s+\w/.test(page.head)
      && page.beats.some(b => b.kind === 'narration')
      && !page.beats.some(b => ['choice', 'speech', 'acts', 'transition'].includes(b.kind)));
  }
  // A page of choices that leads nowhere, in a script that says where its pages go (OR-8097; the direction of 3
  // December, its diagnostics): none of its lines ends in a link but `-> again`, so that play falls back to the place
  // unsaid. Each at its line, for the lint to name.
  static nowhere(file: SceneFile): { page: string; line: number }[] {
    const flowing = file.pages.some(p => p.beats.some(b => 'link' in b && b.link));
    if (!flowing) { return []; }
    // A page of beats alone (AS THE DAY GOES ON) offers nothing to lead from.
    return file.pages.filter(p => this.choosing(p) && !p.beats.some(b => 'link' in b && b.link && b.link !== 'again'))
      .map(p => ({ page: p.id, line: p.line }));
  }
  private static choosing(page: ScenePage): boolean {
    if (sections.includes(page.kind)) { return false; }
    return page.beats.some(b => b.kind === 'option' && !/^when\s/.test(b.label));
  }
  static lower(page: ScenePage, within: PageWhere): void {
    this.alone(page, within.file);
    const head = SceneHeads.read(page, within.front, within), id = SceneNames.ident(page.id);
    const at: PageWhere = { ...within, page: id, here: head.at ?? (head.with && '?here') };
    // Its prose before its first bullet, told where it holds.
    const first = page.beats.findIndex(b => b.kind === 'option');
    ScenePages.observes({ ...page, beats: first < 0 ? page.beats : page.beats.slice(0, first) }, head, at);
    // A page of beats alone may be at no place: they are played wherever the company is (AS THE DAY GOES ON). So may
    // one held with somebody (SCENE … with <who>): its choices stand where they are, or go with the company.
    const choices = this.options(page).some(o => !/^when\s/.test(o.option.label));
    if (!head.at && !head.with && choices) {
      throw new Error(`${at.file}:${page.line}: ${page.id}: its choices are at no place, and with nobody `
        + `(SCENE ${page.id} at <place>, or with <who>)`);
    }
    for (const [i, { option, beats }] of this.options(page).entries()) {
      const trigger = /^when\s+(.+?):?$/.exec(option.label);
      if (trigger) { this.beat(trigger[1]!, option, beats, { head, at, n: i + 1 }); } else {
        this.choice(option, beats, { head, at, n: i + 1 });
      }
    }
  }
  // A page writes its choices one way: a `>` topic beside a `*` choice was dropped, with nothing said of it (What the
  // Bear Left: its author lost a talk to it, OR-13235). Refused at the first topic.
  private static alone(page: ScenePage, file: string): void {
    const topic = page.beats.find(b => b.kind === 'choice');
    if (!topic || !page.beats.some(b => b.kind === 'option')) { return; }
    throw new Error(`${file}:${topic.line}: > ${topic.label}: a ">" line and a "*" choice on one page (${page.id}): put `
      + 'the ">" lines on a page of their own, at the same place or with the same person, or write them all with "*"');
  }
  // Each bullet and the lines under it, to the next.
  private static options(page: ScenePage): { option: Option; beats: Beat[] }[] {
    const out: { option: Option; beats: Beat[] }[] = [];
    for (const b of page.beats) {
      if (b.kind === 'option') { out.push({ option: b, beats: [] }); } else if (out.length) { out.at(-1)!.beats.push(b); }
    }
    return out;
  }
  // The bracket in words, each item `;` apart: `id <name>`, `once`, `watchful`, `when <Kyr>`, `if …`/`unless …`, a
  // time (`1 minute`, `10 minutes`, `an hour`), a check (`<skill> against <difficulty> [<n>]`), `cost: …` or `about:
  // …` (what the row says of it before it is taken), `press long`/`press hold`, `speaker <who>`.
  private static read(option: Option, at: PageWhere): Read {
    const out: Read = { once: false, when: [], said: [] };
    let words: string | undefined;
    for (const item of option.guards.flatMap(g => g.split(';')).map(g => g.trim()).filter(Boolean)) {
      const check = /^(\w+)\s+against\s+(.+?)(?:\s+(\d+))?(?:,\s*or\s+(\d+)\s+when\s+(.+))?$/.exec(item);
      const spent = /^an?\s+(\w+)\s+spent(?:\s+either\s+way)?$/.exec(item);
      const time = /^(\d+)\s+(minutes?|hours?)$/.exec(item);
      const said = /^(when|if|unless)\s+(.+)$/.exec(item);
      if (SceneRisks.is(item)) {
        out.risk = SceneRisks.read(item, { file: at.file, line: option.line, declared: at.declared });
      }
      else if (/^id\s+\w+$/.test(item)) { out.id = item.slice(3).trim(); }
      else if (item === 'once') { out.once = true; }
      else if (item === 'watchful') { out.watch = true; }
      else if (said) {
        SceneHeads.guard({ text: said[2]!, word: said[1] as GuardWord, line: option.line }, out, at.file);
      }
      else if (time) { out.time = `Time ${time[1]} ${time[2]!.replace(/s$/, '')}${time[1] === '1' ? '' : 's'}.`; }
      else if (item === 'an hour') { out.time = 'Time 1 hour.'; }
      else if (check) {
        out.resolve = this.check(check, { page: at, line: option.line });
        if (check[4]) { this.eased(check, { page: at, line: option.line }); }
      }
      else if (spent) {
        out.spent = at.counters?.get(spent[1]!);
        if (!out.spent) { throw new Error(`${at.file}:${option.line}: ${item}: the company carries no ${spent[1]} (carries: …)`); }
      }
      else if (/^press\s+(long|hold)\s+on\s+the\s+last$/.test(item)) { out.last = `Press ${item.split(/\s+/)[1]}.`; }
      else if (/^(cost|about):/.test(item)) { out.about = item.replace(/^(cost|about):\s*/, ''); words = item; continue; }
      else if (/^press\s+(long|hold)$/.test(item)) { out.press = `Press ${item.slice(6)}.`; }
      else if (/^teaches\s+.+$/.test(item)) { out.teaches = SceneNames.ident(item.slice(8)); }
      else if (/^speaker\s+\S+$/.test(item)) { out.speaker = at.names.person(item.slice(8)) ?? item.slice(8); }
      else { throw new Error(this.unread(item, words, at.file, option.line)); }
      words = undefined;
    }
    if (out.risk && out.resolve) {
      throw new Error(`${at.file}:${option.line}: ${option.label}: a check and a risk in one choice (one resolves it)`);
    }
    return out;
  }
  // A difficulty as the bracket names it (`the draught`, `temper`, `his fear of the reeve`): its id, and its name, the
  // words as written where they say whose (`against his wits`), else `against the <word>`.
  private static difficulty(words: string): { id: string; name: string } {
    const id = SceneNames.ident(words);
    return { id: id.startsWith('dc_') ? id : `dc_${id}`,
      name: /^(the|his|her|their|its|your)\s/.test(words.trim()) ? `against ${words.trim()}`
        : `against the ${words.trim().replace(/^dc_/, '')}` };
  }
  // An item of the bracket no word reads. Just after a `cost:` or `about:`, it is most likely the rest of that text,
  // cut off by a `;` in it (the bracket's items are `;` apart): said so, with what to write instead.
  private static unread(item: string, after: string | undefined, file: string, line: number): string {
    if (after) {
      const kind = after.split(':')[0]!;
      return `${file}:${line}: [${item}] is not read: a ";" inside the ${kind}: text ends it, and "${item}" is read as `
        + `an item of its own. Write the ${kind}: without ";" (a full stop or a comma)`;
    }
    return `${file}:${line}: [${item}] is not read: a check (<skill> against <difficulty> [n]), a time (10 minutes), `
      + 'once, watchful, when <condition>, if/unless …, cost: …, press long|hold, speaker <who>, teaches <fact>, id <name>, '
      + 'whoever <does what> risks <hazard>: <dice> unless a <ability> save against <n>';
  }
  // A check against a difficulty of the module's (dc_<name>), declared where its number is written.
  private static check(check: RegExpExecArray, at: { page: PageWhere; line: number }): string {
    const [item, skill, words, n] = check, dc = SceneOptions.difficulty(words!);
    if (n !== undefined) {
      this.once(dc.id, [SceneValues.entity(dc.id, 'difficulty', dc.name),
        SceneValues.initially(SceneValues.set('toBeat', [dc.id], Number(n)))].join('\n'), { ...at, item });
    }
    return SceneValues.resolved('check', 'actor', skill!, dc.id);
  }
  // Declares what a bracket says of the whole module, a difficulty's number or its easing: said again, it says the
  // same. The first of two had stood and the other gone unread, and which was first turned on the order of the pages
  // (OR-11274).
  private static once(id: string, kyr: string, by: { page: PageWhere; line: number; item: string }): void {
    const { declared, file } = by.page, first = this.said.get(declared) ?? new Map<string, string>();
    if ((declared.get(id) ?? kyr) !== kyr) {
      throw new Error(`${file}:${by.line}: [${by.item}]: said otherwise in another choice, ${first.get(id) ?? 'before it'}: `
        + 'a difficulty has one number in all the module\'s pages, and eases one way. Give this one words of its own '
        + '(against his pride, against his temper), or the same number');
    }
    declared.set(id, kyr);
    this.said.set(declared, first.set(id, first.get(id) ?? `[${by.item}] at ${file}:${by.line}`));
  }
  // Where each was first said, by the module's declarations: named where another choice says it otherwise.
  private static readonly said = new WeakMap<Map<string, string>, Map<string, string>>();
  // A difficulty eased where a condition holds (`brawn against the grate 15, or 10 when Wenna is with you`): set to the
  // lower number while the condition holds and it stands above it.
  private static eased(check: RegExpExecArray, by: { page: PageWhere; line: number }): void {
    const { id: dc } = SceneOptions.difficulty(check[2]!), n = Number(check[4]);
    const condition = SceneHeads.said(check[5]!, by.page.file, by.line).replace(/\byou\b/g, 'party');
    this.once(`${dc}_eased`, SceneValues.rule(`${dc}_eased`, SceneValues.both(SceneValues.condition(condition),
      SceneValues.above('toBeat', [dc], n)), [SceneValues.set('toBeat', [dc], n)]), { ...by, item: check[0] });
  }
  // The lines under a bullet: those before its first branch (told, and done, whatever comes), and each branch's.
  private static parts(beats: readonly Beat[]): { before: Beat[]; success?: { branch: Branch; beats: Beat[] };
    failure?: { branch: Branch; beats: Beat[] } } {
    const out: ReturnType<typeof SceneOptions.parts> = { before: [] };
    let into: Beat[] = out.before;
    for (const b of beats) {
      if (b.kind === 'branch') { out[b.outcome] = { branch: b, beats: into = [] }; continue; }
      into.push(b);
    }
    return out;
  }
  // A branch as the beats SceneTold reads: its own words and directions, then the lines under it.
  private static branched(part?: { branch: Branch; beats: Beat[] }): Beat[] {
    if (!part) { return []; }
    const b = part.branch;
    return [...b.words ? [{ kind: 'plain' as const, text: b.words, guards: [], line: b.line }] : [],
      ...b.directions.map(d => ({ kind: 'narration' as const, text: d, guards: [], acts: [], line: b.line })),
      { kind: 'acts' as const, acts: b.acts, line: b.line }, ...part.beats];
  }
  // The last line that says where it leads, of an outcome's own (its branch, and the lines under it), else of those
  // before: a direction's or an act's under a choice as its branch's (OR-11273: only the branch's had been read, and a
  // page another line led to stayed shut).
  private static leads(part: { branch: Branch; beats: Beat[] } | undefined, before: readonly Beat[])
    : { link: string; line: number } | undefined {
    for (const b of [...before, ...part ? [part.branch, ...part.beats] : []].reverse()) {
      if ('link' in b && b.link) { return { link: b.link, line: b.line }; }
    }
    return undefined;
  }
  private static choice(option: Option, beats: readonly Beat[], by: { head: Head; at: PageWhere; n: number }): void {
    const r = this.read(option, by.at);
    if (!r.spent) { this.act(option, beats, { ...by, r }); return; }
    // A counter spent either way: a row for each count left, the last its own press.
    const { measure, count } = r.spent;
    for (let k = count; k >= 1; k--) {
      this.act(option, beats, { ...by, row: `, ${SceneCounters.words[k] ?? k} left`,
        r: { ...r, when: [...r.when, `${measure}(actor) == ${k}`], ...k === 1 && r.last ? { press: r.last } : {} },
        spends: `Decrease ${measure}(actor) by 1.` });
    }
  }
  // Its name where its bracket gives none (SceneActNames): a beat's with nothing told, its page's and its condition's.
  private static named(option: Option, beats: readonly Beat[], at: PageWhere, row?: string): string {
    const said = SceneActNames.words(option, beats)
      || `${at.page} ${option.label.replace(/^when\s+|:$/g, '')}`.split(/\s+/).slice(0, 8).join(' ');
    return at.acts.name(said, { file: at.file, line: option.line, page: at.page, used: at.origins }, row);
  }
  private static act(option: Option, beats: readonly Beat[], by: { head: Head; at: PageWhere; n: number; r: Read;
    row?: string; spends?: string }): void {
    const { head, at, r } = by, actor: PageWhere = { ...at, who: 'actor' };
    const p = this.parts(beats);
    // What is written before the branches is told and done whatever comes of the check; with no check, it is the act.
    const won = [...p.before, ...this.branched(p.success)];
    const lost = r.resolve ? [...p.before, ...this.branched(p.failure)] : [];
    const told = this.told(won, actor), failed = this.told(lost, actor);
    const acts = SceneActs.lower(told.acts, actor, told.text), worse = SceneActs.lower(failed.acts, actor, failed.text);
    at.counts.inline += acts.kyr + worse.kyr;
    const spends = by.spends ? [by.spends] : [];
    // Where each outcome leads: by its own last line that says, else a line before the branches; the choice's own link
    // is where it leads done.
    const to = this.leads(p.success, p.before) ?? option, or = r.resolve ? this.leads(p.failure, p.before) : undefined;
    const opens = SceneLinks.writes(to.link, at, 'actor'), other = SceneLinks.writes(or?.link, at, 'actor');
    const success = [...spends, ...acts.statements, ...opens];
    const failure = r.resolve ? [...spends, ...worse.statements, ...other] : [];
    const h: Head = { ...head, when: [...head.when, ...r.when], after: [...head.after], said: [...head.said ?? [],
      ...r.said ?? []] };
    const where = head.at ? [`at(actor, ${head.at})`]
      : ['at(actor, ?here)', `(at(${head.with}, ?here) or travelsWith(${head.with}, actor))`];
    const requires = ['able(actor)', ...where, ...ScenePages.conditions(h, actor, 'actor'),
      ...acts.needs, ...r.risk ? SceneRisks.requires(r.risk) : []];
    const id = r.id ?? this.named(option, beats, at, by.row), label = `${option.label}${by.row ?? ''}`;
    const parts = [...new Set([...acts.parts, ...worse.parts, ...r.watch ? [SceneValues.watchful] : []])];
    const resolve = r.resolve ?? (r.risk && SceneRisks.resolve(r.risk));
    at.origins[id] = { file: at.file, line: option.line };
    // As values where all of it is (OR-8394): its acts' changes, its counter spent, its links' pages opened.
    const spent = by.spends ? [SceneValues.spent(by.spends)] : [];
    const won_ = SceneOptions.done(spent, acts.changes, opens);
    const lost_ = r.resolve ? SceneOptions.done(spent, worse.changes, other) : [];
    const known = { who: 'actor', held: requires };
    SceneLinks.shut(to.link, at, { ...known, line: to.line, made: won_ });
    if (or) { SceneLinks.shut(or.link, at, { ...known, line: or.line, made: lost_ }); }
    ScenePages.emit(at, option.line, SceneValues.action({ id, once: r.once,
      label: r.risk ? SceneRisks.label(label, r.risk) : label, ...r.risk ? { member: r.risk.member } : {},
      requires, parts, success, failure, ...r.speaker ? { speaker: r.speaker } : {},
      ...r.about ? { about: r.about } : {},
      ...r.press ? { press: r.press } : {}, ...r.time ? { time: r.time } : {},
      ...resolve ? { resolve } : {},
      ...told.text ? { result: told.text } : {}, ...failed.text ? { otherwise: failed.text } : {},
      ...won_ && lost_ ? { values: { success: won_, failure: lost_ } } : {} }));
  }
  // What a choice does as changes: its counter spent, its acts', its pages opened; none where any of it is not.
  private static done(spent: (Change | undefined)[], acts: Change[] | undefined, leads: readonly string[])
    : Change[] | undefined {
    const opened = leads.map(l => SceneValues.fact(l));
    return acts && spent.every(Boolean) && opened.every(Boolean) ? [...spent, ...acts, ...opened] as Change[]
      : undefined;
  }
  // A beat the page plays itself, when its condition holds: what is said in it (its first speaker's words, as said by
  // them), narrated, and done, and where it leads.
  private static beat(condition: string, option: Option, beats: readonly Beat[],
    by: { head: Head; at: PageWhere; n: number }): void {
    const { head, at } = by, party: PageWhere = { ...at, who: 'party' }, r = this.read(option, at);
    const told = this.told(beats, party), acts = SceneActs.lower(told.acts, party, told.text);
    at.counts.inline += acts.kyr;
    ScenePages.unspent([acts], at.file, 'a beat the page plays itself');
    const { link, line } = this.leads(undefined, beats) ?? option;
    const h: Head = { ...head, when: [...head.when, SceneHeads.said(condition, at.file, option.line), ...r.when],
      after: [...head.after], said: [...head.said ?? [], ...r.said ?? []] };
    const when = [...ScenePages.conditions(h, party, 'party'), ...acts.needs];
    // Named by its first words, as a choice is by its label (Light in the hole, Captain! is light_in_the_hole_captain).
    const id = r.id ?? this.named(option, beats, at);
    at.origins[id] = { file: at.file, line: option.line };
    const leads = SceneLinks.writes(link, at, 'party'), then = [...acts.statements, ...leads].join(' ');
    // Words told, an Event (said by whoever speaks); none, a Rule of the world's (Morrow's side broken: he is beaten).
    // Handed to the compiler as values where all it does is (OR-8392): its acts' changes, its links' pages opened.
    const opened = leads.map(l => SceneValues.fact(l)), effects = acts.changes && opened.every(Boolean)
      ? [...acts.changes, ...opened as Change[]] : undefined;
    SceneLinks.shut(link, at, { line, who: 'party', held: when, made: effects });
    ScenePages.emit(at, option.line, SceneValues.beat({ id, when, then, ...effects ? { effects } : {},
      ...head.at ? { at: head.at } : {}, ...told.text ? { text: told.text } : {}, lines: told.lines,
      ...r.teaches ? { teaches: r.teaches } : {} }));
  }
  // What a run of lines tells as one passage: narration as written, each line said in quotes (who says it is the
  // row's speaker or the event's), and the acts in it.
  private static told(beats: readonly Beat[], at: PageWhere) {
    ScenePages.unguarded(beats, at);
    const lines: EventLine[] = [], acts: { text: string; line: number }[] = [];
    for (const b of beats) {
      if (b.kind === 'speech') {
        const by = at.names.person(b.speaker);
        if (!by && at.who === 'party') { throw new Error(`${at.file}:${b.line}: ${b.speaker} is no one the cast names`); }
        // Who says it as its author wrote it (`FINNAN (says Finnan). …`): a page may not show whose words they are.
        const tag = b.parentheticals.find(p => SceneVoice.tagged.test(p)), words = SceneTold.yours(b.words);
        lines.push({ text: tag ? SceneVoice.said(words, SceneTold.yours(tag), []) : `'${words}'`, ...by ? { by } : {} },
          ...b.directions.map(text => ({ text })));
        acts.push(...b.acts);
      } else if (b.kind === 'narration') { lines.push({ text: SceneTold.yours(b.text) }); acts.push(...b.acts); }
      else if (b.kind === 'plain') { lines.push({ text: SceneTold.yours(b.text) }); }
      else if (b.kind === 'acts') { acts.push(...b.acts); }
      else if (b.kind === 'fence' || b.kind === 'branch' || b.kind === 'option') { continue; }
      else { throw new Error(`${at.file}:${b.line}: a ${b.kind} line is not read under a choice`); }
    }
    return { text: lines.map(l => l.text).filter(Boolean).join(' '), lines, acts };
  }
}
