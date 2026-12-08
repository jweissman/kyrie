import { SceneActs } from './scene-acts';
import { SceneHeads, type Head } from './scene-heads';
import { ScenePages, type PageWhere } from './scene-pages';
import { SceneNames } from './scene-names';
import type { Beat, SceneFile, ScenePage } from './scene-types';

// A scene whose choices are written under it (OR-8097; doc/design/proposal-2026-12-09-script-dialect.md, slices 1 and
// 2): its prose told where it holds, as a situation's is; each bullet an Action of the company where the page stands,
// its bracket read in words (a check `woodcraft against draught 25`, its time, `once`, its cost, its condition), what
// it tells and does on the lines below it, and its check's two outcomes each a branch, `success:` and `failure:`, each
// ending where it leads. A bullet `* when <condition>:` is a beat the page plays itself (an Event, said by the first
// who speaks in it). Where a line leads lowers to an ordinary guarded transition (no second runtime): `-> page` opens
// that page (its `_open` flag, which its own choices wait on), `-> next` the page after this one, `-> again` offers the
// choice again and `-> back` returns to the place and its offers, both of which change nothing.
type Option = Extract<Beat, { kind: 'option' }>;
type Branch = Extract<Beat, { kind: 'branch' }>;
interface Read { id?: string; once: boolean; when: string[]; said: Head['said']; time?: string; resolve?: string;
  about?: string; press?: string; speaker?: string; teaches?: string }
export class SceneOptions {
  static has(page: ScenePage): boolean { return page.beats.some(b => b.kind === 'option'); }
  // A page of choices that leads nowhere, in a script that says where its pages go (OR-8097; the direction of 3
  // December, its diagnostics): none of its lines ends in a link but `-> again`, so that play falls back to the place
  // unsaid. Each at its line, for the lint to name.
  static nowhere(file: SceneFile): { page: string; line: number }[] {
    const flowing = file.pages.some(p => p.beats.some(b => 'link' in b && b.link));
    if (!flowing) { return []; }
    return file.pages.filter(p => this.has(p) && !p.beats.some(b => 'link' in b && b.link && b.link !== 'again'))
      .map(p => ({ page: p.id, line: p.line }));
  }
  static lower(page: ScenePage, within: PageWhere): void {
    const head = SceneHeads.read(page, within.front, within), id = SceneNames.ident(page.id);
    const at: PageWhere = { ...within, page: id, here: head.at };
    // Its prose before its first bullet, told where it holds.
    const first = page.beats.findIndex(b => b.kind === 'option');
    ScenePages.observes({ ...page, beats: page.beats.slice(0, first) }, head, at);
    if (!head.at) { throw new Error(`${at.file}:${page.line}: ${page.id}: its choices are at no place (SCENE ${page.id} at <place>)`); }
    for (const [i, { option, beats }] of this.options(page).entries()) {
      const trigger = /^when\s+(.+?):?$/.exec(option.label);
      if (trigger) { this.beat(trigger[1]!, option, beats, { head, at, n: i + 1 }); } else {
        this.choice(option, beats, { head, at, n: i + 1 });
      }
    }
  }
  // Each bullet and the lines under it, to the next.
  private static options(page: ScenePage): { option: Option; beats: Beat[] }[] {
    const out: { option: Option; beats: Beat[] }[] = [];
    for (const b of page.beats) {
      if (b.kind === 'option') { out.push({ option: b, beats: [] }); } else if (out.length) { out.at(-1)!.beats.push(b); }
    }
    return out;
  }
  // The bracket in words, each item `;` apart: `id <name>`, `once`, `when <Kyr>`, `if …`/`unless …`, a time (`1
  // minute`, `10 minutes`, `an hour`), a check (`<skill> against <difficulty> [<n>]`), `cost: …` or `about: …` (what
  // the row says of it before it is taken), `press long`/`press hold`, `speaker <who>`.
  private static read(option: Option, at: PageWhere): Read {
    const out: Read = { once: false, when: [], said: [] };
    for (const item of option.guards.flatMap(g => g.split(';')).map(g => g.trim()).filter(Boolean)) {
      const check = /^(\w+)\s+against\s+(\w+)(?:\s+(\d+))?$/.exec(item);
      const time = /^(\d+)\s+(minutes?|hours?)$/.exec(item);
      const said = /^(if|unless)\s+(.+)$/.exec(item);
      if (/^id\s+\w+$/.test(item)) { out.id = item.slice(3).trim(); }
      else if (item === 'once') { out.once = true; }
      else if (item.startsWith('when ')) { out.when.push(SceneHeads.checked(item.slice(5).trim(), at.file, option.line)); }
      else if (said) { out.said!.push({ text: said[2]!.trim(), not: said[1] === 'unless', line: option.line }); }
      else if (time) { out.time = `Time ${time[1]} ${time[2]!.replace(/s$/, '')}${time[1] === '1' ? '' : 's'}.`; }
      else if (item === 'an hour') { out.time = 'Time 1 hour.'; }
      else if (check) { out.resolve = this.check(check[1]!, check[2]!, check[3], at); }
      else if (/^(cost|about):/.test(item)) { out.about = item.replace(/^(cost|about):\s*/, ''); }
      else if (/^press\s+(long|hold)$/.test(item)) { out.press = `Press ${item.slice(6)}.`; }
      else if (/^teaches\s+\w+$/.test(item)) { out.teaches = item.slice(8).trim(); }
      else if (/^speaker\s+\S+$/.test(item)) { out.speaker = at.names.person(item.slice(8)) ?? item.slice(8); }
      else {
        throw new Error(`${at.file}:${option.line}: [${item}] is not read: a check (<skill> against <difficulty> [n]), a `
          + 'time (10 minutes), once, when <condition>, if/unless …, cost: …, press long|hold, speaker <who>, teaches <fact>, id <name>');
      }
    }
    return out;
  }
  // A check against a difficulty of the module's (dc_<name>), declared where its number is first written.
  private static check(skill: string, name: string, n: string | undefined, at: PageWhere): string {
    const dc = name.startsWith('dc_') ? name : `dc_${name}`;
    if (n !== undefined && !at.declared.has(dc)) {
      at.declared.set(dc, `Entity ${dc}: difficulty ${JSON.stringify(`against the ${name.replace(/^dc_/, '')}`)}. `
        + `Initially Set toBeat(${dc}) to ${n}.`);
    }
    return `Resolve check(actor, ${skill}, ${dc}).`;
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
  // Where a line leads, as what it asserts: a page opened; nothing for again and back.
  static leads(link: string | undefined, at: PageWhere, who: string): string[] {
    if (!link || link === 'again' || link === 'back') { return []; }
    return [`Assert ${ScenePages.flag(SceneOptions.next(link, at), at.front)}_open(${who}).`];
  }
  // `next`: the page after this one in its file (SceneLowering's pages, by order).
  static next(link: string, at: PageWhere): string {
    if (link !== 'next') { return link; }
    const after = at.order?.[at.order.indexOf(at.page) + 1];
    if (!after) { throw new Error(`${at.file}: -> next on ${at.page}, the last page of its file`); }
    return after;
  }
  private static choice(option: Option, beats: readonly Beat[], by: { head: Head; at: PageWhere; n: number }): void {
    const { head, at, n } = by, actor: PageWhere = { ...at, who: 'actor' }, r = this.read(option, at);
    const p = this.parts(beats);
    // What is written before the branches is told and done whatever comes of the check; with no check, it is the act.
    const won = [...p.before, ...this.branched(p.success)];
    const lost = r.resolve ? [...p.before, ...this.branched(p.failure)] : [];
    const told = this.told(won, actor), failed = this.told(lost, actor);
    const acts = SceneActs.lower(told.acts, actor, told.text), worse = SceneActs.lower(failed.acts, actor, failed.text);
    at.counts.inline += acts.kyr + worse.kyr;
    const success = [...acts.statements, ...this.leads(p.success?.branch.link ?? option.link, at, 'actor')];
    const failure = [...worse.statements, ...this.leads(p.failure?.branch.link, at, 'actor')];
    const h: Head = { ...head, when: [...head.when, ...r.when], after: [...head.after], said: [...head.said ?? [],
      ...r.said ?? []] };
    const requires = ['able(actor)', `at(actor, ${head.at})`, ...ScenePages.conditions(h, actor, 'actor'),
      ...acts.needs];
    const id = r.id ?? `${at.page}_${n}`, parts = [...new Set([...acts.parts, ...worse.parts])];
    at.origins[id] = { file: at.file, line: option.line };
    ScenePages.emit(at, option.line, [`Action ${id}(actor: group) ${JSON.stringify(option.label)}${r.once ? ' once' : ''} {`,
      ...r.speaker ? [`  Speaker ${r.speaker}.`] : [], ...r.about ? [`  Description ${JSON.stringify(r.about)}.`] : [],
      ...r.press ? [`  ${r.press}`] : [], `  Requires ${requires.join(' and ')}.`, ...r.time ? [`  ${r.time}`] : [],
      ...r.resolve ? [`  ${r.resolve}`] : [], ...parts.map(x => `  ${x}`),
      ...success.length ? [`  On success { ${success.join(' ')} }`] : [],
      ...failure.length ? [`  On failure { ${failure.join(' ')} }`] : [],
      ...told.text ? [`  Result ${JSON.stringify(told.text)}.`] : [],
      ...failed.text ? [`  Otherwise ${JSON.stringify(failed.text)}.`] : [], '}'].join('\n'));
  }
  // A beat the page plays itself, when its condition holds: what is said in it (its first speaker's words, as said by
  // them), narrated, and done, and where it leads.
  private static beat(condition: string, option: Option, beats: readonly Beat[],
    by: { head: Head; at: PageWhere; n: number }): void {
    const { head, at, n } = by, party: PageWhere = { ...at, who: 'party' }, r = this.read(option, at);
    const speaker = beats.find((b): b is Extract<Beat, { kind: 'speech' }> => b.kind === 'speech');
    const by_ = speaker ? at.names.person(speaker.speaker) : undefined;
    if (speaker && !by_) { throw new Error(`${at.file}:${speaker.line}: ${speaker.speaker} is no one the cast names`); }
    const told = this.told(beats, party), acts = SceneActs.lower(told.acts, party, told.text);
    at.counts.inline += acts.kyr;
    const link = [...beats].reverse().map(b => 'link' in b ? b.link : undefined).find(Boolean) ?? option.link;
    const h: Head = { ...head, when: [...head.when, SceneHeads.checked(condition, at.file, option.line), ...r.when],
      after: [...head.after], said: [...head.said ?? [], ...r.said ?? []] };
    const when = [...ScenePages.conditions(h, party, 'party'), ...acts.needs].join(' and ');
    const id = r.id ?? `${at.page}_${n}`;
    at.origins[id] = { file: at.file, line: option.line };
    ScenePages.emit(at, option.line, `Event ${id} at ${head.at} when ${when} ${JSON.stringify(told.text)}`
      + `${by_ ? ` said by ${by_}` : ''}${r.teaches ? ` teaches ${r.teaches}` : ''} then { ${[...acts.statements, ...this.leads(link, at, 'party')].join(' ')} }`);
  }
  // What a run of lines tells as one passage: narration as written, each line said in quotes (who says it is the
  // row's speaker or the event's), and the acts in it.
  private static told(beats: readonly Beat[], at: PageWhere): { text: string; acts: { text: string; line: number }[] } {
    const parts: string[] = [], acts: { text: string; line: number }[] = [];
    for (const b of beats) {
      if (b.kind === 'speech') { parts.push(`'${b.words}'`, ...b.directions); acts.push(...b.acts); }
      else if (b.kind === 'narration') { parts.push(b.text); acts.push(...b.acts); }
      else if (b.kind === 'plain') { parts.push(b.text); }
      else if (b.kind === 'acts') { acts.push(...b.acts); }
      else if (b.kind === 'fence' || b.kind === 'branch' || b.kind === 'option') { continue; }
      else { throw new Error(`${at.file}:${b.line}: a ${b.kind} line is not read under a choice`); }
    }
    return { text: parts.filter(Boolean).join(' '), acts };
  }
}
